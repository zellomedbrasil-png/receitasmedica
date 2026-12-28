import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, CalendarCheck, Clock, Loader2, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PLANO, PRAZO_PAGAMENTO_MIN, quandoLongo, reais, reservaValida, useEstado } from "../dados";
import { acoes } from "../acoes";
import { ROTULO_BLOQUEIO, ehAntibiotico, ehAntidepressivo, motivoBloqueio } from "../regras";
import { PREFIXO_ALERTA } from "../dados";
import ApoioRisco from "./Risco";
import { r } from "../base";
import { Cartao, Marca, Opcao, Passos } from "../ui";
import { avisarErro } from "../util";
import SeletorHorario from "./SeletorHorario";
import NovoRemedio from "./NovoRemedio";
import { Pagar } from "./Consultas";

const SimNao = ({ valor, set, sim = "Sim", nao = "Não" }: { valor: boolean | null; set: (v: boolean) => void; sim?: string; nao?: string }) => (
  <div className="mt-3 grid grid-cols-2 gap-2">
    <Opcao ativo={valor === false} onClick={() => set(false)}>
      {nao}
    </Opcao>
    <Opcao ativo={valor === true} onClick={() => set(true)}>
      {sim}
    </Opcao>
  </div>
);

const Renovar = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const ativos = p.medicamentos.filter((m) => m.ativo);

  const [passo, setPasso] = useState(0);
  const [sel, setSel] = useState<string[]>(ativos.filter((m) => !motivoBloqueio(m.nome) && !ehAntibiotico(m.nome)).map((m) => m.id));
  const [controlado, setControlado] = useState<boolean | null>(null);
  const [sintoma, setSintoma] = useState<boolean | null>(null);
  const [dose, setDose] = useState<boolean | null>(null);
  const [obs, setObs] = useState("");
  const [humor, setHumor] = useState<boolean | null>(null);
  const [pensamentos, setPensamentos] = useState<boolean | null>(null);
  const [alertaEnviado, setAlertaEnviado] = useState(false);
  const [inicio, setInicio] = useState<string | null>(null);
  const [consultaId, setConsultaId] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Remédio incluído aqui mesmo já entra marcado.
  const idsAtivos = ativos.map((m) => m.id).join(",");
  const vistos = useRef(new Set(ativos.map((m) => m.id)));
  useEffect(() => {
    const novos = ativos.filter((m) => !vistos.current.has(m.id));
    novos.forEach((m) => vistos.current.add(m.id));
    const marcar = novos.filter((m) => !motivoBloqueio(m.nome) && !ehAntibiotico(m.nome)).map((m) => m.id);
    if (marcar.length) setSel((s) => [...s, ...marcar]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsAtivos]);

  const aberto = e.pedidos.find((x) => x.pacienteId === p.id && (x.status === "agendado" || reservaValida(x)));
  if (aberto && !consultaId) {
    const aguardando = aberto.status === "aguardando_pagamento";
    return (
      <Cartao className="mt-4 text-center">
        <CalendarCheck className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">{aguardando ? "Você já tem um horário reservado" : "Você já tem uma consulta marcada"}</h1>
        <p className="mt-2 text-slate-500">{aguardando ? "Falta combinar o pagamento para confirmar." : "Para mudar o horário, abra a sala de espera."}</p>
        <Button className="mt-5 h-12 w-full rounded-2xl" onClick={() => nav(r(`/consultas/${aberto.consultaId}`))}>
          {aguardando ? "Ver reserva e pagamento" : "Abrir sala de espera"}
        </Button>
      </Cartao>
    );
  }

  if (consultaId) {
    const c = e.consultas.find((x) => x.id === consultaId);
    const ped = e.pedidos.find((x) => x.id === c?.pedidoId);
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
        <Cartao className="mt-4 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}>
            <Clock className="mx-auto h-14 w-14 text-amber-500" />
          </motion.div>
          <h1 className="mt-3 text-[1.4em] font-bold text-slate-900">Horário reservado!</h1>
          {c && <p className="mt-1 text-lg font-semibold first-letter:uppercase text-emerald-700">{quandoLongo(c.inicio)}</p>}
          <p className="mt-3 text-[0.95em] text-slate-600">
            Falta só o pagamento de <strong>{reais(PLANO.avulsa)}</strong>. Combine com a clínica pelo WhatsApp em até 2 horas. Quando a equipe confirmar, a consulta fica marcada.
            Sem pagamento, o horário volta a ficar livre.
          </p>
        </Cartao>
        {ped && c && <Pagar pedido={ped} inicio={c.inicio} nome={p.nome} />}
        <Button variant="outline" className="h-12 w-full rounded-2xl" onClick={() => nav(r(`/consultas/${consultaId}`))}>
          Ver minha reserva
        </Button>
      </motion.div>
    );
  }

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
  const triagemOk = controlado !== null && sintoma !== null && dose !== null && (!temAntidepressivo || (humor !== null && pensamentos !== null)) && !risco;
  const podeAvancar = [sel.length > 0, triagemOk, !!inicio && !ocupado][passo];
  const titulos = ["Quais remédios renovar?", "Perguntas de segurança", "Escolha o horário"];

  const confirmar = async () => {
    if (!inicio) return;
    setOcupado(true);
    try {
      const id = await acoes.reservar({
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
        inicio,
      });
      setConsultaId(id);
    } catch (err) {
      avisarErro(err);
      setInicio(null);
      setPasso(2);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        {passo === 0 ? (
          <Link to={r()} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Início
          </Link>
        ) : (
          <button onClick={() => setPasso(passo - 1)} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
        )}
        <span className="text-xs font-semibold text-slate-400">Etapa {passo + 1} de 3</span>
      </div>
      <Passos total={3} atual={passo} />
      <h1 className="mb-4 text-[1.6em] font-bold leading-tight tracking-tight text-slate-900">{titulos[passo]}</h1>

      <motion.div key={passo} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="space-y-3">
        {passo === 0 && (
          <>
            {ativos.map((m) => {
              const ativo = sel.includes(m.id);
              const bloqueio = motivoBloqueio(m.nome);
              if (bloqueio)
                return (
                  <div key={m.id} className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-slate-500">
                    <span className="block font-semibold line-through">{m.nome}</span>
                    <span className="block text-sm">Não renovamos pelo app: {ROTULO_BLOQUEIO[bloqueio]}. Procure o médico que acompanha você.</span>
                  </div>
                );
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
                <Opcao key={m.id} ativo={ativo} onClick={() => setSel((s) => (ativo ? s.filter((x) => x !== m.id) : [...s, m.id]))} className="flex w-full items-start gap-3">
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
            <NovoRemedio pacienteId={p.id} destaque={ativos.length === 0} />
            {ativos.length === 0 && (
              <Link to={r("/nova-consulta")} className="block pt-1 text-sm font-medium text-emerald-700 underline">
                Não usa remédio todo dia? Peça uma consulta nova.
              </Link>
            )}
          </>
        )}

        {passo === 1 && (
          <>
            <Cartao>
              <p className="font-semibold text-slate-900">Algum dos remédios é de receita azul ou amarela?</p>
              <p className="mt-1 text-sm text-slate-500">Receita azul ou amarela, como alguns calmantes, remédios para dormir, para emagrecer ou para dor forte.</p>
              <SimNao valor={controlado} set={setControlado} />
              {controlado && (
                <div className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  Remédios de receita azul ou amarela não são renovados pelo app. O médico avalia os outros na consulta. Para esses, procure o médico que acompanha você.
                </div>
              )}
            </Cartao>
            <Cartao>
              <p className="font-semibold text-slate-900">Está com algum sintoma novo ou piora recente?</p>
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
            <Cartao>
              <p className="font-semibold text-slate-900">Algum médico mudou a dose desde a última receita?</p>
              <SimNao valor={dose} set={setDose} />
              <Textarea className="mt-3 rounded-xl text-base" placeholder="Quer contar algo para o médico? (opcional)" value={obs} onChange={(ev) => setObs(ev.target.value)} />
            </Cartao>
            {temAntidepressivo && (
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
            {risco && <ApoioRisco equipeAvisada={alertaEnviado} />}
          </>
        )}

        {passo === 2 && (
          <Cartao>
            <SeletorHorario valor={inicio} onChange={setInicio} />
          </Cartao>
        )}

        {/* Resumo na mesma tela do horário: escolheu, confere e reserva. */}
        {passo === 2 && inicio && (
          <>
            <Cartao>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Teleconsulta por vídeo</p>
              <p className="mt-1 text-lg font-bold first-letter:uppercase text-slate-900">{quandoLongo(inicio)}</p>
              <p className="text-sm text-slate-500">Horário de Brasília · cerca de 15 minutos · link do Google Meet enviado no seu WhatsApp</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Remédios</p>
              <p className="text-sm text-slate-700">
                {ativos
                  .filter((m) => sel.includes(m.id))
                  .map((m) => m.nome)
                  .join(" · ")}
              </p>
            </Cartao>
            <Cartao>
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">Consulta avulsa</p>
                <p className="text-xl font-bold text-slate-900">{reais(PLANO.avulsa)}</p>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Depois de reservar, você combina o pagamento com a clínica pelo WhatsApp. O horário fica guardado por {PRAZO_PAGAMENTO_MIN / 60} horas e a consulta é confirmada
                quando a equipe recebe o pagamento.
              </p>
              <p className="mt-2 text-xs text-slate-400">Plano mensal de {reais(PLANO.valor)}: em breve.</p>
            </Cartao>
            <p className="px-1 text-xs text-slate-400">
              A renovação é decidida pelo médico durante a consulta, sem garantia de receita. Não renovamos remédios de receita azul ou amarela.
            </p>
          </>
        )}
      </motion.div>

      <div className="sticky bottom-20 mt-6 bg-gradient-to-t from-slate-50 via-slate-50 pt-3">
        <Button
          className="h-14 w-full rounded-2xl text-base font-semibold shadow-lg shadow-emerald-600/20"
          disabled={!podeAvancar}
          onClick={() => (passo < 2 ? setPasso(passo + 1) : void confirmar())}
        >
          {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
          {passo < 2 ? "Continuar" : inicio ? "Reservar horário" : "Escolha um horário acima"}
        </Button>
      </div>
    </div>
  );
};

export default Renovar;
