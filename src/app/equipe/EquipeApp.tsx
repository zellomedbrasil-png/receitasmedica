import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, ExternalLink, FileSignature, Inbox, MessageCircle, Send, Siren, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { Pedido, ROTULO_PEDIDO, acoes, dataCurta, dataHora, useEstado } from "../dados";
import { AvisoDemo, Cartao, Selo } from "../ui";

type Aba = "fila" | "agenda" | "mensagens";

const corStatus = (s: Pedido["status"]) =>
  s === "aguardando_agendamento" ? "amarelo" : s === "agendado" ? "azul" : s === "receita_emitida" ? "verde" : "cinza";

/* ─── Detalhe do pedido ─── */
const DetalhePedido = ({ pedido, fechar }: { pedido: Pedido; fechar: () => void }) => {
  const e = useEstado();
  const p = e.pacientes.find((x) => x.id === pedido.pacienteId)!;
  const c = e.consultas.find((x) => x.id === pedido.consultaId);
  const meds = p.medicamentos.filter((m) => pedido.medicamentoIds.includes(m.id));
  const anteriores = e.receitas.filter((r) => r.pacienteId === p.id);

  const amanha = new Date(Date.now() + 86_400_000);
  amanha.setHours(pedido.preferenciaHorario === "Tarde" ? 15 : pedido.preferenciaHorario === "Noite" ? 19 : 9, 0, 0, 0);
  const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  const [quando, setQuando] = useState(c ? local(new Date(c.inicio)) : local(amanha));
  const [meet, setMeet] = useState(c?.meetLink ?? "");
  const [itens, setItens] = useState(meds.map((m) => ({ nome: m.nome, posologia: m.posologia, quantidade: "Uso contínuo" })));
  const [orient, setOrient] = useState("");
  const [validade, setValidade] = useState(180);
  const [motivo, setMotivo] = useState("");
  const [modo, setModo] = useState<"receita" | "nao">("receita");

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={fechar}>
      <aside className="h-full w-full max-w-xl overflow-y-auto bg-slate-50 p-6 shadow-xl" onClick={(ev) => ev.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Pedido de renovação · {dataHora(pedido.criadoEm)}</p>
            <h2 className="text-xl font-bold text-slate-900">{p.nome}</h2>
            <p className="text-sm text-slate-500">
              {p.whatsapp} · nasc. {new Date(p.nascimento + "T12:00").toLocaleDateString("pt-BR")} · alergias: {p.alergias}
            </p>
          </div>
          <button onClick={fechar} aria-label="Fechar" className="rounded-lg p-1.5 hover:bg-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <Cartao>
            <p className="font-semibold text-slate-900">Triagem</p>
            {pedido.triagem.sintomaNovo && (
              <p className="mt-2 flex gap-2 rounded-lg bg-red-50 p-2 text-sm text-red-800">
                <Siren className="h-4 w-4 shrink-0" /> Paciente relatou sintoma novo ou piora recente.
              </p>
            )}
            {pedido.triagem.mudouDose && (
              <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" /> Outro médico mudou a dose desde a última receita.
              </p>
            )}
            {pedido.triagem.observacao && <p className="mt-2 text-sm text-slate-600">“{pedido.triagem.observacao}”</p>}
            <p className="mt-2 text-sm text-slate-500">Preferência de horário: {pedido.preferenciaHorario}</p>
            <p className="mt-3 text-sm font-medium text-slate-700">Remédios pedidos</p>
            <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
              {meds.map((m) => (
                <li key={m.id}>
                  {m.nome}: {m.posologia} ({m.condicao})
                </li>
              ))}
            </ul>
            {anteriores.length > 0 && <p className="mt-2 text-xs text-slate-400">Última receita: {dataCurta(anteriores[0].emitidaEm)}</p>}
          </Cartao>

          {["aguardando_agendamento", "agendado"].includes(pedido.status) && (
            <Cartao>
              <p className="flex items-center gap-2 font-semibold text-slate-900">
                <CalendarClock className="h-4 w-4" /> {c ? "Remarcar teleconsulta" : "Marcar teleconsulta"}
              </p>
              <div className="mt-3 grid gap-2">
                <Input type="datetime-local" value={quando} onChange={(ev) => setQuando(ev.target.value)} />
                <div className="flex gap-2">
                  <Input placeholder="Link do Google Meet" value={meet} onChange={(ev) => setMeet(ev.target.value)} />
                  <Button asChild variant="outline" type="button">
                    <a href="https://meet.google.com/new" target="_blank" rel="noreferrer">
                      Criar sala <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
                <p className="text-xs text-slate-400">Na versão final o link é criado sozinho pela agenda do Google, junto com o convite.</p>
                <Button disabled={!meet.startsWith("https://")} onClick={() => acoes.agendar(pedido.id, new Date(quando).toISOString(), meet)}>
                  {c ? "Salvar novo horário" : "Marcar e avisar paciente"}
                </Button>
              </div>
            </Cartao>
          )}

          {pedido.status === "agendado" && c && (
            <>
              <Button asChild className="w-full bg-sky-600 hover:bg-sky-700">
                <a href={c.meetLink} target="_blank" rel="noreferrer">
                  <Video className="h-4 w-4" /> Abrir consulta no Meet ({dataHora(c.inicio)})
                </a>
              </Button>

              <Cartao>
                <div className="mb-3 flex gap-2">
                  <button onClick={() => setModo("receita")} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", modo === "receita" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600")}>
                    Emitir receita
                  </button>
                  <button onClick={() => setModo("nao")} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", modo === "nao" ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600")}>
                    Não renovar
                  </button>
                </div>

                {modo === "receita" ? (
                  <div className="space-y-3">
                    {itens.map((it, i) => (
                      <div key={i} className="grid gap-2 rounded-xl border border-slate-200 p-3">
                        <div className="flex gap-2">
                          <Input value={it.nome} onChange={(ev) => setItens(itens.map((x, j) => (j === i ? { ...x, nome: ev.target.value } : x)))} />
                          <button aria-label="Remover item" className="rounded-lg px-2 text-slate-400 hover:text-red-500" onClick={() => setItens(itens.filter((_, j) => j !== i))}>
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <Input value={it.posologia} onChange={(ev) => setItens(itens.map((x, j) => (j === i ? { ...x, posologia: ev.target.value } : x)))} />
                        <Input value={it.quantidade} onChange={(ev) => setItens(itens.map((x, j) => (j === i ? { ...x, quantidade: ev.target.value } : x)))} />
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={() => setItens([...itens, { nome: "", posologia: "", quantidade: "Uso contínuo" }])}>
                      Adicionar item
                    </Button>
                    <Textarea placeholder="Orientações ao paciente" value={orient} onChange={(ev) => setOrient(ev.target.value)} />
                    <label className="flex items-center gap-2 text-sm text-slate-600">
                      Validade
                      <select className="rounded-md border border-slate-200 px-2 py-1" value={validade} onChange={(ev) => setValidade(Number(ev.target.value))}>
                        <option value={30}>30 dias</option>
                        <option value={90}>90 dias</option>
                        <option value={180}>180 dias</option>
                      </select>
                    </label>
                    <Button
                      className="w-full"
                      disabled={itens.length === 0 || itens.some((x) => !x.nome.trim())}
                      onClick={() => {
                        acoes.emitirReceita(pedido.id, { itens, orientacoes: orient, validadeDias: validade });
                        fechar();
                      }}
                    >
                      <FileSignature className="h-4 w-4" /> Assinar e enviar ao app
                    </Button>
                    <p className="text-xs text-slate-400">Na versão final, este botão assina com o certificado ICP-Brasil do médico antes de enviar.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Textarea placeholder="Orientação ao paciente (ex.: precisa de consulta presencial e exames antes de renovar)" value={motivo} onChange={(ev) => setMotivo(ev.target.value)} />
                    <Button
                      variant="secondary"
                      className="w-full"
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
            </>
          )}
        </div>
      </aside>
    </div>
  );
};

/* ─── Mensagens ─── */
const Mensagens = () => {
  const e = useEstado();
  const conversas = useMemo(() => {
    const ids = Array.from(new Set(e.mensagens.map((m) => m.pacienteId)));
    return ids.map((id) => ({ paciente: e.pacientes.find((p) => p.id === id)!, msgs: e.mensagens.filter((m) => m.pacienteId === id) })).filter((c) => c.paciente);
  }, [e]);
  const [sel, setSel] = useState(conversas[0]?.paciente.id);
  const [texto, setTexto] = useState("");
  const atual = conversas.find((c) => c.paciente.id === sel);

  return (
    <div className="grid h-[70vh] grid-cols-[220px_1fr] overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <ul className="overflow-y-auto border-r border-slate-200">
        {conversas.map((c) => (
          <li key={c.paciente.id}>
            <button onClick={() => setSel(c.paciente.id)} className={cn("w-full px-4 py-3 text-left", sel === c.paciente.id ? "bg-emerald-50" : "hover:bg-slate-50")}>
              <p className="text-sm font-semibold text-slate-900">{c.paciente.nome}</p>
              <p className="truncate text-xs text-slate-500">{c.msgs[c.msgs.length - 1]?.texto}</p>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-col">
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {atual?.msgs.map((m) => (
            <div key={m.id} className={cn("flex", m.de === "paciente" ? "justify-start" : "justify-end")}>
              <div className={cn("max-w-[75%] rounded-xl px-3 py-2 text-sm", m.de === "paciente" ? "bg-slate-100" : m.de === "equipe" ? "bg-sky-600 text-white" : "bg-emerald-50 text-emerald-900")}>
                <p className="mb-0.5 text-[10px] uppercase opacity-60">
                  {m.de} · {dataHora(m.em)}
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
          <Input placeholder="Responder como equipe" value={texto} onChange={(ev) => setTexto(ev.target.value)} />
          <Button type="submit" size="icon" aria-label="Enviar">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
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
  const [aba, setAba] = useState<Aba>("fila");
  const [aberto, setAberto] = useState<string | null>(null);
  const pedidoAberto = e.pedidos.find((p) => p.id === aberto);

  const abertos = e.pedidos.filter((p) => ["aguardando_agendamento", "agendado"].includes(p.status));
  const fechados = e.pedidos.filter((p) => !["aguardando_agendamento", "agendado"].includes(p.status));
  const agenda = e.consultas.filter((c) => c.status === "agendada").sort((a, b) => a.inicio.localeCompare(b.inicio));
  const nome = (id: string) => e.pacientes.find((p) => p.id === id)?.nome ?? "";

  const linha = (p: Pedido) => (
    <button key={p.id} onClick={() => setAberto(p.id)} className="flex w-full items-center gap-4 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50">
      <div className="flex-1">
        <p className="font-semibold text-slate-900">{nome(p.pacienteId)}</p>
        <p className="text-xs text-slate-500">
          {dataHora(p.criadoEm)} · preferência {p.preferenciaHorario.toLowerCase()}
        </p>
      </div>
      {p.triagem.sintomaNovo && <Selo cor="vermelho">Sintoma novo</Selo>}
      <Selo cor={corStatus(p.status)}>{ROTULO_PEDIDO[p.status]}</Selo>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <AvisoDemo escuro />
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col bg-slate-900 p-4 text-slate-300 md:flex">
          <p className="mb-6 text-lg font-bold text-white">receitas.site</p>
          {(
            [
              ["fila", "Fila de pedidos", Inbox, abertos.length],
              ["agenda", "Agenda", CalendarClock, agenda.length],
              ["mensagens", "Mensagens", MessageCircle, 0],
            ] as const
          ).map(([id, rotulo, Icone, n]) => (
            <button key={id} onClick={() => setAba(id)} className={cn("mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm", aba === id ? "bg-white/10 text-white" : "hover:bg-white/5")}>
              <Icone className="h-4 w-4" /> <span className="flex-1 text-left">{rotulo}</span>
              {n > 0 && <span className="rounded-full bg-emerald-500 px-2 text-xs text-white">{n}</span>}
            </button>
          ))}
          <div className="mt-auto text-xs text-slate-500">
            Dr. Roberto Arcanjo
            <br />
            CRM-CE 26.155
            <Link to="/app" className="mt-3 block underline">
              Ver app do paciente
            </Link>
          </div>
        </aside>

        <main className="flex-1 p-6">
          <div className="mb-4 flex gap-2 md:hidden">
            {(["fila", "agenda", "mensagens"] as Aba[]).map((a) => (
              <Button key={a} size="sm" variant={aba === a ? "default" : "outline"} onClick={() => setAba(a)}>
                {a === "fila" ? "Fila" : a === "agenda" ? "Agenda" : "Mensagens"}
              </Button>
            ))}
          </div>

          {aba === "fila" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Cartao>
                  <p className="text-xs text-slate-500">Aguardando horário</p>
                  <p className="text-3xl font-bold text-amber-600">{e.pedidos.filter((p) => p.status === "aguardando_agendamento").length}</p>
                </Cartao>
                <Cartao>
                  <p className="text-xs text-slate-500">Consultas marcadas</p>
                  <p className="text-3xl font-bold text-sky-600">{agenda.length}</p>
                </Cartao>
                <Cartao>
                  <p className="text-xs text-slate-500">Assinaturas ativas</p>
                  <p className="text-3xl font-bold text-emerald-600">{e.assinaturas.filter((a) => a.status === "ativa").length}</p>
                </Cartao>
              </div>
              <section>
                <h2 className="mb-2 font-semibold text-slate-700">Em aberto</h2>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {abertos.length ? abertos.map(linha) : <p className="p-4 text-sm text-slate-500">Nenhum pedido em aberto.</p>}
                </div>
              </section>
              {fechados.length > 0 && (
                <section>
                  <h2 className="mb-2 font-semibold text-slate-700">Concluídos</h2>
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">{fechados.map(linha)}</div>
                </section>
              )}
            </div>
          )}

          {aba === "agenda" && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {agenda.length === 0 && <p className="p-4 text-sm text-slate-500">Nenhuma consulta marcada.</p>}
              {agenda.map((c) => (
                <div key={c.id} className="flex items-center gap-4 border-b border-slate-100 px-4 py-3 last:border-0">
                  <p className="w-32 text-sm font-semibold text-slate-900">{dataHora(c.inicio)}</p>
                  <button className="flex-1 text-left text-sm text-slate-700 hover:underline" onClick={() => setAberto(c.pedidoId)}>
                    {nome(c.pacienteId)}
                  </button>
                  <Button asChild size="sm" className="bg-sky-600 hover:bg-sky-700">
                    <a href={c.meetLink} target="_blank" rel="noreferrer">
                      <Video className="h-4 w-4" /> Meet
                    </a>
                  </Button>
                </div>
              ))}
            </div>
          )}

          {aba === "mensagens" && <Mensagens />}
        </main>
      </div>

      {pedidoAberto && <DetalhePedido key={pedidoAberto.id} pedido={pedidoAberto} fechar={() => setAberto(null)} />}
    </div>
  );
};

export default EquipeApp;
