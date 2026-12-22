import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, CalendarCheck, CheckCircle2, CreditCard, QrCode, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PLANO, acoes, consultasDoPlanoNoMes, quandoLongo, reais, useEstado } from "../dados";
import { ROTULO_BLOQUEIO, motivoBloqueio } from "../regras";
import { r } from "../base";
import { Cartao, Marca, Opcao, Passos } from "../ui";
import SeletorHorario from "./SeletorHorario";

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
  const ass = e.assinaturas.find((a) => a.pacienteId === p.id);
  const temPlano = ass?.status === "ativa";

  const [passo, setPasso] = useState(0);
  const [sel, setSel] = useState<string[]>(p.medicamentos.filter((m) => !motivoBloqueio(m.nome)).map((m) => m.id));
  const [controlado, setControlado] = useState<boolean | null>(null);
  const [sintoma, setSintoma] = useState<boolean | null>(null);
  const [dose, setDose] = useState<boolean | null>(null);
  const [obs, setObs] = useState("");
  const [inicio, setInicio] = useState<string | null>(null);
  const [escolha, setEscolha] = useState<"avulsa" | "assinar">("assinar");
  const [metodo, setMetodo] = useState<"pix" | "cartao">("pix");
  const [consultaId, setConsultaId] = useState<string | null>(null);

  const aberto = e.pedidos.find((x) => x.pacienteId === p.id && x.status === "agendado");
  if (aberto && !consultaId) {
    return (
      <Cartao className="mt-4 text-center">
        <CalendarCheck className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Você já tem uma consulta marcada</h1>
        <p className="mt-2 text-slate-500">Para mudar os remédios ou o horário, abra a sala de espera.</p>
        <Button className="mt-5 h-12 w-full rounded-2xl" onClick={() => nav(r(`/consultas/${aberto.consultaId}`))}>
          Abrir sala de espera
        </Button>
      </Cartao>
    );
  }

  if (consultaId) {
    const c = e.consultas.find((x) => x.id === consultaId);
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
        <Cartao className="mt-4 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}>
            <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
          </motion.div>
          <h1 className="mt-3 text-[1.4em] font-bold text-slate-900">Consulta marcada!</h1>
          {c && <p className="mt-1 text-lg font-semibold first-letter:uppercase text-emerald-700">{quandoLongo(c.inicio)}</p>}
          <p className="mt-3 text-[0.95em] text-slate-500">
            Você recebe um lembrete antes do horário. O link do Google Meet aparece na sala de espera. A renovação é decidida pelo médico, durante a consulta.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button className="h-12 rounded-2xl" onClick={() => nav(r(`/consultas/${consultaId}`))}>
              Ir para a sala de espera
            </Button>
            <Button variant="outline" className="h-12 rounded-2xl" onClick={() => nav(r())}>
              Voltar ao início
            </Button>
          </div>
        </Cartao>
      </motion.div>
    );
  }

  // Plano cobre 1 teleconsulta de renovação por mês (no mês do horário escolhido).
  const usadasNoMes = inicio ? consultasDoPlanoNoMes(e, p.id, inicio) : 0;
  const planoCobre = temPlano && usadasNoMes < PLANO.consultasPorMes;
  const forma: "plano" | "avulsa" | "assinar" = planoCobre ? "plano" : temPlano ? "avulsa" : escolha;

  const podeAvancar = [sel.length > 0, controlado !== null && sintoma !== null && dose !== null, !!inicio, true][passo];
  const titulos = ["Quais remédios renovar?", "Perguntas de segurança", "Escolha o horário", "Confirmar"];

  const confirmar = () => {
    if (!inicio) return;
    if (forma === "assinar") acoes.assinarPlano(p.id, metodo);
    const id = acoes.criarPedido({
      pacienteId: p.id,
      medicamentoIds: sel,
      triagem: { controladoOuAntibiotico: !!controlado, sintomaNovo: !!sintoma, mudouDose: !!dose, observacao: obs.trim() },
      inicio,
      pagamento: forma === "avulsa" ? "avulsa" : "plano",
      metodo,
    });
    setConsultaId(id);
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
        <span className="text-xs font-semibold text-slate-400">Etapa {passo + 1} de 4</span>
      </div>
      <Passos total={4} atual={passo} />
      <h1 className="mb-4 text-[1.6em] font-bold leading-tight tracking-tight text-slate-900">{titulos[passo]}</h1>

      <motion.div key={passo} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="space-y-3">
        {passo === 0 && (
          <>
            {p.medicamentos.map((m) => {
              const ativo = sel.includes(m.id);
              const bloqueio = motivoBloqueio(m.nome);
              if (bloqueio)
                return (
                  <div key={m.id} className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-slate-500">
                    <span className="block font-semibold line-through">{m.nome}</span>
                    <span className="block text-sm">Não renovamos pelo app: {ROTULO_BLOQUEIO[bloqueio]}. Procure o médico que acompanha você.</span>
                  </div>
                );
              return (
                <Opcao key={m.id} ativo={ativo} onClick={() => setSel((s) => (ativo ? s.filter((x) => x !== m.id) : [...s, m.id]))} className="flex w-full items-start gap-3">
                  <Marca ativo={ativo} />
                  <span>
                    <span className="block text-slate-900">{m.nome}</span>
                    <span className="block text-sm font-normal text-slate-500">
                      {m.posologia} · {m.condicao}
                    </span>
                  </span>
                </Opcao>
              );
            })}
            <Link to={r("/perfil")} className="block pt-1 text-sm font-medium text-emerald-700 underline">
              Falta algum remédio? Adicione no Perfil.
            </Link>
          </>
        )}

        {passo === 1 && (
          <>
            <Cartao>
              <p className="font-semibold text-slate-900">Algum é de receita azul ou amarela, antidepressivo ou antibiótico?</p>
              <p className="mt-1 text-sm text-slate-500">Tarja preta, receita azul ou amarela, “venda sob retenção da receita”, calmantes, remédios para dormir ou para depressão.</p>
              <SimNao valor={controlado} set={setControlado} />
              {controlado && (
                <div className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  Esses não são renovados pelo app. O médico avalia os outros remédios na consulta. Para os de receita azul ou amarela, antidepressivos e antibióticos, procure o médico que acompanha você.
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
                    Se for dor no peito, falta de ar, desmaio ou fraqueza de um lado do corpo, ligue agora para o <strong>SAMU (192)</strong>. Se não for urgente, siga e conte ao médico na consulta.
                  </span>
                </div>
              )}
            </Cartao>
            <Cartao>
              <p className="font-semibold text-slate-900">Algum médico mudou a dose desde a última receita?</p>
              <SimNao valor={dose} set={setDose} />
              <Textarea className="mt-3 rounded-xl text-base" placeholder="Quer contar algo para o médico? (opcional)" value={obs} onChange={(ev) => setObs(ev.target.value)} />
            </Cartao>
          </>
        )}

        {passo === 2 && (
          <Cartao>
            <SeletorHorario valor={inicio} onChange={setInicio} />
          </Cartao>
        )}

        {passo === 3 && inicio && (
          <>
            <Cartao>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Teleconsulta</p>
              <p className="mt-1 text-lg font-bold first-letter:uppercase text-slate-900">{quandoLongo(inicio)}</p>
              <p className="text-sm text-slate-500">Pelo Google Meet · cerca de 15 minutos</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Remédios</p>
              <p className="text-sm text-slate-700">
                {p.medicamentos
                  .filter((m) => sel.includes(m.id))
                  .map((m) => m.nome)
                  .join(" · ")}
              </p>
            </Cartao>

            {planoCobre ? (
              <Cartao className="border-emerald-200 bg-emerald-50/60">
                <p className="font-semibold text-emerald-900">Incluído no seu plano mensal</p>
                <p className="text-sm text-emerald-800">É a sua teleconsulta de renovação deste mês, com todos os remédios escolhidos. Nada a pagar agora.</p>
              </Cartao>
            ) : temPlano ? (
              <>
                <Cartao className="border-amber-200 bg-amber-50/70">
                  <p className="font-semibold text-amber-900">A teleconsulta do plano neste mês já foi usada</p>
                  <p className="text-sm text-amber-800">O plano cobre 1 teleconsulta de renovação por mês. Você pode marcar esta como avulsa ou escolher um horário no mês que vem.</p>
                </Cartao>
                <Opcao ativo onClick={() => undefined} className="w-full">
                  <span className="flex items-center justify-between">
                    <span>Consulta avulsa</span>
                    <span>{reais(PLANO.avulsa)}</span>
                  </span>
                </Opcao>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Opcao ativo={metodo === "pix"} onClick={() => setMetodo("pix")} className="flex items-center justify-center gap-2">
                    <QrCode className="h-4 w-4" /> Pix
                  </Opcao>
                  <Opcao ativo={metodo === "cartao"} onClick={() => setMetodo("cartao")} className="flex items-center justify-center gap-2">
                    <CreditCard className="h-4 w-4" /> Cartão
                  </Opcao>
                </div>
              </>
            ) : (
              <>
                <Opcao ativo={forma === "assinar"} onClick={() => setEscolha("assinar")} className="w-full">
                  <span className="flex items-center justify-between">
                    <span>Plano mensal</span>
                    <span>
                      {reais(PLANO.valor)}
                      <span className="text-sm font-normal">/mês</span>
                    </span>
                  </span>
                  <span className="block text-sm font-normal text-slate-500">1 teleconsulta de renovação por mês, com todos os seus remédios elegíveis. Cancele quando quiser.</span>
                </Opcao>
                <Opcao ativo={forma === "avulsa"} onClick={() => setEscolha("avulsa")} className="w-full">
                  <span className="flex items-center justify-between">
                    <span>Só esta consulta</span>
                    <span>{reais(PLANO.avulsa)}</span>
                  </span>
                </Opcao>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Opcao ativo={metodo === "pix"} onClick={() => setMetodo("pix")} className="flex items-center justify-center gap-2">
                    <QrCode className="h-4 w-4" /> Pix
                  </Opcao>
                  <Opcao ativo={metodo === "cartao"} onClick={() => setMetodo("cartao")} className="flex items-center justify-center gap-2">
                    <CreditCard className="h-4 w-4" /> Cartão
                  </Opcao>
                </div>
                <p className="text-center text-xs text-slate-400">Demonstração: nenhum pagamento é cobrado.</p>
              </>
            )}
          </>
        )}
      </motion.div>

      <div className="sticky bottom-20 mt-6 bg-gradient-to-t from-slate-50 via-slate-50 pt-3">
        <Button className="h-14 w-full rounded-2xl text-base font-semibold shadow-lg shadow-emerald-600/20" disabled={!podeAvancar} onClick={() => (passo < 3 ? setPasso(passo + 1) : confirmar())}>
          {passo < 3 ? "Continuar" : planoCobre ? "Confirmar consulta" : `Pagar e confirmar · ${reais(forma === "avulsa" ? PLANO.avulsa : PLANO.valor)}`}
        </Button>
      </div>
    </div>
  );
};

export default Renovar;
