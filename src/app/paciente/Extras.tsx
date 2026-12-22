import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bell, CheckCircle2, ChevronDown, MessageCircle, ShieldCheck, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { WHATSAPP_NUMBER } from "@/lib/receitas";
import { MEDICO, PLANO, acoes, dataCurta, dataHora, reais, situacaoReceita, useEstado, validadeAte } from "../dados";
import { r } from "../base";
import { Cartao, Logo, Rodape, Titulo } from "../ui";

/* ─── Avisos ─── */
export const Notificacoes = () => {
  const e = useEstado();
  const nav = useNavigate();
  const pid = e.pacienteLogadoId!;
  const lista = e.notificacoes.filter((n) => n.pacienteId === pid);

  useEffect(() => {
    const t = setTimeout(() => acoes.marcarNotificacoesLidas(pid), 1500);
    return () => clearTimeout(t);
  }, [pid, lista.length]);

  return (
    <div>
      <Titulo>Avisos</Titulo>
      {lista.length === 0 && (
        <Cartao className="text-center text-slate-500">
          <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" /> Nenhum aviso por enquanto.
        </Cartao>
      )}
      <div className="space-y-2">
        {lista.map((n) => (
          <button key={n.id} onClick={() => n.rota && nav(r(n.rota))} className={cn("flex w-full items-start gap-3 rounded-2xl border p-4 text-left", n.lida ? "border-slate-200 bg-white" : "border-emerald-200 bg-emerald-50/70")}>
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
    r: "Você escolhe os remédios que já usa, responde 3 perguntas de segurança e marca o horário. No horário, o médico atende você pelo Google Meet. Se ele avaliar que pode renovar, a receita aparece aqui no app logo depois da consulta.",
  },
  {
    p: "Quanto custa?",
    r: `A consulta avulsa custa ${reais(PLANO.avulsa)}. O plano mensal custa ${reais(PLANO.valor)} por mês e inclui 1 teleconsulta de renovação por mês, com todos os seus remédios contínuos elegíveis na mesma consulta. Pode ser cancelado no próprio app, na tela Assinatura.`,
  },
  {
    p: "Quais remédios vocês renovam?",
    r: "Remédios de uso contínuo de um tratamento que você já faz, como pressão, diabetes, colesterol e tireoide. Não renovamos remédios de receita azul (B) ou amarela (A), como calmantes e remédios para dormir, nem antibióticos. Antidepressivos também ficam fora por enquanto.",
  },
  {
    p: "A receita vale na farmácia?",
    r: "A receita sai com assinatura digital ICP-Brasil e QR Code, que a farmácia usa para conferir. Você pode mostrar no celular ou imprimir.",
  },
  {
    p: "Quais são os horários de atendimento?",
    r: "De segunda a sexta, das 10h às 20h. Na hora de marcar, o app mostra só os horários em que o médico está disponível.",
  },
  {
    p: "Preciso instalar o Google Meet?",
    r: "No computador, não: abre no navegador. No celular, o Meet pede para instalar o aplicativo na primeira vez. Use a sala de espera para testar câmera e microfone antes.",
  },
  {
    p: "E se o médico não renovar?",
    r: "O médico explica o motivo e orienta o próximo passo, como uma consulta presencial ou exames. A orientação fica registrada em Consultas.",
  },
  {
    p: "Meus dados estão seguros?",
    r: "Seus dados de saúde são usados só para o seu atendimento, conforme a LGPD, e ficam guardados no prontuário pelo prazo exigido pelas normas do CFM.",
  },
];

export const Ajuda = () => {
  const [aberta, setAberta] = useState<number | null>(0);
  return (
    <div>
      <Titulo voltar={r()}>Ajuda</Titulo>
      <div className="space-y-2">
        {PERGUNTAS.map((q, i) => (
          <Cartao key={q.p} className="p-0">
            <button className="flex w-full items-center justify-between gap-3 p-4 text-left font-bold text-slate-900" onClick={() => setAberta(aberta === i ? null : i)} aria-expanded={aberta === i}>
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
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center rounded-xl border border-slate-200 font-semibold text-slate-700">
            WhatsApp
          </a>
        </div>
      </Cartao>
    </div>
  );
};

/* ─── Verificação pública da receita (lida pelo QR Code) ─── */
export const Verificar = () => {
  const { codigo } = useParams();
  const e = useEstado();
  const rx = e.receitas.find((x) => x.codigo === codigo);
  const valida = rx && situacaoReceita(rx) !== "vencida";
  const nome = rx ? e.pacientes.find((p) => p.id === rx.pacienteId)?.nome ?? "" : "";
  const iniciais = nome
    .split(" ")
    .map((n, i, a) => (i === 0 || i === a.length - 1 ? n : `${n[0]}.`))
    .join(" ");

  return (
    <div className="min-h-[calc(100dvh-24px)] bg-slate-50">
      <div className="mx-auto max-w-md px-6 py-10">
        <Logo pequeno />
        <h1 className="mt-8 text-2xl font-bold text-slate-900">Verificação de receita</h1>
        <p className="mt-1 font-mono text-slate-500">{codigo}</p>
        <Cartao className="mt-6">
          {rx ? (
            <>
              <p className={cn("flex items-center gap-2 text-lg font-bold", valida ? "text-emerald-700" : "text-red-700")}>
                {valida ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
                {valida ? "Receita encontrada e dentro da validade" : "Receita vencida"}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Paciente</dt>
                  <dd className="text-slate-900">{iniciais}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Médico</dt>
                  <dd className="text-slate-900">
                    {MEDICO.nome}, {MEDICO.crm}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Emitida</dt>
                  <dd className="text-slate-900">{dataCurta(rx.emitidaEm)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Válida até</dt>
                  <dd className="text-slate-900">{dataCurta(validadeAte(rx))}</dd>
                </div>
              </dl>
              <ul className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-700">
                {rx.itens.map((i) => (
                  <li key={i.nome}>• {i.nome}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="flex items-center gap-2 font-bold text-red-700">
              <XCircle className="h-6 w-6" /> Código não encontrado
            </p>
          )}
        </Cartao>
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4" /> A assinatura digital ICP-Brasil também pode ser conferida em validar.iti.gov.br.
        </p>
        <p className="mt-2 text-xs text-amber-700">Demonstração: esta página só encontra receitas criadas neste navegador.</p>
      </div>
      <Rodape />
    </div>
  );
};
