import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { PLANO, acoes, reais, useEstado } from "../dados";
import { Cartao, Titulo } from "../ui";

const Opcao = ({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn("rounded-xl border px-4 py-3 text-left text-sm font-medium transition", ativo ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-700")}
  >
    {children}
  </button>
);

const Renovar = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const ass = e.assinaturas.find((a) => a.pacienteId === p.id);
  const [sel, setSel] = useState<string[]>(p.medicamentos.map((m) => m.id));
  const [controlado, setControlado] = useState<boolean | null>(null);
  const [sintoma, setSintoma] = useState<boolean | null>(null);
  const [dose, setDose] = useState<boolean | null>(null);
  const [obs, setObs] = useState("");
  const [horario, setHorario] = useState("Manhã");
  const [enviado, setEnviado] = useState(false);

  const pronto = sel.length > 0 && controlado !== null && sintoma !== null && dose !== null;

  if (enviado) {
    return (
      <Cartao className="mt-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Pedido enviado</h1>
        <p className="mt-2 text-sm text-slate-500">
          A equipe vai marcar a sua teleconsulta e o link do Google Meet aparece em Consultas. A renovação é decidida pelo médico, durante a consulta.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={() => nav("/app/consultas")}>Ver minhas consultas</Button>
          <Button variant="outline" onClick={() => nav("/app/assistente")}>
            Falar com o assistente
          </Button>
        </div>
      </Cartao>
    );
  }

  return (
    <div className="space-y-4">
      <Titulo sub="Escolha os remédios, responda 3 perguntas e a equipe marca a teleconsulta.">Renovar receita</Titulo>

      <Cartao>
        <p className="mb-3 font-semibold text-slate-900">1. Quais remédios você quer renovar?</p>
        <div className="space-y-2">
          {p.medicamentos.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
              <Checkbox
                checked={sel.includes(m.id)}
                onCheckedChange={(v) => setSel((s) => (v ? [...s, m.id] : s.filter((x) => x !== m.id)))}
                className="mt-0.5"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-900">{m.nome}</span>
                <span className="block text-xs text-slate-500">
                  {m.posologia} · {m.condicao}
                </span>
              </span>
            </label>
          ))}
        </div>
        <Link to="/app/perfil" className="mt-3 block text-xs text-emerald-700 underline">
          O remédio não está na lista? Adicione em Perfil.
        </Link>
      </Cartao>

      <Cartao>
        <p className="font-semibold text-slate-900">2. Algum deles é de receita especial ou antibiótico?</p>
        <p className="mt-1 text-xs text-slate-500">Receita amarela, azul ou branca em duas vias, tarja preta ou “venda sob retenção da receita”.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Opcao ativo={controlado === false} onClick={() => setControlado(false)}>
            Não
          </Opcao>
          <Opcao ativo={controlado === true} onClick={() => setControlado(true)}>
            Sim
          </Opcao>
        </div>
        {controlado && (
          <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            Esses não são renovados online. O médico avalia os outros remédios na consulta. Para o controlado ou antibiótico, procure o médico que acompanha você.
          </div>
        )}
      </Cartao>

      <Cartao>
        <p className="font-semibold text-slate-900">3. Está com algum sintoma novo ou piora recente?</p>
        <p className="mt-1 text-xs text-slate-500">Dor no peito, falta de ar, desmaio, pressão ou glicemia muito alteradas.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Opcao ativo={sintoma === false} onClick={() => setSintoma(false)}>
            Não, estou como sempre
          </Opcao>
          <Opcao ativo={sintoma === true} onClick={() => setSintoma(true)}>
            Sim
          </Opcao>
        </div>
        {sintoma && (
          <div className="mt-3 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            <Siren className="h-5 w-5 shrink-0" />
            <span>
              Se for dor no peito, falta de ar, desmaio ou fraqueza de um lado do corpo, ligue agora para o <strong>SAMU (192)</strong> ou vá ao pronto-socorro. Se não for urgente, siga com o pedido e conte ao médico na consulta.
            </span>
          </div>
        )}
      </Cartao>

      <Cartao>
        <p className="font-semibold text-slate-900">4. Algum médico mudou a dose desde a última receita?</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Opcao ativo={dose === false} onClick={() => setDose(false)}>
            Não
          </Opcao>
          <Opcao ativo={dose === true} onClick={() => setDose(true)}>
            Sim
          </Opcao>
        </div>
        <Textarea className="mt-3" placeholder="Quer contar algo para o médico? (opcional)" value={obs} onChange={(ev) => setObs(ev.target.value)} />
      </Cartao>

      <Cartao>
        <p className="font-semibold text-slate-900">Melhor horário para a teleconsulta</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["Manhã", "Tarde", "Noite"].map((h) => (
            <Opcao key={h} ativo={horario === h} onClick={() => setHorario(h)}>
              {h}
            </Opcao>
          ))}
        </div>
      </Cartao>

      <Cartao className="bg-slate-50">
        <p className="text-sm text-slate-600">
          {ass?.status === "ativa"
            ? "Incluído no seu plano mensal."
            : `Consulta avulsa: ${reais(PLANO.avulsa)}. Ou assine o plano mensal por ${reais(PLANO.valor)}.`}
        </p>
      </Cartao>

      <Button
        className="h-12 w-full text-base"
        disabled={!pronto}
        onClick={() => {
          acoes.criarPedido({
            pacienteId: p.id,
            tipo: "renovacao",
            medicamentoIds: sel,
            triagem: { sintomaNovo: !!sintoma, mudouDose: !!dose, observacao: [controlado ? "Paciente marcou que usa controlado/antibiótico." : "", obs].filter(Boolean).join(" ") },
            preferenciaHorario: horario,
          });
          setEnviado(true);
        }}
      >
        Enviar pedido de renovação
      </Button>
    </div>
  );
};

export default Renovar;
