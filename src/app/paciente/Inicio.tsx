import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarClock, ChevronRight, Clock, Stethoscope, FileCheck2, HelpCircle, MessageCircle, RefreshCw, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { lerRascunho } from "./rascunho";
import { PLANO, reais, dataCurta, minutosParaPagar, quandoLongo, reservaValida, useEstado } from "../dados";
import { r } from "../base";
import { Cartao, Selo } from "../ui";
import { BotaoComunidade } from "../comunidade/Comunidade";
import { prazoTexto } from "../util";

const saudacao = () => {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};

const Inicio = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const ultima = e.receitas.find((x) => x.pacienteId === p.id);
  const aberto = e.pedidos.find((x) => x.pacienteId === p.id && (x.status === "agendado" || reservaValida(x)));
  const consulta = aberto ? e.consultas.find((c) => c.id === aberto.consultaId) : undefined;
  const aguardando = aberto?.status === "aguardando_pagamento";
  const plantao = aguardando && !!aberto?.comprovante;
  // Pedido começado e não enviado: leva de volta ao ponto em que a pessoa parou.
  const renovando = (lerRascunho<{ passo: number }>("renovacao", p.id).passo ?? 0) > 0;
  const consultando = lerRascunho<{ passo: number }>("consulta", p.id).passo !== undefined;
  const continuar = aberto ? null : renovando ? r("/renovar") : consultando ? r("/nova-consulta") : null;

  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[0.95em] text-slate-500">{saudacao()},</p>
        <h1 className="text-[1.9em] font-bold leading-tight tracking-tight text-slate-900">{p.nome.split(" ")[0]}</h1>
      </motion.div>

      {continuar && (
        <Link to={continuar} className="block rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-lg">
          <p className="text-[1.3em] font-bold">Continuar meu pedido</p>
          <p className="mt-1 text-[0.95em] text-white/90">Você começou e ainda não enviou. Toque para voltar de onde parou.</p>
        </Link>
      )}

      {aberto && consulta && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Link
            to={r(`/consultas/${consulta.id}`)}
            className={cn(
              "block overflow-hidden rounded-3xl p-5 text-white shadow-lg",
              aguardando ? "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-600/20" : "bg-gradient-to-br from-emerald-600 to-teal-700 shadow-emerald-700/20",
            )}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
              {plantao ? "Comprovante enviado · em conferência" : aguardando ? "Horário reservado · falta o pagamento" : "Sua teleconsulta está confirmada"}
            </p>
            <p className="mt-1 text-[1.3em] font-bold first-letter:uppercase">{plantao ? "Na fila do médico de plantão" : quandoLongo(consulta.inicio)}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className={cn("inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold", aguardando ? "text-orange-700" : "text-emerald-700")}>
                {aguardando ? <Clock className="h-4 w-4" /> : <Video className="h-4 w-4" />} {plantao ? "Ver consulta" : aguardando ? "Combinar pagamento" : "Abrir sala de espera"}
              </span>
              <span className="text-right text-sm text-white/85">
                {plantao ? "O médico chama no WhatsApp" : aguardando ? `Libera em ${prazoTexto(minutosParaPagar(aberto))}` : consulta.linkEnviadoEm ? "Link enviado no WhatsApp" : "Link chega pelo WhatsApp"}
              </span>
            </div>
          </Link>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        {ultima ? (
          <Cartao>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Última receita</p>
                <p className="mt-1 text-[1.15em] font-bold text-slate-900">Enviada em {dataCurta(ultima.enviadaEm)}</p>
              </div>
              <Selo cor="verde">Enviada</Selo>
            </div>
            <p className="mt-2 text-[0.95em] text-slate-500">
              Veja a validade na própria receita digital, que chegou no seu WhatsApp ou e-mail. Peça a renovação com antecedência.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" className="h-12 flex-auto rounded-xl" onClick={() => nav(r("/receitas"))}>
                <FileCheck2 className="h-4 w-4" /> Minhas receitas
              </Button>
              {!aberto && (
                <Button className="h-12 flex-auto rounded-xl" onClick={() => nav(r("/renovar"))}>
                  <RefreshCw className="h-4 w-4" /> Renovar
                </Button>
              )}
            </div>
          </Cartao>
        ) : (
          <Cartao className="border-emerald-200 bg-gradient-to-br from-white to-emerald-50">
            <p className="text-[1.15em] font-bold text-slate-900">Vamos renovar a sua receita?</p>
            <p className="mt-1 text-[0.95em] text-slate-500">Escolha os remédios, responda 3 perguntas e pague. O médico de plantão chama você por vídeo e decide a renovação na consulta.</p>
            {!aberto && (
              <Button className="mt-4 h-12 w-full rounded-2xl text-base" onClick={() => nav(r("/renovar"))}>
                Pedir renovação
              </Button>
            )}
          </Cartao>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="grid grid-cols-2 gap-3">
        <Atalho icone={RefreshCw} titulo="Renovar receita" sub={`Consulta ${reais(PLANO.avulsa)}`} para={r("/renovar")} destaque />
        <Atalho icone={MessageCircle} titulo="Assistente" sub="Tire dúvidas" para={r("/assistente")} />
        <Atalho icone={CalendarClock} titulo="Consultas" sub="Horários e pagamento" para={r("/consultas")} />
        <Atalho icone={Stethoscope} titulo="Consulta nova" sub="Sem tratamento ou quadro novo" para={r("/nova-consulta")} />
      </motion.div>

      <BotaoComunidade />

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
      destaque ? "border-transparent bg-[hsl(160,84%,39%)] text-[#0F1115] shadow-lg shadow-emerald-600/20" : "border-slate-200/80 bg-white text-slate-800 shadow-sm",
    )}
  >
    <span className={cn("grid h-10 w-10 place-items-center rounded-2xl", destaque ? "bg-black/10" : "bg-emerald-50 text-emerald-600")}>
      <Icone className="h-5 w-5" />
    </span>
    <span>
      <span className="block font-bold leading-tight">{titulo}</span>
      <span className={cn("block text-xs", destaque ? "text-[#0F1115]/70" : "text-slate-500")}>{sub}</span>
    </span>
  </Link>
);

export default Inicio;
