import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Camera, CheckCircle2, ChevronRight, Clock, Mic, Pill, Video, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROTULO_PEDIDO, acoes, dataCurta, hora, quandoLongo, useEstado } from "../dados";
import { r } from "../base";
import { Cartao, Marca, Selo, Titulo } from "../ui";
import SeletorHorario from "./SeletorHorario";

const corPedido = (s: string) => (s === "receita_emitida" ? "verde" : s === "agendado" ? "azul" : "cinza") as "verde" | "azul" | "cinza";

export const Consultas = () => {
  const e = useEstado();
  const meus = e.pedidos.filter((p) => p.pacienteId === e.pacienteLogadoId);
  const proximas = meus.filter((p) => p.status === "agendado");
  const anteriores = meus.filter((p) => p.status !== "agendado");

  const linha = (ped: (typeof meus)[number]) => {
    const c = e.consultas.find((x) => x.id === ped.consultaId);
    return (
      <Link key={ped.id} to={r(`/consultas/${ped.consultaId}`)}>
        <Cartao className="flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600">
            <Video className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold first-letter:uppercase text-slate-900">{c ? quandoLongo(c.inicio) : dataCurta(ped.criadoEm)}</p>
            <p className="text-sm text-slate-500">Renovação de receita</p>
          </div>
          <Selo cor={corPedido(ped.status)}>{ROTULO_PEDIDO[ped.status]}</Selo>
          <ChevronRight className="h-4 w-4 text-slate-300" />
        </Cartao>
      </Link>
    );
  };

  return (
    <div>
      <Titulo sub="Teleconsultas pelo Google Meet.">Consultas</Titulo>
      {meus.length === 0 && (
        <Cartao className="text-center">
          <p className="text-slate-500">Você ainda não marcou nenhuma consulta.</p>
          <Button asChild className="mt-4 h-12 rounded-2xl">
            <Link to={r("/renovar")}>Pedir renovação</Link>
          </Button>
        </Cartao>
      )}
      {proximas.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Próximas</h2>
          {proximas.map(linha)}
        </section>
      )}
      {anteriores.length > 0 && (
        <section className="mt-6 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Anteriores</h2>
          {anteriores.map(linha)}
        </section>
      )}
    </div>
  );
};

/** Teste de câmera e microfone direto no navegador, antes de entrar no Meet. */
const TesteCamera = ({ onOk }: { onOk: () => void }) => {
  const video = useRef<HTMLVideoElement>(null);
  const [estado, setEstado] = useState<"parado" | "ok" | "erro">("parado");
  const fluxo = useRef<MediaStream | null>(null);

  useEffect(() => () => fluxo.current?.getTracks().forEach((t) => t.stop()), []);

  const testar = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      fluxo.current = s;
      if (video.current) video.current.srcObject = s;
      setEstado("ok");
      onOk();
    } catch {
      setEstado("erro");
    }
  };

  return (
    <div>
      <div className={cn("relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-slate-900", estado !== "ok" && "text-slate-400")}>
        <video ref={video} autoPlay muted playsInline className={cn("h-full w-full -scale-x-100 object-cover", estado !== "ok" && "hidden")} />
        {estado !== "ok" && <Camera className="h-10 w-10" />}
      </div>
      {estado === "erro" && <p className="mt-2 text-sm text-red-600">Não conseguimos abrir a câmera. Libere a câmera e o microfone nas permissões do navegador.</p>}
      {estado !== "ok" && (
        <Button variant="outline" className="mt-3 h-12 w-full rounded-xl" onClick={testar}>
          <Camera className="h-4 w-4" /> Testar câmera e microfone
        </Button>
      )}
    </div>
  );
};

export const SalaEspera = () => {
  const { id } = useParams();
  const nav = useNavigate();
  const e = useEstado();
  const c = e.consultas.find((x) => x.id === id && x.pacienteId === e.pacienteLogadoId);
  const [agoraMs, setAgoraMs] = useState(Date.now());
  const [check, setCheck] = useState({ camera: false, remedios: false, documento: false, lugar: false });
  const [remarcando, setRemarcando] = useState(false);
  const [novo, setNovo] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setAgoraMs(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  if (!c) return <p className="text-slate-500">Consulta não encontrada.</p>;
  const pedido = e.pedidos.find((p) => p.id === c.pedidoId);
  const p = e.pacientes.find((x) => x.id === c.pacienteId)!;
  const meds = p.medicamentos.filter((m) => pedido?.medicamentoIds.includes(m.id));
  const min = Math.round((new Date(c.inicio).getTime() - agoraMs) / 60000);
  const faltaTexto = min > 1440 ? `Faltam ${Math.floor(min / 1440)} dia(s)` : min > 60 ? `Faltam ${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : min > 0 ? `Faltam ${min} min` : "Está na hora";

  if (c.status !== "agendada") {
    return (
      <div>
        <Titulo voltar={r("/consultas")}>Consulta</Titulo>
        <Cartao>
          <p className="font-bold first-letter:uppercase text-slate-900">{quandoLongo(c.inicio)}</p>
          <Selo cor={corPedido(pedido?.status ?? "")}>{pedido ? ROTULO_PEDIDO[pedido.status] : c.status}</Selo>
          {pedido?.motivoNaoRenovado && <p className="mt-3 text-slate-600">{pedido.motivoNaoRenovado}</p>}
          {pedido?.receitaId && (
            <Button className="mt-4 h-12 w-full rounded-2xl" onClick={() => nav(r(`/receitas/${pedido.receitaId}`))}>
              Ver a receita
            </Button>
          )}
        </Cartao>
      </div>
    );
  }

  const itens: { chave: keyof typeof check; icone: typeof Wifi; texto: string }[] = [
    { chave: "lugar", icone: Wifi, texto: "Estou num lugar calmo, com internet boa" },
    { chave: "remedios", icone: Pill, texto: "Estou com as caixas ou a receita antiga por perto" },
    { chave: "documento", icone: CheckCircle2, texto: "Estou com um documento com foto" },
  ];

  return (
    <div className="space-y-4">
      <Titulo voltar={r("/consultas")} sub="Prepare-se para a teleconsulta.">
        Sala de espera
      </Titulo>

      <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white">
        <p className="flex items-center gap-2 text-sm text-slate-300">
          <Clock className="h-4 w-4" /> {faltaTexto}
        </p>
        <p className="mt-1 text-[1.3em] font-bold first-letter:uppercase">{quandoLongo(c.inicio)}</p>
        <p className="text-sm text-slate-300">{meds.map((m) => m.nome).join(" · ")}</p>
        {c.meetLink ? (
          <a href={c.meetLink} target="_blank" rel="noreferrer" className="mt-4 flex h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-bold text-white shadow-lg shadow-emerald-500/30">
            <Video className="h-5 w-5" /> Entrar no Google Meet
          </a>
        ) : (
          <div className="mt-4 rounded-2xl bg-white/10 p-3 text-sm text-slate-200">O botão do Google Meet aparece aqui antes das {hora(c.inicio)}. Você recebe um aviso quando o link sair.</div>
        )}
      </div>

      <Cartao>
        <p className="mb-3 font-bold text-slate-900">Teste rápido</p>
        <TesteCamera onOk={() => setCheck((x) => ({ ...x, camera: true }))} />
        {check.camera && (
          <p className="mt-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
            <Mic className="h-4 w-4" /> Câmera e microfone funcionando
          </p>
        )}
      </Cartao>

      <Cartao>
        <p className="mb-2 font-bold text-slate-900">Antes de entrar</p>
        <div className="space-y-2">
          {itens.map(({ chave, texto }) => (
            <button key={chave} type="button" onClick={() => setCheck((x) => ({ ...x, [chave]: !x[chave] }))} className="flex w-full items-start gap-3 rounded-xl p-2 text-left text-[0.95em] text-slate-700 hover:bg-slate-50">
              <Marca ativo={check[chave]} />
              {texto}
            </button>
          ))}
        </div>
      </Cartao>

      <Cartao>
        {remarcando ? (
          <>
            <p className="mb-3 font-bold text-slate-900">Escolha o novo horário</p>
            <SeletorHorario valor={novo} onChange={setNovo} />
            <div className="mt-4 flex gap-2">
              <Button className="h-12 flex-1 rounded-xl" disabled={!novo} onClick={() => (novo && acoes.remarcar(c.id, novo), setRemarcando(false), setNovo(null))}>
                Confirmar
              </Button>
              <Button variant="outline" className="h-12 rounded-xl" onClick={() => setRemarcando(false)}>
                Voltar
              </Button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" className="h-12 flex-1 rounded-xl" onClick={() => setRemarcando(true)}>
              Remarcar
            </Button>
            <Button
              variant="ghost"
              className="h-12 rounded-xl text-slate-500"
              onClick={() => {
                if (pedido && window.confirm("Cancelar esta consulta?")) {
                  acoes.cancelarPedido(pedido.id);
                  nav(r("/consultas"));
                }
              }}
            >
              Cancelar consulta
            </Button>
          </div>
        )}
      </Cartao>
    </div>
  );
};
