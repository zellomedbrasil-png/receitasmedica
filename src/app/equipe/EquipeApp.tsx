import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarClock,
  Check,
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
import { ROTULO_NOTIFICACAO, ehAntidepressivo, exigeNotificacao } from "../regras";
import { r } from "../base";
import { AvisoDemo, Cartao, Logo, Selo } from "../ui";
import { avisarErro, prazoTexto } from "../util";
import { usePublicacoes } from "../comunidade/publicacoes";
import PainelComunidade from "./PainelComunidade";
import { BotaoPdf } from "../paciente/Receitas";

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
        className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm"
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
      {abrindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />} Ver comprovante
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
        Marcou que usa remédio de receita azul ou amarela (exige Notificação
        de Receita).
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
                <li key={m.id} className={cn(b && "font-medium text-amber-800")}>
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
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      onClick={fechar}
    >
      <aside
        className="h-full w-full max-w-2xl overflow-y-auto bg-slate-50 p-6 shadow-2xl"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {ROTULO_TIPO[pedido.tipo]} · {dataHora(consulta.inicio)} · avulsa
            </p>
            <h2 className="text-2xl font-bold text-slate-900">{p.nome}</h2>
            <p className="text-sm text-slate-500">
              {medico && anos !== null && `${anos} anos · CPF ${p.cpf} · `}
              {telefone(p.whatsapp)}
              {p.email && ` · ${p.email}`}
            </p>
            {medico && (
              <p className="mt-1 text-sm">
                <span className="text-slate-500">Alergias:</span>{" "}
                <strong className="text-slate-800">{p.alergias}</strong>
              </p>
            )}
          </div>
          <button
            onClick={fechar}
            aria-label="Fechar"
            className="rounded-lg p-1.5 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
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
            <div className="mt-3 flex flex-wrap gap-2">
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
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => setModo("enviada")}
                  className={cn(
                    "rounded-xl px-4 py-2 text-sm font-semibold",
                    modo === "enviada"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600",
                  )}
                >
                  Receita enviada
                </button>
                <button
                  onClick={() => setModo("nao")}
                  className={cn(
                    "rounded-xl px-4 py-2 text-sm font-semibold",
                    modo === "nao"
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-600",
                  )}
                >
                  Não renovada
                </button>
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
                    <div className="flex gap-2">
                      {(["memed", "mevo"] as Plataforma[]).map((pl) => (
                        <button
                          key={pl}
                          type="button"
                          aria-pressed={plataforma === pl}
                          onClick={() => setPlataforma(pl)}
                          className={cn(
                            "rounded-xl border-2 px-5 py-2 text-sm font-semibold",
                            plataforma === pl
                              ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-white text-slate-600",
                          )}
                        >
                          {ROTULO_PLATAFORMA[pl]}
                        </button>
                      ))}
                    </div>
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
                    <span className="flex-1">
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
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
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
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0 hover:bg-slate-50">
      <div className="w-16 text-center">
        <p className="text-lg font-bold text-slate-900">{hora(c.inicio)}</p>
        <p className="text-[11px] uppercase text-slate-400">
          {diaSemana(c.inicio).split(",")[0]}
        </p>
      </div>
      <button className="min-w-[10rem] flex-1 text-left" onClick={abrir}>
        <p className="font-semibold text-slate-900">{p.nome}</p>
        <p className="text-xs text-slate-500">
          {medico
            ? ped.tipo === "consulta"
              ? `Consulta nova: ${ped.triagem?.sintomas ?? ""}`
              : p.medicamentos
                  .filter((m) => ped.medicamentoIds.includes(m.id))
                  .map((m) => m.nome)
                  .join(" · ")
            : telefone(p.whatsapp)}
        </p>
      </button>
      {medico && ped.triagem?.sintomaNovo && (
        <Selo cor="vermelho">Sintoma novo</Selo>
      )}
      {ped.tipo === "consulta" && <Selo cor="azul">Consulta nova</Selo>}
      {medico &&
        (ped.triagem?.humorPiorou || ped.triagem?.pensamentosAutoagressao) && (
          <Selo cor="vermelho">Risco: humor</Selo>
        )}
      {medico &&
        (ped.triagem?.azulOuAmarela ??
          ped.triagem?.controladoOuAntibiotico) && (
          <Selo cor="amarelo">Azul/amarela</Selo>
        )}
      {aguardando ? (
        <>
          <Selo cor="amarelo">
            <Clock className="mr-1 h-3 w-3" />{" "}
            {ped.comprovante
              ? "Plantão: comprovante enviado"
              : reservaValida(ped)
                ? `Pagar em ${prazoTexto(minutosParaPagar(ped))}`
                : "Prazo vencido"}
          </Selo>
          <VerComprovante pedido={ped} />
          <MarcarPago pedido={ped} compacto />
        </>
      ) : c.linkEnviadoEm ? (
        <Selo cor="verde">Link enviado</Selo>
      ) : (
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
            variant="ghost"
            disabled={ocupado}
            onClick={() => executar(() => acoes.registrarLinkEnviado(c.id))}
          >
            Marcar enviado
          </Button>
        </>
      )}
      <Button
        size="sm"
        variant={medico && !aguardando ? "default" : "outline"}
        onClick={abrir}
      >
        {medico && !aguardando ? "Atender" : "Abrir"}
      </Button>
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
  const todosFechados = atual.horarios.every(
    (h) => fechados.has(h.getTime()) || marcados.has(h.getTime()),
  );

  return (
    <Cartao>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-bold text-slate-900">Disponibilidade do médico</p>
          <p className="text-sm text-slate-500">
            Segunda a sexta, {AGENDA.horas[0]} às 20h (Brasília). Toque num
            horário para abrir ou fechar. O paciente só vê os abertos.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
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
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {grade.map(({ dia }, i) => (
          <button
            key={dia.toISOString()}
            onClick={() => setDiaSel(i)}
            className={cn(
              "whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-semibold",
              i === diaSel
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600",
            )}
          >
            {diaSemana(dia)}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
        {atual.horarios.map((h) => {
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
                "h-10 rounded-lg text-sm font-semibold transition",
                c
                  ? c.status === "reservada"
                    ? "bg-amber-400 text-amber-950"
                    : "bg-sky-600 text-white"
                  : passado
                    ? "bg-slate-50 text-slate-300"
                    : fechado
                      ? "bg-slate-100 text-slate-400 line-through"
                      : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100",
              )}
            >
              {hora(h)}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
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
    conversas[0]?.paciente!.id,
  );
  const [texto, setTexto] = useState("");
  const atual = conversas.find((c) => c.paciente!.id === sel);

  useEffect(() => {
    if (sel && atual?.novas && !atual.alerta)
      void acoes.marcarConversaLida(sel).catch(avisarErro);
  }, [sel, atual?.novas, atual?.alerta]);

  return (
    <div className="grid h-[75vh] grid-cols-[minmax(0,240px)_1fr] overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <ul className="overflow-y-auto border-r border-slate-200">
        {conversas.length === 0 && (
          <li className="p-4 text-sm text-slate-400">Nenhuma conversa.</li>
        )}
        {conversas.map((c) => (
          <li key={c.paciente!.id}>
            <button
              onClick={() => setSel(c.paciente!.id)}
              className={cn(
                "flex w-full items-start gap-2 px-4 py-3 text-left",
                sel === c.paciente!.id ? "bg-emerald-50" : "hover:bg-slate-50",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">
                  {c.paciente!.nome}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {c.msgs[c.msgs.length - 1]?.texto}
                </span>
              </span>
              {c.novas > 0 && (
                <span className="rounded-full bg-emerald-500 px-2 text-xs font-bold text-white">
                  {c.novas}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex min-h-0 flex-col">
        {atual?.paciente && (
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 text-sm">
            <span className="font-semibold text-slate-800">
              {atual.paciente.nome}
            </span>
            <a
              className="flex items-center gap-1 text-emerald-700 underline"
              href={linkWhatsappPaciente(
                atual.paciente.whatsapp,
                `Olá, ${atual.paciente.nome.split(" ")[0]}! Aqui é da equipe do receitas.site.`,
              )}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle className="h-4 w-4" />{" "}
              {telefone(atual.paciente.whatsapp)}
            </a>
          </div>
        )}
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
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
                  "max-w-[75%] rounded-2xl px-3 py-2 text-sm",
                  m.de === "paciente"
                    ? "bg-slate-100"
                    : m.de === "equipe"
                      ? "bg-sky-600 text-white"
                      : "bg-emerald-50 text-emerald-900",
                )}
              >
                <p className="mb-0.5 text-[10px] uppercase opacity-60">
                  {m.de === "assistente" ? "assistente automático" : m.de} ·{" "}
                  {dataHora(m.em)}
                </p>
                {m.texto}
              </div>
            </div>
          ))}
        </div>
        <form
          className="flex gap-2 border-t border-slate-200 p-3"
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
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-9"
            placeholder={
              medico
                ? "Buscar por nome, CPF, WhatsApp ou e-mail"
                : "Buscar por nome, WhatsApp ou e-mail"
            }
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
          />
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {lista.map((x) => (
            <button
              key={x.id}
              onClick={() => setSel(x.id)}
              className={cn(
                "flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0",
                sel === x.id ? "bg-emerald-50" : "hover:bg-slate-50",
              )}
            >
              <span className="flex-1">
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
            </button>
          ))}
        </div>
      </div>
      {p ? (
        <Cartao>
          <h3 className="text-xl font-bold text-slate-900">{p.nome}</h3>
          <p className="text-sm text-slate-500">
            {medico &&
              anos !== null &&
              `${anos} anos · CPF ${p.cpf} · alergias: ${p.alergias} · `}
            {telefone(p.whatsapp)}
            {p.email && ` · ${p.email}`} · desde {dataCurta(p.criadoEm)}
          </p>
          {medico && (
            <>
              <p className="mt-4 text-sm font-semibold text-slate-700">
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
          <p className="mt-4 text-sm font-semibold text-slate-700">Histórico</p>
          <ul className="mt-1 divide-y divide-slate-100 text-sm">
            {e.pedidos
              .filter((x) => x.pacienteId === p.id)
              .map((x) => {
                const c = e.consultas.find((k) => k.id === x.consultaId);
                return (
                  <li
                    key={x.id}
                    className="flex items-center justify-between py-2"
                  >
                    <button
                      className="text-left text-slate-700 hover:underline"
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
                  className="flex items-center justify-between py-2 text-slate-500"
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
        <Cartao className="grid place-items-center text-sm text-slate-400">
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
    <div className="grid min-h-screen place-items-center bg-slate-100 px-6">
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
            autoComplete="username"
            placeholder="E-mail"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
          />
          <Input
            type="password"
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
      <div className="grid min-h-screen place-items-center bg-slate-100">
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
    ["comunidade", "Comunidade", Newspaper, comunidade.lista.filter((p) => p.status === (medico ? "aguardando" : "devolvida")).length],
  ];

  const lista = (cs: Consulta[], vazio: string) => (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {cs.length ? (
        cs.map((c) => (
          <LinhaConsulta key={c.id} c={c} abrir={() => setAberta(c.id)} />
        ))
      ) : (
        <p className="p-4 text-sm text-slate-500">{vazio}</p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <AvisoDemo escuro />
      {e.modo === "demo" && (
        <div className="flex items-center justify-center gap-2 bg-slate-900 px-3 py-1.5 text-xs text-slate-300">
          Ver como:
          {(["medico", "atendente"] as const).map((pp) => (
            <button
              key={pp}
              onClick={() => acoes.verComo(pp)}
              className={cn(
                "rounded-full px-3 py-0.5 font-semibold",
                e.equipe?.papel === pp
                  ? "bg-white text-slate-900"
                  : "bg-white/10",
              )}
            >
              {pp === "medico" ? "Médico" : "Atendente"}
            </button>
          ))}
        </div>
      )}
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-slate-950 p-4 text-slate-300 md:flex">
          <div className="mb-8 rounded-xl bg-white p-2">
            <Logo pequeno />
          </div>
          {menu.map(([id, rotulo, Icone, n]) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              className={cn(
                "mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                aba === id ? "bg-white/10 text-white" : "hover:bg-white/5",
              )}
            >
              <Icone className="h-4 w-4" />{" "}
              <span className="flex-1 text-left">{rotulo}</span>
              {n > 0 && (
                <span className="rounded-full bg-emerald-500 px-2 text-xs font-bold text-white">
                  {n}
                </span>
              )}
            </button>
          ))}
          <div className="mt-auto text-xs leading-relaxed text-slate-500">
            {e.equipe.nome}
            <br />
            {medico ? MEDICO.crm : "Atendimento"}
            {e.modo === "banco" && (
              <button
                className="mt-3 flex items-center gap-1 text-slate-400 underline"
                onClick={() => void acoes.sairEquipe()}
              >
                <LogOut className="h-3 w-3" /> Sair
              </button>
            )}
            <Link to={r()} className="mt-3 block text-slate-400 underline">
              Ver app do paciente
            </Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-6 lg:p-8">
          <div className="mb-4 flex gap-2 overflow-x-auto md:hidden">
            {menu.map(([id, rotulo]) => (
              <Button
                key={id}
                size="sm"
                variant={aba === id ? "default" : "outline"}
                onClick={() => setAba(id)}
              >
                {rotulo}
              </Button>
            ))}
          </div>

          {alertas.length > 0 && (
            <div className="mb-6 space-y-2">
              {alertas.map((m) => {
                const pac = e.pacientes.find((x) => x.id === m.pacienteId);
                return (
                  <div
                    key={m.id}
                    role="alert"
                    className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-900"
                  >
                    <Siren className="h-5 w-5 shrink-0" />
                    <span className="min-w-[12rem] flex-1 text-sm">
                      <strong>Alerta de risco · {dataHora(m.em)}.</strong>{" "}
                      {m.texto.replace(PREFIXO_ALERTA, "").trim()}
                    </span>
                    {pac && (
                      <Button
                        asChild
                        size="sm"
                        className="bg-red-600 hover:bg-red-700"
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
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Bom trabalho,{" "}
                  {e.equipe.nome.replace(/^Dr\.?\s+/, "").split(" ")[0]}
                </h1>
                <p className="text-slate-500 first-letter:uppercase">
                  {new Date().toLocaleDateString("pt-BR", {
                    timeZone: "America/Fortaleza",
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {(
                  [
                    [
                      "Aguardando pagamento",
                      aguardando.length,
                      "text-amber-600",
                    ],
                    ["Consultas hoje", hoje.length, "text-sky-600"],
                    ["Link não enviado", semLink.length, "text-rose-600"],
                    ["Recebido no mês", reais(recebidoMes), "text-slate-900"],
                  ] as const
                ).map(([t, v, cor]) => (
                  <Cartao key={t}>
                    <p className="text-xs font-medium text-slate-500">{t}</p>
                    <p className={cn("mt-1 text-3xl font-bold", cor)}>{v}</p>
                  </Cartao>
                ))}
              </div>
              <section>
                <h2 className="mb-2 font-semibold text-slate-700">
                  Aguardando pagamento
                </h2>
                <p className="mb-2 text-sm text-slate-500">
                  Plantão: abra “Ver comprovante”, confira o valor na conta e
                  marque “Pago”. O pedido com comprovante não vence; o médico
                  de plantão chama o paciente pelo WhatsApp do cadastro.
                </p>
                {lista(aguardando, "Nenhum pedido aguardando pagamento.")}
              </section>
              <section>
                <h2 className="mb-2 font-semibold text-slate-700">
                  Próximas consultas confirmadas
                </h2>
                {lista(confirmadas.slice(0, 8), "Nenhuma consulta confirmada.")}
              </section>
              <section>
                <h2 className="mb-2 font-semibold text-slate-700">
                  Receitas enviadas recentemente
                </h2>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {entregas.length ? (
                    entregas.map((rx) => {
                      const p = e.pacientes.find((x) => x.id === rx.pacienteId);
                      return (
                        <div
                          key={rx.id}
                          className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0"
                        >
                          <FileCheck2 className="h-4 w-4 text-emerald-600" />
                          <span className="flex-1 text-sm">
                            <span className="font-semibold text-slate-900">
                              {p?.nome}
                            </span>{" "}
                            · enviada {dataCurta(rx.enviadaEm)}
                          </span>
                          {rx.pdf ? (
                            <BotaoPdf receita={rx} />
                          ) : (
                            <span className="text-xs text-slate-400">
                              sem PDF
                            </span>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="p-4 text-sm text-slate-500">
                      Nenhuma receita enviada ainda.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {aba === "agenda" && (
            <div className="space-y-6">
              <Disponibilidade />
              {Object.keys(porDia).length === 0 && (
                <p className="text-sm text-slate-500">
                  Nenhuma consulta reservada ou marcada.
                </p>
              )}
              {Object.entries(porDia).map(([dia, cs]) => (
                <section key={dia}>
                  <h2 className="mb-2 font-semibold first-letter:uppercase text-slate-700">
                    {new Date(cs[0].inicio).toLocaleDateString("pt-BR", {
                      timeZone: "America/Fortaleza",
                      weekday: "long",
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </h2>
                  {lista(cs, "")}
                </section>
              ))}
            </div>
          )}

          {aba === "pacientes" && (
            <Pacientes abrirConsulta={(id) => setAberta(id)} />
          )}
          {aba === "mensagens" && <Mensagens />}
          {aba === "comunidade" && <PainelComunidade medico={medico} lista={comunidade.lista} erro={comunidade.erro} />}
        </main>
      </div>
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
