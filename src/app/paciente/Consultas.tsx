import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Camera, CheckCircle2, ChevronRight, Clock, Loader2, MessageCircle, Mic, Pill, Video, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { COR_PEDIDO, PLANO, PRAZO_PAGAMENTO_MIN, Pedido, ROTULO_PEDIDO, dataCurta, dataHora, minutosParaPagar, quandoLongo, reais, reservaValida, useEstado } from "../dados";
import { acoes } from "../acoes";
import { PROVEDOR } from "../pagamentos";
import { ComprovanteEmConferencia } from "./Plantao";
import { r } from "../base";
import { Cartao, Marca, Selo, Titulo } from "../ui";
import { avisarErro, prazoTexto } from "../util";
import { BotaoPdf } from "./Receitas";
import SeletorHorario from "./SeletorHorario";

/** Atualiza a tela a cada 30 segundos (contagem do prazo e do horário). */
const useAgora = () => {
  const [agoraMs, setAgoraMs] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgoraMs(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return agoraMs;
};

/** Caixa de pagamento: abre o WhatsApp da clínica (ou, no futuro, o link do Asaas). */
export const Pagar = ({ pedido, inicio, nome }: { pedido: Pedido; inicio: string; nome: string }) => {
  useAgora();
  const [abrindo, setAbrindo] = useState(false);
  const min = minutosParaPagar(pedido);
  const abrir = async () => {
    setAbrindo(true);
    try {
      const cobranca = await PROVEDOR.cobrar({ pedidoId: pedido.id, nome, inicio, tipo: pedido.tipo });
      window.open(cobranca.url, "_blank", "noopener");
    } catch (err) {
      avisarErro(err);
    } finally {
      setAbrindo(false);
    }
  };
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
            <Clock className="h-3.5 w-3.5" /> {min > 0 ? `Horário guardado por mais ${prazoTexto(min)}` : "O prazo de 2 horas terminou"}
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div className="h-full rounded-full bg-amber-400 transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(100, (min / PRAZO_PAGAMENTO_MIN) * 100))}%` }} />
        </div>
        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Consulta avulsa</p>
            <p className="mt-1 text-sm text-slate-500">Pix ou cartão, combinado direto com a clínica.</p>
          </div>
          <p className="shrink-0 text-[1.75em] font-extrabold leading-none tracking-tight text-slate-900">{reais(PLANO.avulsa)}</p>
        </div>
        <Button
          className="mt-5 h-auto min-h-14 w-full whitespace-normal rounded-2xl bg-[#25D366] px-3 py-3 text-[0.9rem] font-bold leading-tight text-[#0F1115] shadow-lg shadow-[#25D366]/20 hover:bg-[#1ebe5b]"
          onClick={abrir}
          disabled={abrindo}
        >
          {abrindo ? <Loader2 className="h-5 w-5 animate-spin" /> : <MessageCircle className="h-5 w-5" />} Combinar o pagamento no WhatsApp
        </Button>
      </div>
      <p className="flex items-start gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs leading-relaxed text-slate-500">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        Quando a equipe confirmar o pagamento, você recebe um aviso aqui e a consulta fica marcada.
      </p>
    </div>
  );
};

export const Consultas = () => {
  const e = useEstado();
  const meus = e.pedidos.filter((p) => p.pacienteId === e.pacienteLogadoId);
  const ativo = (p: Pedido) => p.status === "agendado" || reservaValida(p);
  const proximas = meus.filter(ativo);
  const anteriores = meus.filter((p) => !ativo(p));

  const linha = (ped: Pedido) => {
    const c = e.consultas.find((x) => x.id === ped.consultaId);
    return (
      <Link key={ped.id} to={r(`/consultas/${ped.consultaId}`)}>
        <Cartao className="flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600">
            <Video className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold first-letter:uppercase text-slate-900">{c ? quandoLongo(c.inicio) : dataCurta(ped.criadoEm)}</p>
            <p className="text-sm text-slate-500">{ped.tipo === "consulta" ? "Consulta nova" : "Renovação de receita"}</p>
          </div>
          <Selo cor={COR_PEDIDO[ped.status]}>{ROTULO_PEDIDO[ped.status]}</Selo>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
        </Cartao>
      </Link>
    );
  };

  return (
    <div>
      <Titulo sub="Teleconsultas por vídeo, de segunda a sexta, das 10h às 20h.">Consultas</Titulo>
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
      <div className={cn("relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-black", estado !== "ok" && "text-slate-400")}>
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
  const agoraMs = useAgora();
  const c = e.consultas.find((x) => x.id === id && x.pacienteId === e.pacienteLogadoId);
  const [check, setCheck] = useState({ camera: false, remedios: false, documento: false, lugar: false });
  const [remarcando, setRemarcando] = useState(false);
  const [novo, setNovo] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  if (!c) return <p className="text-slate-500">Consulta não encontrada.</p>;
  const pedido = e.pedidos.find((p) => p.id === c.pedidoId);
  const p = e.pacientes.find((x) => x.id === c.pacienteId)!;
  const meds = p.medicamentos.filter((m) => pedido?.medicamentoIds.includes(m.id));
  const receita = e.receitas.find((x) => x.pedidoId === c.pedidoId);
  const min = Math.round((new Date(c.inicio).getTime() - agoraMs) / 60000);
  const faltaTexto =
    min > 1440
      ? `Faltam ${Math.floor(min / 1440)} dia(s)`
      : min > 60
        ? `Faltam ${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`
        : min > 0
          ? `Faltam ${min} min`
          : "Está na hora";
  const reservada = c.status === "reservada" && !!pedido && reservaValida(pedido);
  // Plantão (31/12/2026): pedido com comprovante não tem horário marcado; o médico chama pelo WhatsApp.
  const plantao = !!pedido?.comprovante;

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

  if (c.status !== "agendada" && !reservada) {
    const expirada = c.status === "expirada" || (c.status === "reservada" && pedido?.status === "aguardando_pagamento");
    return (
      <div className="space-y-4">
        <Titulo voltar={r("/consultas")}>Consulta</Titulo>
        <Cartao>
          <div className="flex items-start justify-between gap-3">
            <p className="font-bold first-letter:uppercase text-slate-900">{quandoLongo(c.inicio)}</p>
            {pedido && <Selo cor={COR_PEDIDO[pedido.status]}>{expirada ? ROTULO_PEDIDO.expirado : ROTULO_PEDIDO[pedido.status]}</Selo>}
          </div>
          {expirada && (
            <p className="mt-3 text-slate-600">
              O pagamento não foi confirmado em 2 horas e o horário voltou a ficar livre. Se você já pagou, fale com a clínica pelo WhatsApp. Ou escolha um novo horário.
            </p>
          )}
          {pedido?.motivoNaoRenovado && (
            <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-slate-700">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Orientação do médico</p>
              <p className="mt-1">{pedido.motivoNaoRenovado}</p>
            </div>
          )}
          {receita && (
            <div className="mt-3 rounded-2xl bg-emerald-50 p-3 text-emerald-900">
              <p className="font-semibold">Receita enviada em {dataCurta(receita.enviadaEm)}</p>
              <p className="text-sm">Confira seu WhatsApp ou e-mail.{receita.observacao ? ` ${receita.observacao}` : ""}</p>
              <BotaoPdf receita={receita} className="mt-3 h-11 w-full rounded-xl" />
            </div>
          )}
          {expirada && (
            <Button className="mt-4 h-12 w-full rounded-2xl" onClick={() => nav(r("/renovar"))}>
              Escolher novo horário
            </Button>
          )}
        </Cartao>
      </div>
    );
  }

  const itens: { chave: keyof typeof check; texto: string }[] = [
    { chave: "lugar", texto: "Estou num lugar calmo, com internet boa" },
    { chave: "remedios", texto: "Estou com as caixas ou a receita antiga por perto" },
    { chave: "documento", texto: "Estou com um documento com foto" },
  ];

  return (
    <div className="space-y-4">
      <Titulo
        voltar={r("/consultas")}
        sub={
          plantao
            ? reservada
              ? "Você está na fila. A secretária confere o pagamento."
              : "Pagamento confirmado. O médico de plantão chama você pelo WhatsApp."
            : reservada
              ? "Seu horário está guardado. Falta o pagamento."
              : "Prepare-se para a teleconsulta."
        }
      >
        {plantao ? "Sua consulta" : reservada ? "Reserva" : "Sala de espera"}
      </Titulo>

      <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-[#123326] to-[#16191f] p-5 text-white">
        <p className="flex items-center gap-2 text-sm text-white/70">
          <Clock className="h-4 w-4" /> {plantao ? (reservada ? "Na fila · comprovante em conferência" : "Na fila do médico de plantão") : faltaTexto}
        </p>
        <p className="mt-1 text-[1.3em] font-bold first-letter:uppercase">
          {plantao ? `${pedido?.tipo === "consulta" ? "Consulta nova" : "Renovação de receita"} · plantão` : quandoLongo(c.inicio)}
        </p>
        {plantao && pedido?.comprovanteEm && <p className="text-sm text-white/70">Comprovante enviado {dataHora(pedido.comprovanteEm)}</p>}
        <p className="text-sm text-white/70">{meds.map((m) => m.nome).join(" · ")}</p>
        {!reservada && (
          <div className="mt-4 flex gap-3 rounded-2xl bg-white/10 p-3 text-sm text-white/80">
            <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
            {plantao && !c.linkEnviadoEm ? (
              <span>O médico de plantão chama você pelo WhatsApp do seu cadastro com o link do Google Meet. Deixe o celular por perto.</span>
            ) : c.linkEnviadoEm ? (
              <span>A equipe enviou o link do Google Meet no seu WhatsApp em {dataHora(c.linkEnviadoEm)}. No horário, abra a conversa e toque no link.</span>
            ) : (
              <span>O link do Google Meet chega pelo seu WhatsApp antes do horário da consulta. Fique de olho nas mensagens da clínica.</span>
            )}
          </div>
        )}
      </div>

      {reservada && pedido && (pedido.comprovante ? <ComprovanteEmConferencia nome={p.nome} tipo={pedido.tipo} /> : <Pagar pedido={pedido} inicio={c.inicio} nome={p.nome} />)}

      {!reservada && (
        <>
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
            <p className="mb-2 font-bold text-slate-900">Antes da consulta</p>
            <div className="space-y-2">
              {itens.map(({ chave, texto }) => (
                <button
                  key={chave}
                  type="button"
                  onClick={() => setCheck((x) => ({ ...x, [chave]: !x[chave] }))}
                  className="flex w-full items-start gap-3 rounded-xl p-2 text-left text-[0.95em] text-slate-700 hover:bg-slate-50"
                >
                  <Marca ativo={check[chave]} />
                  {texto}
                </button>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-2 px-2 text-xs text-slate-400">
              <Pill className="h-3.5 w-3.5" /> <Wifi className="h-3.5 w-3.5" /> <CheckCircle2 className="h-3.5 w-3.5" /> Ajuda o médico a atender mais rápido.
            </p>
          </Cartao>
        </>
      )}

      <Cartao>
        {remarcando ? (
          <>
            <p className="mb-3 font-bold text-slate-900">Escolha o novo horário</p>
            <SeletorHorario valor={novo} onChange={setNovo} />
            <div className="mt-4 flex gap-2">
              <Button
                className="h-12 flex-1 rounded-xl"
                disabled={!novo || ocupado}
                onClick={async () => {
                  if (novo && (await executar(() => acoes.remarcar(c.id, novo)))) {
                    setRemarcando(false);
                    setNovo(null);
                  }
                }}
              >
                Confirmar
              </Button>
              <Button variant="outline" className="h-12 rounded-xl" onClick={() => setRemarcando(false)}>
                Voltar
              </Button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            {!plantao && (
              <Button variant="outline" className="h-12 flex-1 rounded-xl" onClick={() => setRemarcando(true)}>
                Remarcar
              </Button>
            )}
            <Button
              variant="ghost"
              className={cn("h-12 rounded-xl text-slate-500", plantao && "flex-1")}
              disabled={ocupado}
              onClick={async () => {
                const pergunta = plantao
                  ? "Cancelar este pedido? Como você já pagou, fale com a secretária pelo WhatsApp sobre o reembolso."
                  : reservada
                    ? "Cancelar esta reserva?"
                    : "Cancelar esta consulta? Se já pagou, fale com a clínica sobre o reembolso.";
                if (window.confirm(pergunta)) {
                  if (await executar(() => acoes.cancelarConsulta(c.id))) nav(r("/consultas"));
                }
              }}
            >
              {plantao ? "Cancelar pedido" : reservada ? "Cancelar reserva" : "Cancelar consulta"}
            </Button>
          </div>
        )}
      </Cartao>
    </div>
  );
};
