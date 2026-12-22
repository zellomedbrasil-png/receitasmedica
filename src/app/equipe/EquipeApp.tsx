import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarClock,
  ExternalLink,
  FileSignature,
  LayoutDashboard,
  Link2,
  MessageCircle,
  Search,
  Send,
  Siren,
  Users,
  Video,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  AGENDA,
  Consulta,
  ItemReceita,
  MEDICO,
  ROTULO_PEDIDO,
  acoes,
  dataCurta,
  dataHora,
  diaSemana,
  gradeAgenda,
  hora,
  reais,
  telefone,
  useEstado,
} from "../dados";
import { ROTULO_BLOQUEIO, motivoBloqueio } from "../regras";
import { r } from "../base";
import { AvisoDemo, Cartao, Logo, Selo } from "../ui";

type Aba = "hoje" | "agenda" | "pacientes" | "mensagens";

const idade = (nasc: string) =>
  Math.floor(
    (Date.now() - new Date(nasc + "T12:00").getTime()) / (365.25 * 86_400_000),
  );

/* ─── Atendimento (painel lateral de uma consulta) ─── */
const Atendimento = ({
  consulta,
  fechar,
}: {
  consulta: Consulta;
  fechar: () => void;
}) => {
  const e = useEstado();
  const pedido = e.pedidos.find((p) => p.id === consulta.pedidoId)!;
  const p = e.pacientes.find((x) => x.id === consulta.pacienteId)!;
  const meds = p.medicamentos.filter((m) =>
    pedido.medicamentoIds.includes(m.id),
  );
  const anteriores = e.receitas.filter((x) => x.pacienteId === p.id);

  const [meet, setMeet] = useState(consulta.meetLink);
  const [itens, setItens] = useState<ItemReceita[]>(
    meds
      .filter((m) => !motivoBloqueio(m.nome))
      .map((m) => ({
        nome: m.nome,
        posologia: m.posologia,
        quantidade: "Uso contínuo",
      })),
  );
  const bloqueados = itens.map((x) => motivoBloqueio(x.nome)).filter(Boolean);
  const [orient, setOrient] = useState("");
  const [validade, setValidade] = useState(180);
  const [motivo, setMotivo] = useState("");
  const [modo, setModo] = useState<"receita" | "nao">("receita");
  const aberta = consulta.status === "agendada";
  const muda = (i: number, campo: keyof ItemReceita, v: string) =>
    setItens(itens.map((x, j) => (j === i ? { ...x, [campo]: v } : x)));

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
              Teleconsulta · {dataHora(consulta.inicio)} ·{" "}
              {pedido.pagamento === "plano" ? "plano mensal" : "avulsa"}
            </p>
            <h2 className="text-2xl font-bold text-slate-900">{p.nome}</h2>
            <p className="text-sm text-slate-500">
              {idade(p.nascimento)} anos · CPF {p.cpf} · {telefone(p.whatsapp)}
            </p>
            <p className="mt-1 text-sm">
              <span className="text-slate-500">Alergias:</span>{" "}
              <strong className="text-slate-800">{p.alergias}</strong>
            </p>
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
            <p className="font-bold text-slate-900">Triagem do paciente</p>
            <div className="mt-2 space-y-2">
              {pedido.triagem.sintomaNovo && (
                <p className="flex gap-2 rounded-xl bg-red-50 p-2.5 text-sm text-red-800">
                  <Siren className="h-4 w-4 shrink-0" /> Relatou sintoma novo ou
                  piora recente.
                </p>
              )}
              {pedido.triagem.controladoOuAntibiotico && (
                <p className="flex gap-2 rounded-xl bg-amber-50 p-2.5 text-sm text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" /> Marcou que usa
                  controlado ou antibiótico (não renovar online).
                </p>
              )}
              {pedido.triagem.mudouDose && (
                <p className="flex gap-2 rounded-xl bg-amber-50 p-2.5 text-sm text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" /> Outro médico
                  mudou a dose desde a última receita.
                </p>
              )}
              {!pedido.triagem.sintomaNovo &&
                !pedido.triagem.controladoOuAntibiotico &&
                !pedido.triagem.mudouDose && (
                  <p className="text-sm text-emerald-700">
                    Sem alertas na triagem.
                  </p>
                )}
              {pedido.triagem.observacao && (
                <p className="text-sm italic text-slate-600">
                  “{pedido.triagem.observacao}”
                </p>
              )}
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700">
              Remédios pedidos
            </p>
            <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
              {meds.map((m) => {
                const b = motivoBloqueio(m.nome);
                return (
                  <li key={m.id} className={cn(b && "text-red-700")}>
                    {m.nome}: {m.posologia} ({m.condicao})
                    {b && ` · não renovar pelo app: ${ROTULO_BLOQUEIO[b]}`}
                  </li>
                );
              })}
            </ul>
            {anteriores.length > 0 && (
              <p className="mt-3 text-xs text-slate-400">
                Receitas anteriores:{" "}
                {anteriores.map((x) => dataCurta(x.emitidaEm)).join(", ")}
              </p>
            )}
          </Cartao>

          {aberta && (
            <Cartao>
              <p className="flex items-center gap-2 font-bold text-slate-900">
                <Link2 className="h-4 w-4" /> Sala do Google Meet
              </p>
              <div className="mt-3 flex gap-2">
                <Input
                  placeholder="https://meet.google.com/..."
                  value={meet}
                  onChange={(ev) => setMeet(ev.target.value)}
                />
                <Button asChild variant="outline">
                  <a
                    href="https://meet.google.com/new"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Criar sala <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
              <div className="mt-2 flex gap-2">
                <Button
                  disabled={
                    !meet.startsWith("https://meet.google.com/") ||
                    meet === consulta.meetLink
                  }
                  onClick={() => acoes.liberarLink(consulta.id, meet)}
                >
                  {consulta.meetLink
                    ? "Atualizar link"
                    : "Liberar link ao paciente"}
                </Button>
                {consulta.meetLink && (
                  <Button asChild className="bg-sky-600 hover:bg-sky-700">
                    <a
                      href={consulta.meetLink}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Video className="h-4 w-4" /> Entrar na consulta
                    </a>
                  </Button>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Na versão final, a sala é criada sozinha pela API do Google
                Agenda quando o paciente marca o horário.
              </p>
            </Cartao>
          )}

          {aberta && (
            <Cartao>
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => setModo("receita")}
                  className={cn(
                    "rounded-xl px-4 py-2 text-sm font-semibold",
                    modo === "receita"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600",
                  )}
                >
                  Emitir receita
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
                  Não renovar
                </button>
              </div>

              {modo === "receita" ? (
                <div className="space-y-3">
                  {itens.map((it, i) => (
                    <div
                      key={i}
                      className="grid gap-2 rounded-2xl border border-slate-200 p-3 sm:grid-cols-[1.3fr_1.5fr_0.9fr_auto]"
                    >
                      <Input
                        aria-label="Medicamento"
                        placeholder="Medicamento e dose"
                        value={it.nome}
                        onChange={(ev) => muda(i, "nome", ev.target.value)}
                      />
                      <Input
                        aria-label="Posologia"
                        placeholder="Posologia"
                        value={it.posologia}
                        onChange={(ev) => muda(i, "posologia", ev.target.value)}
                      />
                      <Input
                        aria-label="Quantidade"
                        placeholder="Quantidade"
                        value={it.quantidade}
                        onChange={(ev) =>
                          muda(i, "quantidade", ev.target.value)
                        }
                      />
                      <button
                        aria-label="Remover item"
                        className="rounded-lg px-2 text-slate-400 hover:text-red-500"
                        onClick={() =>
                          setItens(itens.filter((_, j) => j !== i))
                        }
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setItens([
                        ...itens,
                        { nome: "", posologia: "", quantidade: "Uso contínuo" },
                      ])
                    }
                  >
                    Adicionar item
                  </Button>
                  {bloqueados.length > 0 && (
                    <p className="flex gap-2 rounded-xl bg-red-50 p-2.5 text-sm text-red-800">
                      <AlertTriangle className="h-4 w-4 shrink-0" /> A receita
                      tem remédio que o app não emite (
                      {bloqueados.map((b) => ROTULO_BLOQUEIO[b!]).join(", ")}).
                      Retire o item para continuar.
                    </p>
                  )}
                  <Textarea
                    placeholder="Orientações ao paciente"
                    value={orient}
                    onChange={(ev) => setOrient(ev.target.value)}
                  />
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    Validade
                    <select
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                      value={validade}
                      onChange={(ev) => setValidade(Number(ev.target.value))}
                    >
                      <option value={30}>30 dias</option>
                      <option value={90}>90 dias</option>
                      <option value={180}>180 dias</option>
                    </select>
                  </label>
                  <Button
                    className="h-12 w-full"
                    disabled={
                      itens.length === 0 ||
                      itens.some((x) => !x.nome.trim()) ||
                      bloqueados.length > 0
                    }
                    onClick={() => {
                      acoes.emitirReceita(pedido.id, {
                        itens,
                        orientacoes: orient.trim(),
                        validadeDias: validade,
                      });
                      fechar();
                    }}
                  >
                    <FileSignature className="h-4 w-4" /> Assinar e enviar ao
                    app
                  </Button>
                  <p className="text-xs text-slate-400">
                    Na versão final, assina com o certificado ICP-Brasil do{" "}
                    {MEDICO.nome} pela plataforma de prescrição antes de enviar.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <Textarea
                    placeholder="Orientação ao paciente (ex.: precisa de consulta presencial e exames antes de renovar)"
                    value={motivo}
                    onChange={(ev) => setMotivo(ev.target.value)}
                  />
                  <Button
                    variant="secondary"
                    className="h-12 w-full"
                    disabled={!motivo.trim()}
                    onClick={() => {
                      acoes.naoRenovar(pedido.id, motivo.trim());
                      fechar();
                    }}
                  >
                    Registrar e avisar paciente
                  </Button>
                </div>
              )}
            </Cartao>
          )}

          {!aberta && (
            <Cartao>
              <Selo
                cor={pedido.status === "receita_emitida" ? "verde" : "cinza"}
              >
                {ROTULO_PEDIDO[pedido.status]}
              </Selo>
              {pedido.motivoNaoRenovado && (
                <p className="mt-2 text-sm text-slate-600">
                  {pedido.motivoNaoRenovado}
                </p>
              )}
            </Cartao>
          )}
        </div>
      </aside>
    </div>
  );
};

/* ─── Linha de consulta ─── */
const LinhaConsulta = ({ c, abrir }: { c: Consulta; abrir: () => void }) => {
  const e = useEstado();
  const p = e.pacientes.find((x) => x.id === c.pacienteId);
  const ped = e.pedidos.find((x) => x.id === c.pedidoId);
  return (
    <div className="flex items-center gap-4 border-b border-slate-100 px-4 py-3 last:border-0 hover:bg-slate-50">
      <div className="w-16 text-center">
        <p className="text-lg font-bold text-slate-900">{hora(c.inicio)}</p>
        <p className="text-[11px] uppercase text-slate-400">
          {diaSemana(c.inicio).split(",")[0]}
        </p>
      </div>
      <button className="flex-1 text-left" onClick={abrir}>
        <p className="font-semibold text-slate-900">{p?.nome}</p>
        <p className="text-xs text-slate-500">
          {p?.medicamentos
            .filter((m) => ped?.medicamentoIds.includes(m.id))
            .map((m) => m.nome)
            .join(" · ")}
        </p>
      </button>
      {ped?.triagem.sintomaNovo && <Selo cor="vermelho">Sintoma novo</Selo>}
      {ped?.triagem.controladoOuAntibiotico && (
        <Selo cor="amarelo">Controlado</Selo>
      )}
      {c.meetLink ? (
        <Selo cor="verde">Link liberado</Selo>
      ) : (
        <Selo cor="amarelo">Sem link</Selo>
      )}
      <Button size="sm" variant="outline" onClick={abrir}>
        Atender
      </Button>
    </div>
  );
};

/* ─── Disponibilidade do médico ─── */
const Disponibilidade = () => {
  const e = useEstado();
  const grade = gradeAgenda();
  const [diaSel, setDiaSel] = useState(0);
  const fechados = new Set(e.bloqueios.map((b) => new Date(b).getTime()));
  const marcados = new Map(
    e.consultas
      .filter((c) => c.status === "agendada")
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
          <p className="font-bold text-slate-900">Minha disponibilidade</p>
          <p className="text-sm text-slate-500">
            Segunda a sexta, {AGENDA.horas[0]} às 20h. Toque num horário para
            abrir ou fechar. O paciente só vê os abertos.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            acoes.definirDia(
              isos.filter((i) => !marcados.has(new Date(i).getTime())),
              !todosFechados,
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
              onClick={() => acoes.alternarHorario(h.toISOString())}
              title={c ? "Consulta marcada" : fechado ? "Fechado" : "Aberto"}
              className={cn(
                "h-10 rounded-lg text-sm font-semibold transition",
                c
                  ? "bg-sky-600 text-white"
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
      <div className="mt-3 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-100 ring-1 ring-emerald-300" />{" "}
          Aberto
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-slate-200" /> Fechado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-sky-600" /> Marcado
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
          novas: msgs.filter((m) => m.de === "paciente" && !m.lidaPelaEquipe)
            .length,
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
    if (sel && atual?.novas) acoes.marcarConversaLida(sel);
  }, [sel, atual?.novas]);

  return (
    <div className="grid h-[75vh] grid-cols-[260px_1fr] overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <ul className="overflow-y-auto border-r border-slate-200">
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
            acoes.enviarMensagem(sel, "equipe", texto.trim());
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
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const lista = e.pacientes.filter(
    (p) =>
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      p.cpf.includes(busca) ||
      p.whatsapp.includes(busca.replace(/\D/g, "") || "§"),
  );
  const p = e.pacientes.find((x) => x.id === sel);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Buscar por nome, CPF ou WhatsApp"
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
          />
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {lista.map((x) => {
            const a = e.assinaturas.find((s) => s.pacienteId === x.id);
            return (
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
                    {idade(x.nascimento)} anos · {telefone(x.whatsapp)}
                  </span>
                </span>
                {a?.status === "ativa" ? (
                  <Selo cor="verde">Plano</Selo>
                ) : (
                  <Selo>Avulso</Selo>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {p ? (
        <Cartao>
          <h3 className="text-xl font-bold text-slate-900">{p.nome}</h3>
          <p className="text-sm text-slate-500">
            {idade(p.nascimento)} anos · CPF {p.cpf} · alergias: {p.alergias} ·
            cliente desde {dataCurta(p.criadoEm)}
          </p>
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Uso contínuo
          </p>
          <ul className="list-disc pl-5 text-sm text-slate-600">
            {p.medicamentos.map((m) => (
              <li key={m.id}>
                {m.nome}: {m.posologia}
              </li>
            ))}
          </ul>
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
                    <Selo
                      cor={
                        x.status === "receita_emitida"
                          ? "verde"
                          : x.status === "agendado"
                            ? "azul"
                            : "cinza"
                      }
                    >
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
                  <span>Receita {dataCurta(x.emitidaEm)}</span>
                  <span className="font-mono text-xs">{x.codigo}</span>
                </li>
              ))}
          </ul>
        </Cartao>
      ) : (
        <Cartao className="grid place-items-center text-sm text-slate-400">
          Escolha um paciente para ver o histórico.
        </Cartao>
      )}
    </div>
  );
};

/* ─── Painel ─── */
const EquipeApp = () => {
  useSeo({
    title: "Painel da equipe | receitas.site",
    description: "Painel interno da equipe médica do receitas.site.",
    canonical: "https://receitas.site/",
    noindex: true,
  });
  const e = useEstado();
  const [aba, setAba] = useState<Aba>("hoje");
  const [aberta, setAberta] = useState<string | null>(null);
  const consultaAberta = e.consultas.find((c) => c.id === aberta);

  const agendadas = e.consultas
    .filter((c) => c.status === "agendada")
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const hojeStr = new Date().toDateString();
  const hoje = agendadas.filter(
    (c) => new Date(c.inicio).toDateString() === hojeStr,
  );
  const semLink = agendadas.filter((c) => !c.meetLink);
  const novasMsgs = e.mensagens.filter(
    (m) => m.de === "paciente" && !m.lidaPelaEquipe,
  ).length;
  const ativas = e.assinaturas.filter((a) => a.status === "ativa").length;
  const mes = new Date().getMonth();
  const receitaMes = e.assinaturas
    .flatMap((a) => a.pagamentos)
    .filter((pg) => new Date(pg.em).getMonth() === mes && pg.status === "pago")
    .reduce((s, pg) => s + pg.valor, 0);

  const porDia = agendadas.reduce<Record<string, Consulta[]>>((acc, c) => {
    const k = new Date(c.inicio).toDateString();
    (acc[k] ??= []).push(c);
    return acc;
  }, {});

  const menu: [Aba, string, typeof CalendarClock, number][] = [
    ["hoje", "Hoje", LayoutDashboard, hoje.length],
    ["agenda", "Agenda", CalendarClock, agendadas.length],
    ["pacientes", "Pacientes", Users, 0],
    ["mensagens", "Mensagens", MessageCircle, novasMsgs],
  ];

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <AvisoDemo escuro />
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
            {MEDICO.nome}
            <br />
            {MEDICO.crm}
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

          {aba === "hoje" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Bom trabalho, {MEDICO.nome.split(" ")[1]}
                </h1>
                <p className="text-slate-500 first-letter:uppercase">
                  {new Date().toLocaleDateString("pt-BR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ["Consultas hoje", hoje.length, "text-sky-600"],
                  ["Sem link do Meet", semLink.length, "text-amber-600"],
                  ["Assinaturas ativas", ativas, "text-emerald-600"],
                  ["Recebido no mês", reais(receitaMes), "text-slate-900"],
                ].map(([t, v, cor]) => (
                  <Cartao key={t as string}>
                    <p className="text-xs font-medium text-slate-500">{t}</p>
                    <p className={cn("mt-1 text-3xl font-bold", cor as string)}>
                      {v}
                    </p>
                  </Cartao>
                ))}
              </div>
              <section>
                <h2 className="mb-2 font-semibold text-slate-700">
                  Próximas consultas
                </h2>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {agendadas.length ? (
                    agendadas
                      .slice(0, 6)
                      .map((c) => (
                        <LinhaConsulta
                          key={c.id}
                          c={c}
                          abrir={() => setAberta(c.id)}
                        />
                      ))
                  ) : (
                    <p className="p-4 text-sm text-slate-500">
                      Nenhuma consulta marcada.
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
                  Nenhuma consulta marcada.
                </p>
              )}
              {Object.entries(porDia).map(([dia, lista]) => (
                <section key={dia}>
                  <h2 className="mb-2 font-semibold first-letter:uppercase text-slate-700">
                    {new Date(dia).toLocaleDateString("pt-BR", {
                      weekday: "long",
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </h2>
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {lista.map((c) => (
                      <LinhaConsulta
                        key={c.id}
                        c={c}
                        abrir={() => setAberta(c.id)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {aba === "pacientes" && (
            <Pacientes abrirConsulta={(id) => setAberta(id)} />
          )}
          {aba === "mensagens" && <Mensagens />}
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
