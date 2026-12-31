import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { WHATSAPP_NUMBER } from "@/lib/receitas";
import { PLANO, dataHora, reais, useEstado } from "../dados";
import { acoes } from "../acoes";
import { r } from "../base";
import { Cartao, Titulo } from "../ui";

/* ─── Avisos ─── */
export const Notificacoes = () => {
  const e = useEstado();
  const nav = useNavigate();
  const pid = e.pacienteLogadoId!;
  const lista = e.notificacoes.filter((n) => n.pacienteId === pid);

  const temNova = lista.some((n) => !n.lida);
  useEffect(() => {
    if (!temNova) return;
    const t = setTimeout(() => void acoes.marcarNotificacoesLidas(pid), 1500);
    return () => clearTimeout(t);
  }, [pid, temNova]);

  return (
    <div>
      <Titulo sobre="Acompanhe">Seus avisos.</Titulo>
      {lista.length === 0 && (
        <Cartao className="text-center text-slate-500">
          <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" /> Nenhum aviso por enquanto.
        </Cartao>
      )}
      <div className="space-y-2">
        {lista.map((n) => (
          <button
            key={n.id}
            onClick={() => n.rota && nav(r(n.rota))}
            className={cn("flex w-full items-start gap-3 rounded-2xl border p-4 text-left", n.lida ? "border-slate-200 bg-white" : "border-emerald-200 bg-emerald-50/70")}
          >
            <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", n.lida ? "bg-slate-200" : "bg-emerald-500")} />
            <span className="flex-1">
              <span className="block font-bold text-slate-900">{n.titulo}</span>
              <span className="block text-[0.95em] text-slate-600">{n.texto}</span>
              <span className="mt-1 block text-xs text-slate-400">{dataHora(n.em)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ─── Ajuda ─── */
const PERGUNTAS = [
  {
    p: "Como funciona a renovação?",
    r: "Você escolhe os remédios que já usa, responde 3 perguntas de segurança, paga por Pix ou cartão e anexa o comprovante no app. Você entra na fila e o médico de plantão chama você pelo WhatsApp do cadastro para a consulta por vídeo (Google Meet). Se ele avaliar que pode renovar, a receita digital é enviada no seu WhatsApp ou e-mail.",
  },
  {
    p: "Quanto custa e como pago?",
    r: `A consulta avulsa custa ${reais(PLANO.avulsa)}, pagamento único, com uma teleconsulta, seja de renovação ou consulta nova. Você paga por Pix ou cartão na própria tela do app e anexa o comprovante. A secretária confere o pagamento e o médico de plantão chama você pelo WhatsApp. O plano mensal de ${reais(PLANO.valor)} chega em breve.`,
  },
  {
    p: "E se eu desistir ou a receita não for renovada?",
    r: "Você pode desistir em até 7 dias da contratação e receber tudo de volta, desde que a consulta ainda não tenha sido realizada. Depois da consulta, não há devolução por desistência, e continua valendo o reembolso quando o médico não puder renovar. As regras completas estão na Política de reembolso, no rodapé.",
  },
  {
    p: "Quais remédios vocês renovam?",
    r: "Remédios de uso contínuo de um tratamento que você já faz, como pressão, diabetes, colesterol, tireoide e antidepressivos, sempre com avaliação na teleconsulta e sem garantia de receita. Remédios de receita azul (B) ou amarela (A), como calmantes e alguns remédios para dormir, também são avaliados na consulta. Antibiótico não é renovação: peça uma consulta nova e o médico avalia. A consulta nova também serve para quem ainda não tem tratamento, pelo mesmo valor de R$ 39.",
  },
  {
    p: "Como recebo a receita?",
    r: "A receita é emitida numa plataforma de receita digital, com assinatura eletrônica, e chega no seu WhatsApp ou e-mail. Quando o médico anexa, uma cópia em PDF também fica na aba Receitas do app.",
  },
  {
    p: "Quais são os horários de atendimento?",
    r: "De segunda a sexta, das 10h às 20h (horário de Brasília). Fora desse horário, você pode pagar e enviar o comprovante; o atendimento começa no próximo horário.",
  },
  {
    p: "Como entro na consulta?",
    r: "O médico de plantão envia o link do Google Meet no seu WhatsApp. No computador, abre no navegador. No celular, o Meet pede para instalar o aplicativo na primeira vez. Use a sala de espera do app para testar câmera e microfone antes.",
  },
  {
    p: "E se o médico não renovar?",
    r: "O médico explica o motivo e orienta o próximo passo, como uma consulta presencial ou exames. A orientação fica registrada em Consultas.",
  },
  {
    p: "Meus dados estão seguros?",
    r: "Seus dados de saúde são usados só para o seu atendimento, conforme a LGPD. O médico vê o prontuário; a equipe de atendimento vê só o necessário para agenda, pagamento e entrega. Nada é apagado do prontuário, que fica guardado pelo prazo exigido pelas normas do CFM.",
  },
];

export const Ajuda = () => {
  const [aberta, setAberta] = useState<number | null>(0);
  return (
    <div>
      <Titulo voltar={r()} sobre="Como funciona">Perguntas frequentes.</Titulo>
      <div className="space-y-2">
        {PERGUNTAS.map((q, i) => (
          <Cartao key={q.p} className="p-0">
            <button
              className="flex w-full items-center justify-between gap-3 p-4 text-left font-bold text-slate-900"
              onClick={() => setAberta(aberta === i ? null : i)}
              aria-expanded={aberta === i}
            >
              {q.p}
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-slate-400 transition", aberta === i && "rotate-180")} />
            </button>
            {aberta === i && <p className="px-4 pb-4 text-[0.95em] leading-relaxed text-slate-600">{q.r}</p>}
          </Cartao>
        ))}
      </div>
      <Cartao className="mt-4">
        <p className="font-bold text-slate-900">Ainda com dúvida?</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link to={r("/assistente")} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 font-semibold text-white">
            <MessageCircle className="h-4 w-4" /> Chat
          </Link>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 items-center justify-center rounded-xl border border-slate-200 font-semibold text-slate-700"
          >
            WhatsApp
          </a>
        </div>
      </Cartao>
    </div>
  );
};
