import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, AlertTriangle, ArrowLeft, CalendarCheck, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { reservaValida, useEstado } from "../dados";
import { acoes } from "../acoes";
import { ehAntibiotico, ehAntidepressivo } from "../regras";
import { PREFIXO_ALERTA } from "../dados";
import ApoioRisco from "./Risco";
import { cn } from "@/lib/utils";
import { r } from "../base";
import { Cartao, Marca, Opcao, Passos } from "../ui";
import { avisarErro } from "../util";
import NovoRemedio from "./NovoRemedio";
import { lerRascunho, limparRascunho, useGuardarRascunho } from "./rascunho";
import { PlantaoEnviado, TelaComprovante, TelaPagamento } from "./Plantao";

const SimNao = ({ valor, set, sim = "Sim", nao = "Não" }: { valor: boolean | null; set: (v: boolean) => void; sim?: string; nao?: string }) => (
  <div className="mt-3 grid gap-2">
    <Opcao ativo={valor === false} onClick={() => set(false)} className="min-h-[50px] text-center">
      {nao}
    </Opcao>
    <Opcao ativo={valor === true} onClick={() => set(true)} className="min-h-[50px] text-center">
      {sim}
    </Opcao>
  </div>
);

type Rascunho = {
  passo: number;
  pergunta: number;
  sel: string[];
  controlado: boolean | null;
  sintoma: boolean | null;
  dose: boolean | null;
  obs: string;
  humor: boolean | null;
  pensamentos: boolean | null;
  alertaEnviado: boolean;
};

const Renovar = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const ativos = p.medicamentos.filter((m) => m.ativo);

  const [incluindo, setIncluindo] = useState(false);
  // Volta de onde parou, se a página fechou enquanto a pessoa pagava no banco.
  const [salvo] = useState(() => lerRascunho<Rascunho>("renovacao", p.id));
  const [passo, setPasso] = useState(salvo.passo ?? 0);
  const [pergunta, setPergunta] = useState(salvo.pergunta ?? 0);
  const [sel, setSel] = useState<string[]>(
    salvo.sel?.filter((id) => ativos.some((m) => m.id === id)) ?? ativos.filter((m) => !ehAntibiotico(m.nome)).map((m) => m.id),
  );
  const [controlado, setControlado] = useState<boolean | null>(salvo.controlado ?? null);
  const [sintoma, setSintoma] = useState<boolean | null>(salvo.sintoma ?? null);
  const [dose, setDose] = useState<boolean | null>(salvo.dose ?? null);
  const [obs, setObs] = useState(salvo.obs ?? "");
  const [humor, setHumor] = useState<boolean | null>(salvo.humor ?? null);
  const [pensamentos, setPensamentos] = useState<boolean | null>(salvo.pensamentos ?? null);
  const [alertaEnviado, setAlertaEnviado] = useState(salvo.alertaEnviado ?? false);
  const [enviado, setEnviado] = useState<{ consultaId: string; whatsapp: string } | null>(null);
  // Cada tela nova abre no topo, com o título à vista.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [passo, pergunta, enviado]);

  // Remédio incluído aqui mesmo já entra marcado.
  const idsAtivos = ativos.map((m) => m.id).join(",");
  const vistos = useRef(new Set(ativos.map((m) => m.id)));
  useEffect(() => {
    const novos = ativos.filter((m) => !vistos.current.has(m.id));
    novos.forEach((m) => vistos.current.add(m.id));
    const marcar = novos.filter((m) => !ehAntibiotico(m.nome)).map((m) => m.id);
    if (marcar.length) setSel((s) => [...s, ...marcar]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsAtivos]);

  const aberto = e.pedidos.find((x) => x.pacienteId === p.id && (x.status === "agendado" || reservaValida(x)));
  useGuardarRascunho("renovacao", p.id, { passo, pergunta, sel, controlado, sintoma, dose, obs, humor, pensamentos, alertaEnviado }, passo > 0 && !aberto && !enviado);
  if (aberto && !enviado) {
    const comprovante = aberto.status === "aguardando_pagamento" && !!aberto.comprovante;
    const aguardando = aberto.status === "aguardando_pagamento";
    return (
      <Cartao className="mt-4 text-center">
        <CalendarCheck className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          {comprovante ? "Recebemos o seu comprovante" : aguardando ? "Você já tem um horário reservado" : "Você já tem uma consulta marcada"}
        </h1>
        <p className="mt-2 text-slate-500">
          {comprovante ? "A secretária confere o pagamento e o médico de plantão chama você pelo WhatsApp." : aguardando ? "Falta combinar o pagamento para confirmar." : "Para mudar o horário, abra a sala de espera."}
        </p>
        <Button className="mt-5 h-[46px] w-full rounded-full" onClick={() => nav(r(`/consultas/${aberto.consultaId}`))}>
          {comprovante ? "Ver minha consulta" : aguardando ? "Ver reserva e pagamento" : "Abrir sala de espera"}
        </Button>
      </Cartao>
    );
  }

  if (enviado) return <PlantaoEnviado consultaId={enviado.consultaId} whatsapp={enviado.whatsapp} telefone={p.whatsapp} />;

  // Antidepressivo na renovação: triagem extra de humor e risco.
  const temAntidepressivo = ativos.some((m) => sel.includes(m.id) && ehAntidepressivo(m.nome));
  const risco = temAntidepressivo && (humor === true || pensamentos === true);
  /** Avisa a equipe na hora, com o que o paciente respondeu. */
  const avisarEquipe = async (h: boolean | null, pe: boolean | null) => {
    try {
      const relato = [h && "que o humor piorou", pe && "que teve pensamentos de se machucar ou de não querer viver"].filter(Boolean).join(" e ");
      await acoes.enviarMensagem(p.id, "assistente", `${PREFIXO_ALERTA} Na triagem da renovação de antidepressivo, ${p.nome} respondeu ${relato}. Fale com o paciente agora pelo WhatsApp ${p.whatsapp}.`);
      setAlertaEnviado(true);
    } catch (err) {
      avisarErro(err);
    }
  };
  // Uma pergunta por tela. As duas do antidepressivo ficam juntas: quem responde "sim" na primeira ainda vê a segunda.
  const respondidas = [controlado !== null, sintoma !== null, dose !== null, ...(temAntidepressivo ? [humor !== null && pensamentos !== null && !risco] : [])];
  const triagemOk = respondidas.every(Boolean);
  const q = Math.min(pergunta, respondidas.length - 1);
  // Rascunho antigo ou remédio trocado: ninguém chega ao pagamento sem remédio ou com pergunta em aberto.
  const etapa = sel.length === 0 ? 0 : passo > 1 && !triagemOk ? 1 : passo;
  const podeAvancar = etapa === 0 ? sel.length > 0 : respondidas[q];
  const avancar = () => {
    if (etapa === 1 && q < respondidas.length - 1) return setPergunta(q + 1);
    // Volta para a pergunta que ainda falta, se houver.
    if (etapa === 1 && !triagemOk) return setPergunta(respondidas.indexOf(false));
    if (etapa === 0) setPergunta(0);
    setPasso(etapa + 1);
  };
  const voltar = () => {
    if (etapa === 1 && q > 0) return setPergunta(q - 1);
    if (etapa === 2) setPergunta(respondidas.length - 1);
    setPasso(etapa - 1);
  };
  const titulos = ["Quais remédios renovar?", "Perguntas de segurança", "Pagamento da consulta", "Envie o comprovante"];
  const nomesSel = ativos.filter((m) => sel.includes(m.id)).map((m) => m.nome);

  const enviar = (comprovante: File) =>
    acoes.pedirPlantao({
      pacienteId: p.id,
      tipo: "renovacao",
      medicamentoIds: sel,
      triagem: {
        azulOuAmarela: !!controlado,
        sintomaNovo: !!sintoma,
        mudouDose: !!dose,
        ...(temAntidepressivo ? { humorPiorou: !!humor, pensamentosAutoagressao: !!pensamentos } : {}),
        observacao: obs.trim(),
      },
      comprovante,
    });

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        {etapa === 0 ? (
          <Link to={r()} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Início
          </Link>
        ) : (
          <button onClick={voltar} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
        )}
        <span className="text-xs font-semibold text-slate-400">{etapa === 1 ? `Pergunta ${q + 1} de ${respondidas.length}` : `Etapa ${etapa + 1} de 4`}</span>
      </div>
      <Passos total={4} atual={etapa} />
      <h1 className={cn("titulo text-[1.7em] text-slate-900", etapa === 0 ? "mb-3 mt-3" : "mb-4 mt-5")}>{titulos[etapa]}</h1>

      <motion.div key={`${etapa}-${q}`} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className={etapa === 0 ? "space-y-2" : "space-y-3"}>
        {etapa === 0 && (
          <>
            {ativos.map((m) => {
              const ativo = sel.includes(m.id);
              if (ehAntibiotico(m.nome))
                return (
                  <div key={m.id} className="rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50 px-4 py-3 text-sky-900">
                    <span className="block font-semibold">{m.nome}</span>
                    <span className="block text-sm">
                      Antibiótico não é renovação: o médico avalia o quadro atual numa consulta.{" "}
                      <Link to={r("/nova-consulta")} className="font-semibold underline">
                        Pedir consulta nova
                      </Link>
                    </span>
                  </div>
                );
              return (
                <Opcao key={m.id} ativo={ativo} onClick={() => setSel((s) => (ativo ? s.filter((x) => x !== m.id) : [...s, m.id]))} className="flex w-full items-start gap-3 py-2">
                  <Marca ativo={ativo} />
                  <span>
                    <span className="block text-slate-900">{m.nome}</span>
                    <span className="block text-sm font-normal text-slate-500">
                      {[m.posologia, m.condicao].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Opcao>
              );
            })}
            {ativos.length === 0 && <p className="text-[0.95em] text-slate-500">Escreva aqui os remédios que você usa todo dia. Dá para mudar depois.</p>}
            <NovoRemedio pacienteId={p.id} destaque={ativos.length === 0} aoAbrir={setIncluindo} />
            {ativos.length === 0 && (
              <Link to={r("/nova-consulta")} className="block pt-1 text-sm font-medium text-emerald-700 underline">
                Não usa remédio todo dia? Peça uma consulta nova.
              </Link>
            )}
          </>
        )}

        {etapa === 1 && (
          <>
            {q === 0 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Algum dos remédios é de receita azul ou amarela?</p>
              <p className="mt-1 text-sm text-slate-500">Receita azul ou amarela, como alguns calmantes, remédios para dormir, para emagrecer ou para dor forte.</p>
              <SimNao valor={controlado} set={setControlado} />
              {controlado && (
                <div className="mt-3 flex gap-2 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  Tudo bem. O médico avalia esses remédios na consulta, como os outros.
                </div>
              )}
            </Cartao>
            )}
            {q === 1 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Está com algum sintoma novo ou piora recente?</p>
              <p className="mt-1 text-sm text-slate-500">Dor no peito, falta de ar, desmaio, pressão ou glicemia muito alteradas.</p>
              <SimNao valor={sintoma} set={setSintoma} nao="Não, estou bem" />
              {sintoma && (
                <div className="mt-3 flex gap-2 rounded-2xl bg-red-50 p-3 text-sm text-red-800">
                  <Siren className="h-5 w-5 shrink-0" />
                  <span>
                    Se for dor no peito, falta de ar, desmaio ou fraqueza de um lado do corpo, ligue agora para o <strong>SAMU (192)</strong>. Se não for urgente, siga e conte ao
                    médico na consulta.
                  </span>
                </div>
              )}
            </Cartao>
            )}
            {q === 2 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Algum médico mudou a dose desde a última receita?</p>
              <SimNao valor={dose} set={setDose} />
              <Textarea rows={2} className="mt-3 min-h-14 rounded-xl text-base" placeholder="Quer contar algo para o médico? (opcional)" value={obs} onChange={(ev) => setObs(ev.target.value)} />
            </Cartao>
            )}
            {q === 3 && temAntidepressivo && (
            <Cartao>
                <p className="font-semibold text-slate-900">Sobre o antidepressivo</p>
                <p className="mt-3 text-[0.95em] text-slate-800">Nas últimas semanas, seu humor piorou?</p>
                <SimNao
                  valor={humor}
                  set={(v) => {
                    setHumor(v);
                    if (v && !alertaEnviado) void avisarEquipe(v, pensamentos);
                  }}
                />
                <p className="mt-4 text-[0.95em] text-slate-800">Teve pensamentos de se machucar ou de não querer viver?</p>
                <SimNao
                  valor={pensamentos}
                  set={(v) => {
                    setPensamentos(v);
                    if (v) void avisarEquipe(humor, v);
                  }}
                />
              </Cartao>
            )}
            {q === 3 && risco && <ApoioRisco equipeAvisada={alertaEnviado} />}
          </>
        )}

        {etapa === 2 && <TelaPagamento nome={p.nome} tipo="renovacao" resumo={nomesSel.join(" · ")} onPago={() => setPasso(3)} />}

        {etapa === 3 && <TelaComprovante nome={p.nome} tipo="renovacao" enviar={enviar} onEnviado={(consultaId, whatsapp) => {
              limparRascunho("renovacao", p.id);
              setEnviado({ consultaId, whatsapp });
            }} />}
      </motion.div>

      {etapa < 2 && (
        <>
          {/* Respondeu: o botão fica à vista, acima do menu, sem precisar rolar. Com sintoma novo não, para não cobrir o aviso do SAMU; nem com a caixa de remédio aberta, para não cobrir os campos. */}
          <div className={cn("mt-4", podeAvancar && !incluindo && !(etapa === 1 && sintoma) && "barra-acao")}>
          <Button className="h-[50px] w-full rounded-full text-base font-semibold" disabled={!podeAvancar} onClick={avancar}>
            {etapa === 1 && q === respondidas.length - 1 ? "Ir para o pagamento" : "Continuar"} <ArrowRight className="h-4 w-4" />
          </Button>
          </div>
          {etapa === 1 && <p className="mt-2 px-1 text-center text-xs text-slate-400">A renovação é decidida pelo médico durante a consulta, sem garantia de receita.</p>}
        </>
      )}
    </div>
  );
};

export default Renovar;
