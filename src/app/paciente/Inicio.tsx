import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CalendarClock, ChevronRight, ClipboardCheck, Clock, HelpCircle, MessageCircle, RefreshCw, Stethoscope, Video, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { lerRascunho } from "./rascunho";
import { PLANO, reais, dataCurta, minutosParaPagar, quandoLongo, reservaValida, useEstado } from "../dados";
import { r } from "../base";
import { Cartao, Destaque, Moldura, Selo, Sobretitulo } from "../ui";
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
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="pb-2 pt-3">
        <Sobretitulo>{saudacao()}</Sobretitulo>
        <h1 className="titulo mt-2 text-[2em] text-slate-900">
          {p.nome.split(" ")[0]}
          <span className="text-emerald-600">.</span>
        </h1>
      </motion.div>

      {continuar && (
        <Link to={continuar} className="block transition active:scale-[0.99]">
          <Destaque icone={RefreshCw}>
            <Sobretitulo>Falta pouco</Sobretitulo>
            <p className="titulo mt-2 text-[1.4em] text-white">Continuar meu pedido</p>
            <p className="mt-2 text-[0.95em] leading-relaxed text-white/70">Você começou e ainda não enviou. Toque para voltar de onde parou.</p>
          </Destaque>
        </Link>
      )}

      {aberto && consulta && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Link to={r(`/consultas/${consulta.id}`)} className="block transition active:scale-[0.99]">
            <Destaque icone={aguardando ? Clock : Video} tom={aguardando && !plantao ? "ambar" : "verde"}>
              <p className={cn("sobretitulo", aguardando && !plantao && "!text-amber-300")}>
                {plantao ? "Comprovante enviado · em conferência" : aguardando ? "Horário reservado · falta o pagamento" : "Sua teleconsulta está confirmada"}
              </p>
              <p className="titulo mt-2 text-[1.4em] text-white first-letter:uppercase">{plantao ? "Na fila do médico de plantão" : quandoLongo(consulta.inicio)}</p>
              <p className="mt-2 text-[0.95em] text-white/70">
                {plantao ? "O médico chama no WhatsApp" : aguardando ? `Libera em ${prazoTexto(minutosParaPagar(aberto))}` : consulta.linkEnviadoEm ? "Link enviado no WhatsApp" : "Link chega pelo WhatsApp"}
              </p>
              <Seguir className={cn("mt-5", aguardando && !plantao && "!text-amber-300")}>{plantao ? "Ver consulta" : aguardando ? "Combinar pagamento" : "Abrir sala de espera"}</Seguir>
            </Destaque>
          </Link>
        </motion.div>
      )}

      {!aberto && !continuar && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Destaque icone={ClipboardCheck}>
            <div className="flex items-center justify-between gap-3">
              <Moldura icone={RefreshCw} />
              <p className="text-right text-sm leading-tight text-white/60">
                <span className="block text-[1.25rem] font-semibold tracking-tight text-white">{reais(PLANO.avulsa)}</span>
                pagamento único
              </p>
            </div>
            <p className="titulo mt-4 text-[1.4em] text-white">Renovar receita</p>
            <p className="mt-2 text-[0.95em] leading-relaxed text-white/70">Escolha os remédios, responda 3 perguntas e pague. O médico de plantão chama você por vídeo e decide a renovação na consulta.</p>
            <Button className="mt-5 h-[50px] w-full rounded-full text-base" onClick={() => nav(r("/renovar"))}>
              Pedir renovação <ArrowRight className="h-4 w-4" />
            </Button>
          </Destaque>
        </motion.div>
      )}

      {ultima && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Cartao>
            <div className="flex items-start justify-between gap-3">
              <Sobretitulo>Última receita</Sobretitulo>
              <Selo cor="verde">Enviada</Selo>
            </div>
            <p className="mt-2 text-[1.15em] font-semibold tracking-tight text-slate-900">Enviada em {dataCurta(ultima.enviadaEm)}</p>
            <p className="mt-2 text-[0.95em] leading-relaxed text-slate-500">
              Veja a validade na própria receita digital, que chegou no seu WhatsApp ou e-mail. Peça a renovação com antecedência.
            </p>
            <Link to={r("/receitas")} className="mt-2 inline-flex min-h-11 items-center">
              <Seguir>Minhas receitas</Seguir>
            </Link>
          </Cartao>
        </motion.div>
      )}

      <BotaoComunidade />

      <motion.nav aria-label="Atalhos" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Cartao className="divide-y divide-white/[0.06] p-0">
          {(aberto || continuar) && <Atalho icone={RefreshCw} titulo="Renovar receita" sub={`Consulta ${reais(PLANO.avulsa)}`} para={r("/renovar")} />}
          <Atalho icone={Stethoscope} titulo="Consulta nova" sub="Sem tratamento ou quadro novo" para={r("/nova-consulta")} />
          <Atalho icone={CalendarClock} titulo="Consultas" sub="Horários e pagamento" para={r("/consultas")} />
          <Atalho icone={MessageCircle} titulo="Assistente" sub="Tire dúvidas" para={r("/assistente")} />
          <Atalho icone={HelpCircle} titulo="Como funciona" sub="Perguntas frequentes" para={r("/ajuda")} />
        </Cartao>
      </motion.nav>
    </div>
  );
};

/** Chamada em texto com seta, no lugar de mais um botão cheio. */
const Seguir = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center gap-2 font-semibold text-emerald-600", className)}>
    {children} <ArrowRight className="h-4 w-4" />
  </span>
);

const Atalho = ({ icone, titulo, sub, para }: { icone: LucideIcon; titulo: string; sub: string; para: string }) => (
  <Link to={para} className="flex items-center gap-4 px-5 py-3.5 transition active:bg-white/[0.03]">
    <Moldura icone={icone} />
    <span className="min-w-0 flex-1">
      <span className="block font-semibold tracking-tight text-slate-900">{titulo}</span>
      <span className="block text-sm text-slate-500">{sub}</span>
    </span>
    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
  </Link>
);

export default Inicio;
