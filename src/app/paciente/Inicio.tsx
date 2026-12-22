import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarClock, ChevronRight, CreditCard, FileText, HelpCircle, MessageCircle, RefreshCw, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dataCurta, diasRestantes, hora, quandoLongo, situacaoReceita, useEstado, validadeAte } from "../dados";
import { r } from "../base";
import { Cartao, Selo } from "../ui";

export const SituacaoSelo = ({ dias }: { dias: number }) =>
  dias < 0 ? <Selo cor="vermelho">Vencida</Selo> : dias <= 15 ? <Selo cor="amarelo">Vence em {dias} {dias === 1 ? "dia" : "dias"}</Selo> : <Selo cor="verde">Válida</Selo>;

const saudacao = () => {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};

const Inicio = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const atual = e.receitas.find((x) => x.pacienteId === p.id);
  const proxima = e.consultas.filter((c) => c.pacienteId === p.id && c.status === "agendada").sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  const ass = e.assinaturas.find((a) => a.pacienteId === p.id);
  const dias = atual ? diasRestantes(atual) : null;
  const minutosAte = proxima ? (new Date(proxima.inicio).getTime() - Date.now()) / 60000 : null;

  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[0.95em] text-slate-500">{saudacao()},</p>
        <h1 className="text-[1.9em] font-bold leading-tight tracking-tight text-slate-900">{p.nome.split(" ")[0]}</h1>
      </motion.div>

      {proxima && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Link to={r(`/consultas/${proxima.id}`)} className="block overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-lg shadow-emerald-700/20">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100">Sua próxima teleconsulta</p>
            <p className="mt-1 text-[1.3em] font-bold first-letter:uppercase">{quandoLongo(proxima.inicio)}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-700">
                <Video className="h-4 w-4" /> {proxima.meetLink && minutosAte !== null && minutosAte < 30 ? "Entrar agora" : "Abrir sala de espera"}
              </span>
              <span className="text-sm text-emerald-100">{proxima.meetLink ? "Link liberado" : `Link sai antes das ${hora(proxima.inicio)}`}</span>
            </div>
          </Link>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        {atual && dias !== null ? (
          <Cartao>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Receita atual</p>
                <p className="mt-1 text-[1.15em] font-bold text-slate-900">
                  {situacaoReceita(atual) === "vencida" ? "Venceu em " : "Vale até "}
                  {dataCurta(validadeAte(atual))}
                </p>
              </div>
              <SituacaoSelo dias={dias} />
            </div>
            {dias >= 0 && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={cn("h-full rounded-full", dias <= 15 ? "bg-amber-400" : "bg-emerald-500")} style={{ width: `${Math.max(4, Math.min(100, (dias / atual.validadeDias) * 100))}%` }} />
              </div>
            )}
            <p className="mt-3 text-[0.95em] text-slate-500">{atual.itens.map((i) => i.nome).join(" · ")}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => nav(r(`/receitas/${atual.id}`))}>
                <FileText className="h-4 w-4" /> Ver receita
              </Button>
              {situacaoReceita(atual) !== "valida" && !proxima && (
                <Button className="h-11 flex-1 rounded-xl" onClick={() => nav(r("/renovar"))}>
                  <RefreshCw className="h-4 w-4" /> Renovar
                </Button>
              )}
            </div>
          </Cartao>
        ) : (
          <Cartao className="border-emerald-200 bg-gradient-to-br from-white to-emerald-50">
            <p className="text-[1.15em] font-bold text-slate-900">Vamos renovar a sua receita?</p>
            <p className="mt-1 text-[0.95em] text-slate-500">Escolha os remédios, o horário, e o médico atende você pelo Google Meet.</p>
            {!proxima && (
              <Button className="mt-4 h-12 w-full rounded-2xl text-base" onClick={() => nav(r("/renovar"))}>
                Pedir renovação
              </Button>
            )}
          </Cartao>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="grid grid-cols-2 gap-3">
        <Atalho icone={RefreshCw} titulo="Renovar receita" sub="Em 4 passos" para={r("/renovar")} destaque />
        <Atalho icone={MessageCircle} titulo="Assistente" sub="Tire dúvidas" para={r("/assistente")} />
        <Atalho icone={CalendarClock} titulo="Consultas" sub="Horários e Meet" para={r("/consultas")} />
        <Atalho icone={CreditCard} titulo="Assinatura" sub={ass?.status === "ativa" ? "Plano ativo" : "Ver planos"} para={r("/assinatura")} />
      </motion.div>

      <Link to={r("/ajuda")}>
        <Cartao className="mt-1 flex items-center gap-3 py-4">
          <HelpCircle className="h-5 w-5 text-emerald-600" />
          <span className="flex-1 font-semibold text-slate-800">Como funciona e perguntas frequentes</span>
          <ChevronRight className="h-4 w-4 text-slate-300" />
        </Cartao>
      </Link>
    </div>
  );
};

const Atalho = ({ icone: Icone, titulo, sub, para, destaque }: { icone: typeof RefreshCw; titulo: string; sub: string; para: string; destaque?: boolean }) => (
  <Link
    to={para}
    className={cn(
      "flex min-h-[116px] flex-col justify-between rounded-3xl border p-4 transition active:scale-[0.97]",
      destaque ? "border-transparent bg-slate-900 text-white shadow-lg shadow-slate-900/20" : "border-slate-200/80 bg-white text-slate-800 shadow-sm",
    )}
  >
    <span className={cn("grid h-10 w-10 place-items-center rounded-2xl", destaque ? "bg-white/10" : "bg-emerald-50 text-emerald-600")}>
      <Icone className="h-5 w-5" />
    </span>
    <span>
      <span className="block font-bold leading-tight">{titulo}</span>
      <span className={cn("block text-xs", destaque ? "text-slate-300" : "text-slate-500")}>{sub}</span>
    </span>
  </Link>
);

export default Inicio;
