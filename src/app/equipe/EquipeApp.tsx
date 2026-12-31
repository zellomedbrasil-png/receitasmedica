import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronRight,
  CircleUserRound,
  Clock,
  FileCheck2,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  Search,
  Send,
  Siren,
  Upload,
  Users,
  X,
  Receipt,
  Newspaper,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  AGENDA,
  COR_PEDIDO,
  Consulta,
  Estado,
  MEDICO,
  Medicamento,
  PREFIXO_ALERTA,
  Plataforma,
  ROTULO_PLATAFORMA,
  ROTULO_TIPO,
  Triagem,
  ehAlerta,
  MetodoPagamento,
  Pedido,
  ROTULO_METODO,
  ROTULO_PEDIDO,
  dataCurta,
  dataHora,
  diaSemana,
  gradeAgenda,
  hora,
  mesmoDia,
  minutosParaPagar,
  partesFortaleza,
  quandoLongo,
  reais,
  reservaValida,
  telefone,
  useEstado,
} from "../dados";
import { acoes } from "../acoes";
import {
  ROTULO_NOTIFICACAO,
  ehAntidepressivo,
  exigeNotificacao,
} from "../regras";
import { r } from "../base";
import { AvisoDemo, Cartao, Logo, Selo, Sobretitulo } from "../ui";
import { avisarErro, prazoTexto } from "../util";
import { usePublicacoes } from "../comunidade/publicacoes";
import PainelComunidade from "./PainelComunidade";
import { BotaoPdf } from "../paciente/Receitas";
import "../tema-site.css";
import "./equipe.css";

type Aba = "hoje" | "agenda" | "pacientes" | "mensagens" | "comunidade";

const idade = (nasc: string) =>
  nasc
    ? Math.floor(
        (Date.now() - new Date(nasc + "T12:00").getTime()) /
          (365.25 * 86_400_000),
      )
    : null;
const hojeISO = () =>
  new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
/** Data escolhida no formulário (AAAA-MM-DD) às 12h de Fortaleza. */
const dataParaISO = (d: string) =>
  new Date(`${d}T12:00:00-03:00`).toISOString();

/** Conversa com o paciente no WhatsApp, com a mensagem pronta. */
const linkWhatsappPaciente = (whatsapp: string, texto: string) =>
  `https://wa.me/55${whatsapp}?text=${encodeURIComponent(texto)}`;
const textoLink = (nome: string, inicio: string) =>
  `Olá, ${nome.split(" ")[0]}! Aqui é da equipe do receitas.site. Sua teleconsulta é ${quandoLongo(inicio)} (horário de Brasília). Link do Google Meet: `;
const textoPagamento = (nome: string, inicio: string) =>
  `Olá, ${nome.split(" ")[0]}! Aqui é da equipe do receitas.site. Recebemos a sua reserva para ${quandoLongo(inicio)}. Para confirmar, o valor da consulta é R$ 39,00 (Pix ou cartão).`;

/** Roda a ação e mostra o erro, se houver. */
const useAcao = () => {
  const [ocupado, setOcupado] = useState(false);
  const executar = async (f: () => Promise<unknown>) => {
    setOcupado(true);
    try {
      await f();
      return true;
    } catch (err) {
      avisarErro(err);
      return false;
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, executar };
};

/* ─── Peças do painel ─── */
const Cabecalho = ({
  sobre,
  sub,
  className,
  children,
}: {
  sobre?: ReactNode;
  sub?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <div className={cn("mb-6", className)}>
    {sobre && <Sobretitulo className="mb-1.5">{sobre}</Sobretitulo>}
    <h1 className="titulo text-2xl text-slate-900 md:text-[1.75rem]">
      {children}
    </h1>
    {sub && <p className="mt-2 text-sm text-slate-500">{sub}</p>}
  </div>
);

const Secao = ({
  id,
  titulo,
  total,
  dica,
  children,
}: {
  id?: string;
  titulo: ReactNode;
  total?: number;
  dica?: ReactNode;
  children: ReactNode;
}) => (
  <section id={id} className="scroll-mt-20">
    <h2 className="mb-3 flex items-center gap-2 font-semibold tracking-tight text-slate-900">
      <span className="first-letter:uppercase">{titulo}</span>
      {!!total && (
        <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-500">
          {total}
        </span>
      )}
    </h2>
    {dica && <p className="-mt-1 mb-3 text-sm text-slate-500">{dica}</p>}
    {children}
  </section>
);

const Painel = ({ children }: { children: ReactNode }) => (
  <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
    {children}
  </div>
);

const Iniciais = ({ nome }: { nome: string }) => {
  const partes = nome.trim().split(/\s+/);
  return (
    <span
      aria-hidden="true"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-xs font-semibold text-emerald-700"
    >
      {partes[0]?.[0]}
      {partes.length > 1 && partes[partes.length - 1][0]}
    </span>
  );
};

/** Escolha entre opções, em uma cápsula só. */
const Alternar = <T extends string>({
  valor,
  opcoes,
  mudar,
  rotulo,
}: {
  valor: T | null;
  opcoes: readonly (readonly [T, string])[];
  mudar: (v: T) => void;
  rotulo: string;
}) => (
  <div
    role="group"
    aria-label={rotulo}
    className="flex gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1"
  >
    {opcoes.map(([v, nome]) => (
      <button
        key={v}
        type="button"
        aria-pressed={valor === v}
        onClick={() => mudar(v)}
        className={cn(
          "min-h-[44px] flex-1 rounded-xl px-3 text-sm font-semibold transition-colors",
          valor === v
            ? "bg-emerald-600 text-white"
            : "text-slate-500 hover:text-slate-900",
        )}
      >
        {nome}
      </button>
    ))}
  </div>
);

/* ─── Marcar pago ─── */
const MarcarPago = ({
  pedido,
  compacto,
}: {
  pedido: Pedido;
  compacto?: boolean;
}) => {
  const [metodo, setMetodo] = useState<MetodoPagamento>("pix");
  const { ocupado, executar } = useAcao();
  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Forma de pagamento"
        className="h-9 min-w-0 flex-1 rounded-lg border border-white/15 bg-[#16191f] px-2 text-sm text-slate-900 md:flex-none"
        value={metodo}
        onChange={(ev) => setMetodo(ev.target.value as MetodoPagamento)}
      >
        {(Object.keys(ROTULO_METODO) as MetodoPagamento[]).map((m) => (
          <option key={m} value={m}>
            {ROTULO_METODO[m]}
          </option>
        ))}
      </select>
      <Button
        size="sm"
        className="flex-1 md:flex-none"
        disabled={ocupado}
        onClick={() =>
          executar(() => acoes.confirmarPagamento(pedido.id, metodo))
        }
      >
        {ocupado ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Check className="h-4 w-4" />
        )}{" "}
        {compacto ? "Pago" : "Marcar pago"}
      </Button>
    </div>
  );
};

/* ─── Comprovante enviado pelo paciente (plantão) ─── */
const VerComprovante = ({ pedido }: { pedido: Pedido }) => {
  const [abrindo, setAbrindo] = useState(false);
  if (!pedido.comprovante) return null;
  const abrir = async () => {
    setAbrindo(true);
    const aba = window.open("", "_blank");
    try {
      const url = await acoes.urlComprovante(pedido);
      if (!url) throw new Error("Comprovante não encontrado.");
      if (aba) aba.location.href = url;
      else window.location.href = url;
    } catch (err) {
      aba?.close();
      avisarErro(err);
    } finally {
      setAbrindo(false);
    }
  };
  return (
    <Button size="sm" variant="outline" onClick={abrir} disabled={abrindo}>
      {abrindo ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Receipt className="h-4 w-4" />
      )}{" "}
      Ver comprovante
    </Button>
  );
};

/* ─── Triagem (só o médico vê) ─── */
const Alerta = ({
  cor,
  children,
}: {
  cor: "vermelho" | "amarelo" | "azul";
  children: React.ReactNode;
}) => (
  <p
    className={cn(
      "flex gap-2 rounded-xl p-2.5 text-sm",
      cor === "vermelho"
        ? "bg-red-50 text-red-800"
        : cor === "amarelo"
          ? "bg-amber-50 text-amber-800"
          : "bg-sky-50 text-sky-800",
    )}
  >
    {cor === "vermelho" ? (
      <Siren className="h-4 w-4 shrink-0" />
    ) : (
      <AlertTriangle className="h-4 w-4 shrink-0" />
    )}
    <span>{children}</span>
  </p>
);

const TriagemCartao = ({
  tipo,
  tri,
  meds,
  anteriores,
}: {
  tipo: Pedido["tipo"];
  tri: Triagem;
  meds: Medicamento[];
  anteriores: string[];
}) => {
  const azul = tri.azulOuAmarela ?? tri.controladoOuAntibiotico;
  const alertas = [
    tri.pensamentosAutoagressao && (
      <Alerta key="pens" cor="vermelho">
        Relatou pensamentos de se machucar ou de não querer viver.
      </Alerta>
    ),
    tri.humorPiorou && (
      <Alerta key="humor" cor="vermelho">
        Relatou piora do humor nas últimas semanas.
      </Alerta>
    ),
    tri.sinaisAlarme && (
      <Alerta key="alarme" cor="vermelho">
        Marcou sinal de alarme (falta de ar, dor no peito, confusão, desmaio ou
        febre alta que não baixa).
      </Alerta>
    ),
    tri.sintomaNovo && (
      <Alerta key="sint" cor="vermelho">
        Relatou sintoma novo ou piora recente.
      </Alerta>
    ),
    azul && (
      <Alerta key="azul" cor="amarelo">
        Marcou que usa remédio de receita azul ou amarela (exige Notificação de
        Receita).
      </Alerta>
    ),
    tri.mudouDose && (
      <Alerta key="dose" cor="amarelo">
        Outro médico mudou a dose desde a última receita.
      </Alerta>
    ),
  ].filter(Boolean);

  return (
    <Cartao>
      <p className="font-bold text-slate-900">Triagem · {ROTULO_TIPO[tipo]}</p>
      {tipo === "consulta" && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-slate-500">Motivo</dt>
          <dd className="text-slate-800">
            {tri.motivo === "sem_tratamento"
              ? "Ainda não tem tratamento"
              : "Quadro novo"}
          </dd>
          <dt className="text-slate-500">Queixa</dt>
          <dd className="text-slate-800">{tri.sintomas || "—"}</dd>
          <dt className="text-slate-500">Início</dt>
          <dd className="text-slate-800">{tri.inicioSintomas || "—"}</dd>
          <dt className="text-slate-500">Febre</dt>
          <dd className="text-slate-800">
            {tri.febre === undefined
              ? "—"
              : tri.febre
                ? `Sim${tri.temperatura ? `, ${tri.temperatura} °C` : ""}`
                : "Não"}
          </dd>
          <dt className="text-slate-500">Alergias</dt>
          <dd className="text-slate-800">{tri.alergias || "—"}</dd>
        </dl>
      )}
      <div className="mt-2 space-y-2">
        {alertas.length ? (
          alertas
        ) : (
          <p className="text-sm text-emerald-700">Sem alertas na triagem.</p>
        )}
        {tri.observacao && (
          <p className="text-sm italic text-slate-600">“{tri.observacao}”</p>
        )}
      </div>
      {meds.length > 0 && (
        <>
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Remédios pedidos
          </p>
          <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
            {meds.map((m) => {
              const b = exigeNotificacao(m.nome);
              return (
                <li
                  key={m.id}
                  className={cn(b && "font-medium text-amber-800")}
                >
                  {m.nome}: {m.posologia} ({m.condicao})
                  {b && ` · exige ${ROTULO_NOTIFICACAO[b]}`}
                  {!b && ehAntidepressivo(m.nome) && " · antidepressivo"}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {anteriores.length > 0 && (
        <p className="mt-3 text-xs text-slate-400">
          Receitas anteriores: {anteriores.join(", ")}
        </p>
      )}
    </Cartao>
  );
};

/* ─── Atendimento (painel lateral de uma consulta) ─── */
const Atendimento = ({
  consulta,
  fechar,
}: {
  consulta: Consulta;
  fechar: () => void;
}) => {
  const e = useEstado();
  const medico = e.equipe?.papel === "medico";
  const pedido = e.pedidos.find((p) => p.id === consulta.pedidoId);
  const p = e.pacientes.find((x) => x.id === consulta.pacienteId);
  const [modo, setModo] = useState<"enviada" | "nao">("enviada");
  const [data, setData] = useState(hojeISO());
  const [plataforma, setPlataforma] = useState<Plataforma | null>(null);
  const [observacao, setObservacao] = useState(
    "Enviada no WhatsApp e no e-mail do paciente.",
  );
  const [pdf, setPdf] = useState<File | null>(null);
  const [motivo, setMotivo] = useState("");
  const { ocupado, executar } = useAcao();
  const painel = useRef<HTMLElement>(null);

  // Fecha com Esc e trava a rolagem do fundo enquanto o atendimento está aberto.
  const fecharRef = useRef(fechar);
  fecharRef.current = fechar;
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const rolagem = document.body.style.overflow;
    const tecla = (ev: KeyboardEvent) =>
      ev.key === "Escape" && fecharRef.current();
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", tecla);
    painel.current?.focus();
    return () => {
      document.body.style.overflow = rolagem;
      document.removeEventListener("keydown", tecla);
      antes?.focus?.();
    };
  }, []);
  if (!pedido || !p) return null;

  const meds = p.medicamentos.filter((m) =>
    pedido.medicamentoIds.includes(m.id),
  );
  const receita = e.receitas.find((x) => x.pedidoId === pedido.id);
  const anteriores = e.receitas.filter(
    (x) => x.pacienteId === p.id && x.pedidoId !== pedido.id,
  );
  const tri = pedido.triagem;
  const anos = idade(p.nascimento);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-[2px]"
      onClick={fechar}
    >
      <aside
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-label={`Atendimento de ${p.nome}`}
        tabIndex={-1}
        className="h-full w-full overflow-y-auto overscroll-contain bg-slate-50 shadow-2xl outline-none md:max-w-2xl md:border-l md:border-white/10"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-white/[0.07] bg-slate-50/85 px-4 py-2 backdrop-blur-xl md:px-6 md:py-3">
          <div className="min-w-0 flex-1">
            <h2 className="titulo truncate text-lg text-slate-900 md:text-2xl">
              {p.nome}
            </h2>
            <p className="truncate text-xs text-slate-500">
              {ROTULO_TIPO[pedido.tipo]} · {dataHora(consulta.inicio)}
            </p>
          </div>
          <button
            onClick={fechar}
            aria-label="Fechar"
            className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-white/[0.06]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-4 pb-[calc(2rem+env(safe-area-inset-bottom))] md:p-6">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-1 text-sm">
            {(
              [
                medico && anos !== null && ["Idade", `${anos} anos`],
                medico && ["CPF", p.cpf],
                ["WhatsApp", telefone(p.whatsapp)],
                p.email && ["E-mail", p.email],
              ].filter(Boolean) as [string, string][]
            ).map(([t, v]) => (
              <div
                key={t}
                className={cn("min-w-0", t === "E-mail" && "col-span-2")}
              >
                <dt className="text-xs text-slate-400">{t}</dt>
                <dd className="break-words font-medium text-slate-800">{v}</dd>
              </div>
            ))}
            {medico && (
              <div className="col-span-2">
                <dt className="text-xs text-slate-400">Alergias</dt>
                <dd className="font-semibold text-slate-900">
                  {p.alergias || "—"}
                </dd>
              </div>
            )}
          </dl>

          <Cartao>
            <div className="flex flex-wrap items-center gap-2">
              <Selo cor={COR_PEDIDO[pedido.status]}>
                {ROTULO_PEDIDO[pedido.status]}
              </Selo>
              {pedido.pagoEm && (
                <Selo cor="verde">Pago em {dataHora(pedido.pagoEm)}</Selo>
              )}
              {consulta.linkEnviadoEm ? (
                <Selo cor="verde">
                  Link enviado {dataHora(consulta.linkEnviadoEm)}
                </Selo>
              ) : (
                pedido.status === "agendado" && (
                  <Selo cor="amarelo">Link não enviado</Selo>
                )
              )}
            </div>
            {pedido.status === "aguardando_pagamento" && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <span>
                  {pedido.comprovante
                    ? `Plantão: comprovante enviado ${pedido.comprovanteEm ? dataHora(pedido.comprovanteEm) : ""}. Confira e marque pago.`
                    : reservaValida(pedido)
                      ? `Reserva vence em ${prazoTexto(minutosParaPagar(pedido))}`
                      : "Prazo de 2 horas vencido"}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <VerComprovante pedido={pedido} />
                  <MarcarPago pedido={pedido} />
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button asChild size="sm" variant="outline">
                <a
                  href={linkWhatsappPaciente(
                    p.whatsapp,
                    pedido.status === "agendado"
                      ? textoLink(p.nome, consulta.inicio)
                      : textoPagamento(p.nome, consulta.inicio),
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp do paciente
                </a>
              </Button>
              {pedido.status === "agendado" && (
                <Button
                  size="sm"
                  variant={consulta.linkEnviadoEm ? "outline" : "default"}
                  disabled={ocupado}
                  onClick={() =>
                    executar(() => acoes.registrarLinkEnviado(consulta.id))
                  }
                >
                  <Send className="h-4 w-4" />{" "}
                  {consulta.linkEnviadoEm
                    ? "Enviei de novo"
                    : "Marquei: link enviado"}
                </Button>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              O link do Google Meet é criado fora do app e enviado pelo WhatsApp
              do paciente.
            </p>
          </Cartao>

          {medico && tri && (
            <TriagemCartao
              tipo={pedido.tipo}
              tri={tri}
              meds={meds}
              anteriores={anteriores.map((x) => dataCurta(x.enviadaEm))}
            />
          )}

          {medico && pedido.status === "agendado" && (
            <Cartao>
              <div className="mb-4">
                <Alternar<"enviada" | "nao">
                  rotulo="Resultado da consulta"
                  valor={modo}
                  mudar={setModo}
                  opcoes={
                    [
                      ["enviada", "Receita enviada"],
                      ["nao", "Não renovada"],
                    ] as const
                  }
                />
              </div>
              <label className="mb-3 flex items-center gap-2 text-sm text-slate-600">
                Data
                <Input
                  type="date"
                  className="w-44"
                  value={data}
                  max={hojeISO()}
                  onChange={(ev) => setData(ev.target.value)}
                />
              </label>
              {modo === "enviada" ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-500">
                    Emita a receita na Memed ou na Mevo e registre aqui o envio.
                    O paciente recebe um aviso no app.
                  </p>
                  <div>
                    <p className="mb-1.5 text-sm font-semibold text-slate-700">
                      Onde a receita foi emitida?
                    </p>
                    <Alternar<Plataforma>
                      rotulo="Plataforma da receita"
                      valor={plataforma}
                      mudar={setPlataforma}
                      opcoes={(["memed", "mevo"] as Plataforma[]).map(
                        (pl) => [pl, ROTULO_PLATAFORMA[pl]] as const,
                      )}
                    />
                  </div>
                  {meds.some((m) => exigeNotificacao(m.nome)) && (
                    <p className="flex gap-2 rounded-xl bg-amber-50 p-2.5 text-sm text-amber-800">
                      <AlertTriangle className="h-4 w-4 shrink-0" /> O pedido
                      inclui remédio de receita azul ou amarela: emita a
                      Notificação de Receita com numeração da Vigilância, em
                      plataforma integrada ao SNCR.
                    </p>
                  )}
                  <Textarea
                    placeholder="Observação (aparece para o paciente)"
                    value={observacao}
                    onChange={(ev) => setObservacao(ev.target.value)}
                  />
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm text-slate-600">
                    <Upload className="h-4 w-4" />
                    <span className="min-w-0 flex-1 truncate">
                      {pdf
                        ? pdf.name
                        : "Anexar o PDF assinado (opcional, até 5 MB)"}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(ev) => setPdf(ev.target.files?.[0] ?? null)}
                    />
                  </label>
                  <Button
                    className="h-12 w-full"
                    disabled={ocupado || !data || !plataforma}
                    onClick={async () =>
                      plataforma &&
                      (await executar(() =>
                        acoes.registrarReceitaEnviada(pedido.id, {
                          plataforma,
                          enviadaEm: dataParaISO(data),
                          observacao: observacao.trim(),
                          pdf,
                        }),
                      )) &&
                      fechar()
                    }
                  >
                    {ocupado ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileCheck2 className="h-4 w-4" />
                    )}{" "}
                    Registrar receita enviada
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Textarea
                    placeholder="Motivo e orientação ao paciente (ex.: precisa de consulta presencial e exames antes de renovar)"
                    value={motivo}
                    onChange={(ev) => setMotivo(ev.target.value)}
                  />
                  <Button
                    variant="secondary"
                    className="h-12 w-full"
                    disabled={ocupado || !motivo.trim() || !data}
                    onClick={async () =>
                      (await executar(() =>
                        acoes.naoRenovar(
                          pedido.id,
                          motivo.trim(),
                          dataParaISO(data),
                        ),
                      )) && fechar()
                    }
                  >
                    Registrar não renovada e avisar o paciente
                  </Button>
                </div>
              )}
            </Cartao>
          )}

          {pedido.status === "nao_renovado" && pedido.motivoNaoRenovado && (
            <Cartao>
              <p className="text-sm font-semibold text-slate-700">
                Não renovada
                {pedido.concluidoEm && ` em ${dataCurta(pedido.concluidoEm)}`}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {pedido.motivoNaoRenovado}
              </p>
            </Cartao>
          )}

          {receita && (
            <Cartao>
              <p className="font-semibold text-slate-900">
                Receita enviada em {dataCurta(receita.enviadaEm)}
                {receita.plataforma &&
                  ` pela ${ROTULO_PLATAFORMA[receita.plataforma]}`}
              </p>
              {receita.observacao && (
                <p className="mt-1 text-sm text-slate-600">
                  {receita.observacao}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <BotaoPdf receita={receita} />
                {!receita.pdf && (
                  <span className="text-sm text-slate-400">
                    Sem PDF anexado.
                  </span>
                )}
                {medico && (
                  <label className="inline-flex cursor-pointer items-center gap-2 h-9 rounded-md border border-white/15 px-3 text-sm font-medium text-slate-700 hover:bg-white/[0.04]">
                    <Upload className="h-4 w-4" />{" "}
                    {receita.pdf ? "Trocar PDF" : "Anexar PDF"}
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(ev) => {
                        const f = ev.target.files?.[0];
                        if (f)
                          void executar(() => acoes.anexarPdf(receita.id, f));
                      }}
                    />
                  </label>
                )}
              </div>
            </Cartao>
          )}

          {!medico && (
            <p className="text-xs text-slate-400">
              Perfil de atendimento: dados clínicos (CPF, nascimento, alergias,
              remédios e triagem) ficam só com o médico.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
};

/* ─── Linha de consulta ─── */
const LinhaConsulta = ({ c, abrir }: { c: Consulta; abrir: () => void }) => {
  const e = useEstado();
  const medico = e.equipe?.papel === "medico";
  const p = e.pacientes.find((x) => x.id === c.pacienteId);
  const ped = e.pedidos.find((x) => x.id === c.pedidoId);
  const { ocupado, executar } = useAcao();
  if (!p || !ped) return null;
  const aguardando = ped.status === "aguardando_pagamento";
  const atender = medico && !aguardando;
  return (
    <div className="border-b border-slate-100 p-4 transition-colors last:border-0 hover:bg-white/[0.02] lg:flex lg:items-center lg:gap-4 lg:px-5 lg:py-3.5">
      <button
        className="flex w-full min-w-0 items-start gap-3 text-left lg:w-auto lg:flex-1 lg:items-center lg:gap-4"
        onClick={abrir}
        aria-label={`Abrir ${p.nome}, ${dataHora(c.inicio)}`}
      >
        <span className="w-[4.75rem] shrink-0">
          <span className="block text-lg font-bold leading-6 tabular-nums text-slate-900">
            {hora(c.inicio)}
          </span>
          <span className="block whitespace-nowrap text-xs text-slate-400">
            {diaSemana(c.inicio)}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-6 text-slate-900">
            {p.nome}
          </span>
          <span className="line-clamp-2 text-sm text-slate-500 lg:line-clamp-1">
            {medico
              ? ped.tipo === "consulta"
                ? `Consulta nova: ${ped.triagem?.sintomas ?? ""}`
                : p.medicamentos
                    .filter((m) => ped.medicamentoIds.includes(m.id))
                    .map((m) => m.nome)
                    .join(" · ")
              : telefone(p.whatsapp)}
          </span>
          <span className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
            {medico && ped.triagem?.sintomaNovo && (
              <Selo cor="vermelho">Sintoma novo</Selo>
            )}
            {medico &&
              (ped.triagem?.humorPiorou ||
                ped.triagem?.pensamentosAutoagressao) && (
                <Selo cor="vermelho">Risco: humor</Selo>
              )}
            {ped.tipo === "consulta" && <Selo cor="azul">Consulta nova</Selo>}
            {medico &&
              (ped.triagem?.azulOuAmarela ??
                ped.triagem?.controladoOuAntibiotico) && (
                <Selo cor="amarelo">Azul/amarela</Selo>
              )}
            {aguardando ? (
              <Selo cor="amarelo">
                <Clock className="mr-1 h-3 w-3" />{" "}
                {ped.comprovante
                  ? "Comprovante enviado"
                  : reservaValida(ped)
                    ? `Pagar em ${prazoTexto(minutosParaPagar(ped))}`
                    : "Prazo vencido"}
              </Selo>
            ) : c.linkEnviadoEm ? (
              <Selo cor="verde">Link enviado</Selo>
            ) : (
              <Selo cor="vermelho">Link não enviado</Selo>
            )}
          </span>
        </span>
        <ChevronRight
          className="mt-1 h-4 w-4 shrink-0 text-slate-400 lg:hidden"
          aria-hidden="true"
        />
      </button>
      <div className="mt-4 grid grid-cols-2 gap-2 empty:hidden sm:flex sm:flex-wrap sm:justify-end lg:mt-0 lg:shrink-0 lg:flex-nowrap">
        {atender && (
          <Button
            size="sm"
            className="col-span-2 sm:order-last"
            onClick={abrir}
          >
            Atender
          </Button>
        )}
        {aguardando ? (
          <>
            {ped.comprovante && (
              <div className="col-span-2 grid sm:block">
                <VerComprovante pedido={ped} />
              </div>
            )}
            <div className="col-span-2">
              <MarcarPago pedido={ped} compacto />
            </div>
          </>
        ) : (
          !c.linkEnviadoEm && (
            <>
              <Button asChild size="sm" variant="outline">
                <a
                  href={linkWhatsappPaciente(
                    p.whatsapp,
                    textoLink(p.nome, c.inicio),
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="h-4 w-4" /> Enviar link
                </a>
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={ocupado}
                onClick={() => executar(() => acoes.registrarLinkEnviado(c.id))}
              >
                <Check className="h-4 w-4" /> Já enviei
              </Button>
            </>
          )
        )}
        {!atender && (
          <Button
            size="sm"
            variant="outline"
            className="hidden lg:inline-flex"
            onClick={abrir}
          >
            Abrir
          </Button>
        )}
      </div>
    </div>
  );
};

/* ─── Disponibilidade ─── */
const Disponibilidade = () => {
  const e = useEstado();
  const grade = gradeAgenda();
  const [diaSel, setDiaSel] = useState(0);
  const { executar } = useAcao();
  const fechados = new Set(e.bloqueios.map((b) => new Date(b).getTime()));
  const marcados = new Map(
    e.consultas
      .filter(
        (c) =>
          c.status === "agendada" ||
          (c.status === "reservada" &&
            reservaValida(
              e.pedidos.find((p) => p.id === c.pedidoId) ?? ({} as Pedido),
            )),
      )
      .map((c) => [new Date(c.inicio).getTime(), c]),
  );
  const atual = grade[diaSel];
  if (!atual) return null;
  const isos = atual.horarios.map((h) => h.toISOString());
  // Horário que já passou e não teve consulta só ocupa espaço.
  const visiveis = atual.horarios.filter(
    (h) => h.getTime() >= Date.now() || marcados.has(h.getTime()),
  );
  const todosFechados = atual.horarios.every(
    (h) => fechados.has(h.getTime()) || marcados.has(h.getTime()),
  );

  return (
    <Cartao>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 sm:flex-1">
          <p className="font-bold text-slate-900">Disponibilidade do médico</p>
          <p className="text-sm text-slate-500">
            Segunda a sexta, {AGENDA.horas[0]} às 20h (Brasília). Toque num
            horário para abrir ou fechar. O paciente só vê os abertos.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="w-full sm:w-auto"
          disabled={!visiveis.length}
          onClick={() =>
            executar(() =>
              acoes.definirDia(
                isos.filter((i) => !marcados.has(new Date(i).getTime())),
                !todosFechados,
              ),
            )
          }
        >
          {todosFechados ? "Abrir o dia" : "Fechar o dia"}
        </Button>
      </div>
      <div className="rola-lado -mx-5 mt-4 flex gap-2 px-5">
        {grade.map(({ dia }, i) => (
          <button
            key={dia.toISOString()}
            aria-pressed={i === diaSel}
            onClick={() => setDiaSel(i)}
            className={cn(
              "min-h-[44px] whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors",
              i === diaSel
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-white/10 text-slate-500 hover:text-slate-900",
            )}
          >
            {diaSemana(dia)}
          </button>
        ))}
      </div>
      {!visiveis.length && (
        <p className="mt-4 text-sm text-slate-500">
          Os horários deste dia já passaram.
        </p>
      )}
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-10">
        {visiveis.map((h) => {
          const t = h.getTime();
          const c = marcados.get(t);
          const fechado = fechados.has(t);
          const passado = t < Date.now();
          return (
            <button
              key={t}
              disabled={!!c || passado}
              onClick={() =>
                executar(() => acoes.alternarHorario(h.toISOString()))
              }
              title={
                c
                  ? c.status === "reservada"
                    ? "Reservado, aguardando pagamento"
                    : "Consulta marcada"
                  : fechado
                    ? "Fechado"
                    : "Aberto"
              }
              className={cn(
                "h-11 rounded-xl text-sm font-semibold tabular-nums transition",
                c
                  ? c.status === "reservada"
                    ? "bg-amber-400 text-amber-950"
                    : "bg-sky-600 text-white"
                  : passado
                    ? "bg-slate-50 text-slate-300"
                    : fechado
                      ? "bg-slate-100 text-slate-400 line-through"
                      : "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100",
              )}
            >
              {hora(h)}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-100 ring-1 ring-emerald-300" />{" "}
          Aberto
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-slate-200" /> Fechado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-amber-400" /> Reservado
          (aguardando pagamento)
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-sky-600" /> Confirmado
        </span>
      </div>
    </Cartao>
  );
};

/* ─── Mensagens ─── */
const Mensagens = () => {
  const e = useEstado();
  const conversas = useMemo(() => {
    const ids = Array.from(new Set(e.mensagens.map((m) => m.pacienteId)));
    return ids
      .map((id) => {
        const msgs = e.mensagens.filter((m) => m.pacienteId === id);
        return {
          paciente: e.pacientes.find((p) => p.id === id),
          msgs,
          novas: msgs.filter(
            (m) => (m.de === "paciente" || ehAlerta(m)) && !m.lidaPelaEquipe,
          ).length,
          alerta: msgs.some((m) => ehAlerta(m) && !m.lidaPelaEquipe),
        };
      })
      .filter((c) => c.paciente)
      .sort((a, b) =>
        (b.msgs[b.msgs.length - 1]?.em ?? "").localeCompare(
          a.msgs[a.msgs.length - 1]?.em ?? "",
        ),
      );
  }, [e]);
  const [sel, setSel] = useState<string | undefined>(
    // No celular a lista vem primeiro: abrir uma conversa a marca como lida.
    window.matchMedia("(min-width: 768px)").matches
      ? conversas[0]?.paciente!.id
      : undefined,
  );
  const fim = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");
  const atual = conversas.find((c) => c.paciente!.id === sel);

  useEffect(() => {
    if (sel && atual?.novas && !atual.alerta)
      void acoes.marcarConversaLida(sel).catch(avisarErro);
  }, [sel, atual?.novas, atual?.alerta]);

  // Abre sempre na mensagem mais recente.
  useEffect(() => {
    if (fim.current) fim.current.scrollTop = fim.current.scrollHeight;
  }, [sel, atual?.msgs.length]);

  return (
    <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white md:grid md:h-[calc(100dvh-13rem)] md:min-h-[420px] md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <ul className="overflow-y-auto border-slate-200 md:border-r">
        {conversas.length === 0 && (
          <li className="p-4 text-sm text-slate-400">Nenhuma conversa.</li>
        )}
        {conversas.map((c) => (
          <li
            key={c.paciente!.id}
            className="border-b border-slate-100 last:border-0"
          >
            <button
              onClick={() => setSel(c.paciente!.id)}
              className={cn(
                "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                sel === c.paciente!.id
                  ? "bg-emerald-50"
                  : "hover:bg-white/[0.03]",
              )}
            >
              <Iniciais nome={c.paciente!.nome} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {c.paciente!.nome}
                </span>
                <span className="block truncate text-sm text-slate-500">
                  {c.msgs[c.msgs.length - 1]?.texto}
                </span>
              </span>
              {c.novas > 0 && (
                <span
                  className="grid h-5 min-w-5 place-items-center rounded-full bg-emerald-500 px-1.5 text-xs font-bold text-white"
                  aria-label={`${c.novas} novas`}
                >
                  {c.novas}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div
        className={cn(
          "min-h-0 min-w-0 flex-col max-md:fixed max-md:inset-0 max-md:z-40 max-md:bg-slate-50",
          atual ? "flex" : "hidden md:flex",
        )}
      >
        {atual?.paciente && (
          <div className="flex items-center gap-2 border-b border-slate-200 px-2 py-2 md:px-4">
            <button
              onClick={() => setSel(undefined)}
              aria-label="Voltar para as conversas"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-500 md:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-slate-900">
                {atual.paciente.nome}
              </span>
              <span className="block text-xs text-slate-500">
                {telefone(atual.paciente.whatsapp)}
              </span>
            </span>
            <Button asChild size="sm" variant="outline">
              <a
                href={linkWhatsappPaciente(
                  atual.paciente.whatsapp,
                  `Olá, ${atual.paciente.nome.split(" ")[0]}! Aqui é da equipe do receitas.site.`,
                )}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            </Button>
          </div>
        )}
        {!atual && (
          <p className="m-auto p-6 text-sm text-slate-400">
            Escolha uma conversa.
          </p>
        )}
        <div
          ref={fim}
          className={cn(
            "flex-1 space-y-2 overflow-y-auto overscroll-contain p-4",
            !atual && "hidden",
          )}
        >
          {atual?.msgs.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex",
                m.de === "paciente" ? "justify-start" : "justify-end",
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[0.95rem] leading-relaxed md:max-w-[70%]",
                  m.de === "paciente"
                    ? "bg-slate-100"
                    : m.de === "equipe"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-900",
                )}
              >
                <p className="mb-0.5 text-xs opacity-70 first-letter:uppercase">
                  {m.de === "assistente" ? "assistente automático" : m.de} ·{" "}
                  {dataHora(m.em)}
                </p>
                {m.texto}
              </div>
            </div>
          ))}
        </div>
        <form
          className={cn(
            "flex gap-2 border-t border-slate-200 p-3 max-md:pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
            !atual && "hidden",
          )}
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!texto.trim() || !sel) return;
            void acoes
              .enviarMensagem(sel, "equipe", texto.trim())
              .catch(avisarErro);
            setTexto("");
          }}
        >
          <Input
            placeholder="Responder como equipe"
            value={texto}
            onChange={(ev) => setTexto(ev.target.value)}
          />
          <Button type="submit" size="icon" aria-label="Enviar">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
};

/* ─── Pacientes ─── */
const Pacientes = ({
  abrirConsulta,
}: {
  abrirConsulta: (id: string) => void;
}) => {
  const e = useEstado();
  const medico = e.equipe?.papel === "medico";
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const b = busca.toLowerCase();
  const lista = e.pacientes.filter(
    (p) =>
      p.nome.toLowerCase().includes(b) ||
      (medico && p.cpf.includes(busca)) ||
      p.whatsapp.includes(busca.replace(/\D/g, "") || "§") ||
      p.email.toLowerCase().includes(b || "§"),
  );
  const p = e.pacientes.find((x) => x.id === sel);
  const anos = p ? idade(p.nascimento) : null;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-6">
      <div className={cn(p && "max-lg:hidden")}>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-9"
            type="search"
            aria-label={
              medico
                ? "Buscar por nome, CPF, WhatsApp ou e-mail"
                : "Buscar por nome, WhatsApp ou e-mail"
            }
            placeholder={medico ? "Nome, CPF ou WhatsApp" : "Nome ou WhatsApp"}
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
          />
        </div>
        <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
          {lista.length === 0 && (
            <p className="p-4 text-sm text-slate-500">
              Ninguém encontrado com essa busca.
            </p>
          )}
          {lista.map((x) => (
            <button
              key={x.id}
              onClick={() => setSel(x.id)}
              className={cn(
                "flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0",
                sel === x.id ? "bg-emerald-50" : "hover:bg-white/[0.03]",
              )}
            >
              <Iniciais nome={x.nome} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">
                  {x.nome}
                </span>
                <span className="block text-xs text-slate-500">
                  {medico &&
                    idade(x.nascimento) !== null &&
                    `${idade(x.nascimento)} anos · `}
                  {telefone(x.whatsapp)}
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
      {p ? (
        <Cartao>
          <button
            onClick={() => setSel(null)}
            className="-mt-2 mb-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-slate-500 lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" /> Todos os{" "}
            {medico ? "pacientes" : "contatos"}
          </button>
          <h3 className="titulo text-xl text-slate-900">{p.nome}</h3>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {(
              [
                medico && anos !== null && ["Idade", `${anos} anos`],
                medico && ["CPF", p.cpf],
                ["WhatsApp", telefone(p.whatsapp)],
                ["Desde", dataCurta(p.criadoEm)],
                p.email && ["E-mail", p.email],
                medico && ["Alergias", p.alergias || "—"],
              ].filter(Boolean) as [string, string][]
            ).map(([t, v]) => (
              <div
                key={t}
                className={cn("min-w-0", t === "E-mail" && "col-span-2")}
              >
                <dt className="text-xs text-slate-400">{t}</dt>
                <dd className="break-words font-medium text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
          {medico && (
            <>
              <p className="mt-6 text-sm font-semibold text-slate-900">
                Uso contínuo
              </p>
              <ul className="list-disc pl-5 text-sm text-slate-600">
                {p.medicamentos.map((m) => (
                  <li
                    key={m.id}
                    className={cn(!m.ativo && "text-slate-400 line-through")}
                  >
                    {m.nome}: {m.posologia}
                    {!m.ativo && " (parou de usar)"}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-6 text-sm font-semibold text-slate-900">Histórico</p>
          <ul className="mt-1 divide-y divide-slate-100 text-sm">
            {e.pedidos
              .filter((x) => x.pacienteId === p.id)
              .map((x) => {
                const c = e.consultas.find((k) => k.id === x.consultaId);
                return (
                  <li
                    key={x.id}
                    className="flex flex-wrap items-center justify-between gap-x-3 pb-2 sm:pb-0"
                  >
                    <button
                      className="min-h-[44px] text-left text-slate-700 underline-offset-4 hover:underline"
                      onClick={() => abrirConsulta(x.consultaId)}
                    >
                      Teleconsulta {c ? dataHora(c.inicio) : ""}
                    </button>
                    <Selo cor={COR_PEDIDO[x.status]}>
                      {ROTULO_PEDIDO[x.status]}
                    </Selo>
                  </li>
                );
              })}
            {e.receitas
              .filter((x) => x.pacienteId === p.id)
              .map((x) => (
                <li
                  key={x.id}
                  className="flex min-h-[44px] items-center justify-between gap-3 text-slate-500"
                >
                  <span>Receita enviada {dataCurta(x.enviadaEm)}</span>
                  <span className="text-xs">
                    {x.pdf ? "com PDF" : "sem PDF"}
                  </span>
                </li>
              ))}
          </ul>
          {!medico && (
            <p className="mt-3 text-xs text-slate-400">
              Dados clínicos ficam só com o médico.
            </p>
          )}
        </Cartao>
      ) : (
        <Cartao className="grid min-h-[200px] place-items-center text-sm text-slate-400 max-lg:hidden">
          Escolha um paciente para ver o histórico.
        </Cartao>
      )}
    </div>
  );
};

/* ─── Entrada da equipe ─── */
const EntrarEquipe = () => {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const { ocupado, executar } = useAcao();
  return (
    <div className="painel-equipe grid min-h-dvh place-items-center px-5">
      <Cartao className="w-full max-w-sm">
        <Logo pequeno />
        <h1 className="mt-6 text-xl font-bold text-slate-900">
          Painel da equipe
        </h1>
        <p className="text-sm text-slate-500">
          Entre com o e-mail e a senha cadastrados pelo administrador.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            void executar(() => acoes.entrarEquipe(email, senha));
          }}
        >
          <Input
            type="email"
            aria-label="E-mail"
            autoComplete="username"
            placeholder="E-mail"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
          />
          <Input
            type="password"
            aria-label="Senha"
            autoComplete="current-password"
            placeholder="Senha"
            value={senha}
            onChange={(ev) => setSenha(ev.target.value)}
          />
          <Button
            type="submit"
            className="w-full"
            disabled={ocupado || !email || !senha}
          >
            {ocupado && <Loader2 className="h-4 w-4 animate-spin" />} Entrar
          </Button>
        </form>
        <Link
          to={r()}
          className="mt-4 block text-center text-xs text-slate-400 underline"
        >
          Ir para o app do paciente
        </Link>
      </Cartao>
    </div>
  );
};

/* ─── Painel ─── */
const contar = (e: Estado) => {
  const ativas = (c: Consulta) => {
    const p = e.pedidos.find((x) => x.id === c.pedidoId);
    return (
      c.status === "agendada" ||
      (c.status === "reservada" && !!p && p.status === "aguardando_pagamento")
    );
  };
  const abertas = e.consultas
    .filter(ativas)
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const aguardando = abertas.filter((c) => c.status === "reservada");
  const confirmadas = abertas.filter((c) => c.status === "agendada");
  return { abertas, aguardando, confirmadas };
};

const EquipeApp = () => {
  useSeo({
    title: "Painel da equipe | receitas.site",
    description: "Painel interno da equipe médica do receitas.site.",
    canonical: "https://receitas.site/",
    noindex: true,
  });
  const e = useEstado();
  const comunidade = usePublicacoes(Boolean(e.equipe));
  const [aba, setAba] = useState<Aba>("hoje");
  const [aberta, setAberta] = useState<string | null>(null);

  // Mesma identidade do site oficial e do app do paciente.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("tema-site");
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    const corAntes = meta?.content;
    if (meta) meta.content = "#0F1115";
    return () => {
      html.classList.remove("tema-site");
      if (meta && corAntes) meta.content = corAntes;
    };
  }, []);

  // Cada aba abre no topo.
  const conteudo = useRef<HTMLElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    conteudo.current?.scrollTo(0, 0);
  }, [aba]);

  // Demonstração: abre como médico; dá para trocar para atendente no topo.
  useEffect(() => {
    if (e.modo === "demo" && !e.equipe) acoes.verComo("medico");
  }, [e.modo, e.equipe]);

  // Libera reservas que passaram de 2 horas sem pagamento.
  useEffect(() => {
    if (!e.equipe) return;
    void acoes.expirarReservas().catch(() => undefined);
    const t = setInterval(
      () => void acoes.expirarReservas().catch(() => undefined),
      60_000,
    );
    return () => clearInterval(t);
  }, [e.equipe]);

  if (e.carregando) {
    return (
      <div className="painel-equipe grid min-h-dvh place-items-center">
        <Loader2
          className="h-8 w-8 animate-spin text-emerald-600"
          aria-label="Carregando"
        />
      </div>
    );
  }
  if (e.modo === "banco" && !e.equipe) return <EntrarEquipe />;
  if (!e.equipe) return null;

  const medico = e.equipe.papel === "medico";
  const consultaAberta = e.consultas.find((c) => c.id === aberta);
  const { abertas, aguardando, confirmadas } = contar(e);
  const hoje = confirmadas.filter((c) => mesmoDia(c.inicio, new Date()));
  const semLink = confirmadas.filter((c) => !c.linkEnviadoEm);
  const novasMsgs = e.mensagens.filter(
    (m) => (m.de === "paciente" || ehAlerta(m)) && !m.lidaPelaEquipe,
  ).length;
  const alertas = e.mensagens.filter((m) => ehAlerta(m) && !m.lidaPelaEquipe);
  const mes = partesFortaleza(new Date()).mes;
  const recebidoMes = e.pagamentos
    .filter((pg) => pg.status === "pago" && partesFortaleza(pg.em).mes === mes)
    .reduce((s, pg) => s + pg.valor, 0);
  const entregas = e.receitas.slice(0, 5);
  const porDia = abertas.reduce<Record<string, Consulta[]>>((acc, c) => {
    (acc[dataCurta(c.inicio)] ??= []).push(c);
    return acc;
  }, {});

  const menu: [Aba, string, typeof CalendarClock, number][] = [
    ["hoje", "Hoje", LayoutDashboard, aguardando.length],
    ["agenda", "Agenda", CalendarClock, abertas.length],
    ["pacientes", medico ? "Pacientes" : "Contatos", Users, 0],
    ["mensagens", "Mensagens", MessageCircle, novasMsgs],
    [
      "comunidade",
      "Comunidade",
      Newspaper,
      comunidade.lista.filter(
        (p) => p.status === (medico ? "aguardando" : "devolvida"),
      ).length,
    ],
  ];

  const lista = (cs: Consulta[], vazio: string) => (
    <Painel>
      {cs.length ? (
        cs.map((c) => (
          <LinhaConsulta key={c.id} c={c} abrir={() => setAberta(c.id)} />
        ))
      ) : (
        <p className="p-5 text-sm text-slate-500">{vazio}</p>
      )}
    </Painel>
  );

  const contagem = (n: number, className?: string) =>
    n > 0 && (
      <span
        className={cn(
          "grid h-5 min-w-5 place-items-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-bold tabular-nums text-white",
          className,
        )}
      >
        {n}
      </span>
    );

  const conta = (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Conta"
        className="flex min-h-[44px] w-full items-center gap-3 rounded-xl text-left text-slate-500 outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-ring max-lg:w-11 max-lg:justify-center lg:px-3"
      >
        <CircleUserRound className="h-5 w-5 shrink-0" />
        <span className="hidden min-w-0 flex-1 lg:block">
          <span className="block truncate text-sm font-medium text-slate-900">
            {e.equipe.nome}
          </span>
          <span className="block text-xs text-slate-400">
            {medico ? MEDICO.crm : "Atendimento"}
          </span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          {e.equipe.nome}
          <span className="block text-xs font-normal text-slate-400">
            {medico ? MEDICO.crm : "Atendimento"}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-[44px]">
          <Link to={r()}>Ver app do paciente</Link>
        </DropdownMenuItem>
        {e.modo === "banco" && (
          <DropdownMenuItem
            className="min-h-[44px]"
            onSelect={() => void acoes.sairEquipe()}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sair
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const irPara = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  const numeros: [string, string | number, string, (() => void)?][] = [
    [
      "Aguardando pagamento",
      aguardando.length,
      aguardando.length ? "text-amber-600" : "text-slate-900",
      () => irPara("aguardando"),
    ],
    [
      "Consultas hoje",
      hoje.length,
      hoje.length ? "text-sky-600" : "text-slate-900",
      () => setAba("agenda"),
    ],
    [
      "Link não enviado",
      semLink.length,
      semLink.length ? "text-red-600" : "text-slate-900",
      () => irPara("confirmadas"),
    ],
    ["Recebido no mês", reais(recebidoMes), "text-slate-900"],
  ];

  return (
    <div className="painel-equipe relative min-h-dvh font-sans text-slate-900 antialiased md:flex md:h-dvh md:flex-col">
      <div
        className="luz-ambiente pointer-events-none absolute inset-x-0 top-0 h-[320px]"
        aria-hidden="true"
      />
      {e.modo === "demo" && (
        <div className="relative flex flex-col items-center justify-center bg-amber-100 md:flex-row">
          <div className="faixa-demo">
            <AvisoDemo />
          </div>
          <div
            role="group"
            aria-label="Ver como"
            className="flex items-center gap-1 pb-1.5 text-xs md:py-1"
          >
            {(["medico", "atendente"] as const).map((pp) => (
              <button
                key={pp}
                aria-pressed={e.equipe?.papel === pp}
                onClick={() => acoes.verComo(pp)}
                className={cn(
                  "rounded-full px-3 py-1.5 font-semibold text-amber-800",
                  e.equipe?.papel === pp && "bg-white/10",
                )}
              >
                {pp === "medico" ? "Médico" : "Atendente"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Celular: barra de cima */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.07] bg-slate-50/85 py-1.5 pl-4 pr-2 backdrop-blur-xl md:hidden">
        <Logo pequeno />
        <div>{conta}</div>
      </header>

      <div className="relative md:flex md:min-h-0 md:flex-1">
        {/* Tablet: trilho de ícones. Computador: menu completo. */}
        <aside className="hidden w-[92px] shrink-0 flex-col border-r border-white/[0.07] bg-black/20 p-2.5 md:flex lg:w-64 lg:p-4">
          <div className="mb-6 flex h-11 items-center justify-center lg:justify-start lg:px-3">
            <span className="lg:hidden [&>span>span:last-child]:hidden">
              <Logo pequeno />
            </span>
            <span className="hidden lg:block">
              <Logo pequeno />
            </span>
          </div>
          <nav aria-label="Painel" className="space-y-1 overflow-y-auto">
            {menu.map(([id, rotulo, Icone, n]) => (
              <button
                key={id}
                onClick={() => setAba(id)}
                aria-current={aba === id ? "page" : undefined}
                className={cn(
                  "relative flex w-full flex-col items-center gap-1 rounded-xl px-0 py-2.5 text-[11px] max-lg:tracking-tight font-medium transition-colors lg:min-h-[44px] lg:flex-row lg:gap-3 lg:px-3 lg:text-sm",
                  aba === id
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-900",
                )}
              >
                <Icone className="h-5 w-5 shrink-0" />
                <span className="lg:flex-1 lg:text-left">{rotulo}</span>
                {contagem(n, "max-lg:absolute max-lg:right-1.5 max-lg:top-1")}
              </button>
            ))}
          </nav>
          <div className="mt-auto flex justify-center border-t border-white/[0.07] pt-3">
            {conta}
          </div>
        </aside>

        <main
          ref={conteudo}
          className="min-w-0 flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 md:overflow-y-auto md:p-6 lg:p-8"
        >
          <div className="mx-auto max-w-6xl">
            {alertas.length > 0 && (
              <div className="mb-6 space-y-2">
                {alertas.map((m) => {
                  const pac = e.pacientes.find((x) => x.id === m.pacienteId);
                  return (
                    <div
                      key={m.id}
                      role="alert"
                      className="flex flex-col gap-3 rounded-[22px] border border-red-300 bg-red-50 p-4 text-red-900 lg:flex-row lg:items-center"
                    >
                      <Siren className="hidden h-5 w-5 shrink-0 lg:block" />
                      <span className="flex-1 text-sm leading-relaxed">
                        <strong>Alerta de risco · {dataHora(m.em)}.</strong>{" "}
                        {m.texto.replace(PREFIXO_ALERTA, "").trim()}
                      </span>
                      {pac && (
                        <Button
                          asChild
                          size="sm"
                          variant="destructive"
                          className="bg-red-600 text-white hover:bg-red-700"
                        >
                          <a
                            href={linkWhatsappPaciente(
                              pac.whatsapp,
                              `Olá, ${pac.nome.split(" ")[0]}! Aqui é da equipe do receitas.site. Vimos a sua resposta no app e queremos falar com você agora. Como você está?`,
                            )}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <MessageCircle className="h-4 w-4" /> Falar agora
                          </a>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void acoes
                            .marcarConversaLida(m.pacienteId)
                            .catch(avisarErro)
                        }
                      >
                        Já falei com o paciente
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {aba === "hoje" && (
              <>
                <Cabecalho
                  sobre={new Date().toLocaleDateString("pt-BR", {
                    timeZone: "America/Fortaleza",
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                >
                  Bom trabalho,{" "}
                  {e.equipe.nome.replace(/^Dr\.?\s+/, "").split(" ")[0]}
                </Cabecalho>
                <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
                  {numeros.map(([t, v, cor, ir]) => {
                    const miolo = (
                      <>
                        <span className="block text-sm leading-5 text-slate-500">
                          {t}
                        </span>
                        <span
                          className={cn(
                            "mt-2 block whitespace-nowrap font-bold tabular-nums tracking-tight",
                            typeof v === "string"
                              ? "text-xl leading-9 sm:text-2xl sm:leading-9 xl:text-3xl"
                              : "text-3xl",
                            cor,
                          )}
                        >
                          {v}
                        </span>
                      </>
                    );
                    const base =
                      "flex flex-col justify-between rounded-[22px] border border-slate-200 bg-white p-4 text-left lg:p-5";
                    return ir ? (
                      <button
                        key={t}
                        onClick={ir}
                        className={cn(
                          base,
                          "transition-colors hover:border-slate-300",
                        )}
                      >
                        {miolo}
                      </button>
                    ) : (
                      <div key={t} className={base}>
                        {miolo}
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-8">
                  <Secao
                    id="aguardando"
                    titulo="Aguardando pagamento"
                    total={aguardando.length}
                    dica={
                      aguardando.some((c) =>
                        e.pedidos.some(
                          (x) => x.id === c.pedidoId && x.comprovante,
                        ),
                      ) &&
                      "Plantão: abra “Ver comprovante”, confira o valor na conta e marque “Pago”. O pedido com comprovante não vence; o médico de plantão chama o paciente pelo WhatsApp do cadastro."
                    }
                  >
                    {lista(aguardando, "Nenhum pedido aguardando pagamento.")}
                  </Secao>
                  <Secao
                    id="confirmadas"
                    titulo="Próximas consultas confirmadas"
                    total={confirmadas.length}
                  >
                    {lista(
                      confirmadas.slice(0, 8),
                      "Nenhuma consulta confirmada.",
                    )}
                  </Secao>
                  <Secao titulo="Receitas enviadas recentemente">
                    <Painel>
                      {entregas.length ? (
                        entregas.map((rx) => {
                          const p = e.pacientes.find(
                            (x) => x.id === rx.pacienteId,
                          );
                          return (
                            <div
                              key={rx.id}
                              className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0 lg:px-5"
                            >
                              <FileCheck2 className="h-5 w-5 shrink-0 text-emerald-600" />
                              <span className="min-w-0 flex-1 text-sm">
                                <span className="block font-semibold text-slate-900">
                                  {p?.nome}
                                </span>
                                <span className="block text-slate-500">
                                  Enviada em {dataCurta(rx.enviadaEm)}
                                </span>
                              </span>
                              {rx.pdf ? (
                                <BotaoPdf receita={rx} />
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Sem PDF
                                </span>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="p-5 text-sm text-slate-500">
                          Nenhuma receita enviada ainda.
                        </p>
                      )}
                    </Painel>
                  </Secao>
                </div>
              </>
            )}

            {aba === "agenda" && (
              <>
                <Cabecalho>Agenda</Cabecalho>
                <div className="space-y-8">
                  <Disponibilidade />
                  {Object.keys(porDia).length === 0 && (
                    <p className="text-sm text-slate-500">
                      Nenhuma consulta reservada ou marcada.
                    </p>
                  )}
                  {Object.entries(porDia).map(([dia, cs]) => (
                    <Secao
                      key={dia}
                      total={cs.length}
                      titulo={new Date(cs[0].inicio).toLocaleDateString(
                        "pt-BR",
                        {
                          timeZone: "America/Fortaleza",
                          weekday: "long",
                          day: "2-digit",
                          month: "2-digit",
                        },
                      )}
                    >
                      {lista(cs, "")}
                    </Secao>
                  ))}
                </div>
              </>
            )}

            {aba === "pacientes" && (
              <>
                <Cabecalho>{medico ? "Pacientes" : "Contatos"}</Cabecalho>
                <Pacientes abrirConsulta={(id) => setAberta(id)} />
              </>
            )}
            {aba === "mensagens" && (
              <>
                <Cabecalho>Mensagens</Cabecalho>
                <Mensagens />
              </>
            )}
            {aba === "comunidade" && (
              <PainelComunidade
                medico={medico}
                lista={comunidade.lista}
                erro={comunidade.erro}
              />
            )}
          </div>
        </main>
      </div>

      {/* Celular: menu embaixo, ao alcance do polegar */}
      <nav
        aria-label="Painel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {menu.map(([id, rotulo, Icone, n]) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              aria-current={aba === id ? "page" : undefined}
              className={cn(
                "relative flex h-[62px] min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors max-[359px]:text-[10px] max-[359px]:tracking-tighter",
                aba === id ? "text-emerald-600" : "text-slate-400",
              )}
            >
              {aba === id && (
                <motion.span
                  layoutId="aba-equipe"
                  className="fio-aba"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  aria-hidden="true"
                />
              )}
              <Icone className="h-5 w-5" />
              {rotulo}
              {contagem(
                n,
                "absolute left-1/2 top-1.5 ml-1.5 h-[18px] min-w-[18px] px-1 text-[10px]",
              )}
            </button>
          ))}
        </div>
      </nav>
      {consultaAberta && (
        <Atendimento
          key={consultaAberta.id}
          consulta={consultaAberta}
          fechar={() => setAberta(null)}
        />
      )}
    </div>
  );
};

export default EquipeApp;
