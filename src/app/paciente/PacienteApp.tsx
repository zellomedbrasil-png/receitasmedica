import { useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  CalendarClock,
  ChevronRight,
  CreditCard,
  FileText,
  Home,
  LogOut,
  MessageCircle,
  RefreshCw,
  User,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  ROTULO_PEDIDO,
  acoes,
  dataCurta,
  dataHora,
  diasRestantes,
  situacaoReceita,
  useEstado,
  validadeAte,
} from "../dados";
import { AvisoDemo, Cartao, Rodape, Selo, Titulo } from "../ui";
import Renovar from "./Renovar";
import Assistente from "./Assistente";
import Assinatura from "./Assinatura";
import ReceitaDocumento from "./ReceitaDocumento";
import Perfil from "./Perfil";

/* ─── Entrada ─── */
const Entrar = () => {
  const [etapa, setEtapa] = useState<"telefone" | "codigo">("telefone");
  const [tel, setTel] = useState("");
  const [codigo, setCodigo] = useState("");
  return (
    <div className="flex min-h-[calc(100vh-28px)] flex-col justify-between bg-gradient-to-b from-emerald-50 to-white">
      <div className="mx-auto w-full max-w-sm px-6 pt-16">
        <div className="mb-8 flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-600 text-white">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-slate-900">receitas.site</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Sua receita, suas consultas e sua assinatura num lugar só.</h1>
        <p className="mt-2 text-sm text-slate-500">Entre com o WhatsApp cadastrado. Enviamos um código de acesso.</p>

        {etapa === "telefone" ? (
          <form
            className="mt-8 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setEtapa("codigo");
            }}
          >
            <label className="text-sm font-medium text-slate-700" htmlFor="tel">
              WhatsApp com DDD
            </label>
            <Input id="tel" inputMode="tel" placeholder="(85) 9 0000-0000" value={tel} onChange={(e) => setTel(e.target.value)} className="h-12 text-base" />
            <Button type="submit" className="h-12 w-full text-base">
              Receber código
            </Button>
          </form>
        ) : (
          <form
            className="mt-8 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              acoes.entrar("p1");
            }}
          >
            <label className="text-sm font-medium text-slate-700" htmlFor="cod">
              Código enviado para {tel || "o seu WhatsApp"}
            </label>
            <Input id="cod" inputMode="numeric" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value)} className="h-12 text-center text-lg tracking-[0.5em]" />
            <Button type="submit" className="h-12 w-full text-base">
              Entrar
            </Button>
            <p className="text-center text-xs text-slate-400">Na demonstração, qualquer código entra com a paciente de exemplo.</p>
          </form>
        )}
        <Link to="/app/equipe" className="mt-10 block text-center text-xs text-slate-400 underline">
          Acesso da equipe médica
        </Link>
      </div>
      <Rodape />
    </div>
  );
};

/* ─── Início ─── */
const Inicio = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const receitas = e.receitas.filter((r) => r.pacienteId === p.id);
  const atual = receitas[0];
  const pedidosAbertos = e.pedidos.filter((x) => x.pacienteId === p.id && ["aguardando_agendamento", "agendado"].includes(x.status));
  const proxima = e.consultas
    .filter((c) => c.pacienteId === p.id && c.status === "agendada")
    .sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  const ass = e.assinaturas.find((a) => a.pacienteId === p.id);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-slate-500">Olá,</p>
        <h1 className="text-2xl font-bold text-slate-900">{p.nome.split(" ")[0]}</h1>
      </div>

      {proxima && (
        <Cartao className="border-emerald-200 bg-emerald-600 text-white">
          <p className="text-xs uppercase tracking-wide text-emerald-100">Próxima teleconsulta</p>
          <p className="mt-1 text-lg font-semibold">{dataHora(proxima.inicio)}</p>
          <a href={proxima.meetLink} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-emerald-700">
            <Video className="h-4 w-4" /> Entrar no Google Meet
          </a>
        </Cartao>
      )}

      {atual ? (
        <Cartao>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Receita atual</p>
              <p className="mt-1 font-semibold text-slate-900">
                {situacaoReceita(atual) === "vencida" ? "Venceu em " : "Vale até "}
                {dataCurta(validadeAte(atual))}
              </p>
            </div>
            <SituacaoSelo dias={diasRestantes(atual)} />
          </div>
          <p className="mt-2 text-sm text-slate-500">{atual.itens.map((i) => i.nome).join(" · ")}</p>
          <div className="mt-3 flex gap-2">
            <Button variant="outline" size="sm" onClick={() => nav(`/app/receitas/${atual.id}`)}>
              Ver receita
            </Button>
            {situacaoReceita(atual) !== "valida" && pedidosAbertos.length === 0 && (
              <Button size="sm" onClick={() => nav("/app/renovar")}>
                Renovar agora
              </Button>
            )}
          </div>
        </Cartao>
      ) : (
        <Cartao>
          <p className="font-semibold text-slate-900">Você ainda não tem receita por aqui.</p>
          <p className="mt-1 text-sm text-slate-500">Faça o primeiro pedido e a equipe marca a sua teleconsulta.</p>
        </Cartao>
      )}

      {pedidosAbertos.map((ped) => (
        <Cartao key={ped.id}>
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-900">Pedido de renovação</p>
            <Selo cor={ped.status === "agendado" ? "verde" : "amarelo"}>{ROTULO_PEDIDO[ped.status]}</Selo>
          </div>
          <Etapas status={ped.status} />
        </Cartao>
      ))}

      <div className="grid grid-cols-2 gap-3">
        <Atalho icone={RefreshCw} titulo="Renovar receita" para="/app/renovar" destaque />
        <Atalho icone={MessageCircle} titulo="Falar com o assistente" para="/app/assistente" />
        <Atalho icone={CalendarClock} titulo="Consultas" para="/app/consultas" />
        <Atalho icone={CreditCard} titulo={ass?.status === "ativa" ? "Plano ativo" : "Assinar plano"} para="/app/assinatura" />
      </div>
    </div>
  );
};

const SituacaoSelo = ({ dias }: { dias: number }) =>
  dias < 0 ? <Selo cor="vermelho">Vencida</Selo> : dias <= 15 ? <Selo cor="amarelo">Vence em {dias} dias</Selo> : <Selo cor="verde">Válida</Selo>;

const Etapas = ({ status }: { status: string }) => {
  const passos = ["Pedido enviado", "Consulta marcada", "Teleconsulta", "Receita no app"];
  const atual = status === "aguardando_agendamento" ? 1 : status === "agendado" ? 2 : 4;
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1">
      {passos.map((t, i) => (
        <li key={t} className="text-center">
          <div className={cn("mx-auto h-1.5 rounded-full", i < atual ? "bg-emerald-500" : "bg-slate-200")} />
          <span className={cn("mt-1 block text-[10px] leading-tight", i < atual ? "text-slate-700" : "text-slate-400")}>{t}</span>
        </li>
      ))}
    </ol>
  );
};

const Atalho = ({ icone: Icone, titulo, para, destaque }: { icone: typeof Home; titulo: string; para: string; destaque?: boolean }) => (
  <Link
    to={para}
    className={cn(
      "flex flex-col gap-3 rounded-2xl border p-4 shadow-sm transition active:scale-[0.98]",
      destaque ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-800",
    )}
  >
    <Icone className="h-6 w-6" />
    <span className="text-sm font-semibold leading-tight">{titulo}</span>
  </Link>
);

/* ─── Receitas ─── */
const Receitas = () => {
  const e = useEstado();
  const lista = e.receitas.filter((r) => r.pacienteId === e.pacienteLogadoId);
  return (
    <div>
      <Titulo sub="Documento com assinatura digital e código de verificação para a farmácia.">Minhas receitas</Titulo>
      <div className="space-y-3">
        {lista.length === 0 && <p className="text-sm text-slate-500">Nenhuma receita ainda.</p>}
        {lista.map((r) => (
          <Link key={r.id} to={`/app/receitas/${r.id}`} className="block">
            <Cartao className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">Emitida em {dataCurta(r.emitidaEm)}</p>
                <p className="truncate text-sm text-slate-500">{r.itens.map((i) => i.nome).join(" · ")}</p>
              </div>
              <SituacaoSelo dias={diasRestantes(r)} />
              <ChevronRight className="h-4 w-4 text-slate-300" />
            </Cartao>
          </Link>
        ))}
      </div>
    </div>
  );
};

/* ─── Consultas ─── */
const Consultas = () => {
  const e = useEstado();
  const meus = e.pedidos.filter((p) => p.pacienteId === e.pacienteLogadoId);
  return (
    <div>
      <Titulo sub="Teleconsultas pelo Google Meet. O link aparece aqui quando a equipe marcar o horário.">Minhas consultas</Titulo>
      <div className="space-y-3">
        {meus.length === 0 && (
          <Cartao>
            <p className="text-sm text-slate-500">Nenhuma consulta ainda.</p>
            <Button asChild className="mt-3" size="sm">
              <Link to="/app/renovar">Pedir renovação</Link>
            </Button>
          </Cartao>
        )}
        {meus.map((ped) => {
          const c = e.consultas.find((x) => x.id === ped.consultaId);
          return (
            <Cartao key={ped.id}>
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">{ped.tipo === "renovacao" ? "Renovação de receita" : "Consulta"}</p>
                <Selo cor={ped.status === "receita_emitida" ? "verde" : ped.status === "agendado" ? "azul" : ped.status === "aguardando_agendamento" ? "amarelo" : "cinza"}>
                  {ROTULO_PEDIDO[ped.status]}
                </Selo>
              </div>
              <p className="mt-1 text-sm text-slate-500">Pedido em {dataCurta(ped.criadoEm)} · preferência: {ped.preferenciaHorario}</p>
              {c && c.status === "agendada" && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3">
                  <p className="text-sm font-semibold text-emerald-900">{dataHora(c.inicio)}</p>
                  <a href={c.meetLink} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">
                    <Video className="h-4 w-4" /> Entrar na consulta
                  </a>
                  <p className="mt-2 text-xs text-emerald-800">Abra pelo celular ou computador, com câmera e microfone. Tenha a caixa dos remédios por perto.</p>
                </div>
              )}
              {ped.status === "aguardando_agendamento" && <p className="mt-2 text-sm text-amber-700">A equipe vai marcar o horário e avisar você por aqui.</p>}
              {ped.status === "nao_renovado" && <p className="mt-2 text-sm text-slate-600">{ped.motivoNaoRenovado}</p>}
              {ped.receitaId && (
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to={`/app/receitas/${ped.receitaId}`}>Ver receita</Link>
                </Button>
              )}
              {["aguardando_agendamento", "agendado"].includes(ped.status) && (
                <button className="mt-3 block text-xs text-slate-400 underline" onClick={() => acoes.cancelarPedido(ped.id)}>
                  Cancelar pedido
                </button>
              )}
            </Cartao>
          );
        })}
      </div>
    </div>
  );
};

/* ─── Estrutura ─── */
const ABAS = [
  { para: "/app", rotulo: "Início", icone: Home, fim: true },
  { para: "/app/receitas", rotulo: "Receitas", icone: FileText },
  { para: "/app/assistente", rotulo: "Assistente", icone: MessageCircle },
  { para: "/app/consultas", rotulo: "Consultas", icone: CalendarClock },
  { para: "/app/perfil", rotulo: "Perfil", icone: User },
];

const PacienteApp = () => {
  useSeo({
    title: "App do paciente | receitas.site",
    description: "Área do paciente do receitas.site: receitas, teleconsultas, assistente e assinatura.",
    canonical: "https://receitas.site/",
    noindex: true,
  });
  const e = useEstado();
  const logado = e.pacientes.find((p) => p.id === e.pacienteLogadoId);

  if (!logado) {
    return (
      <div className="min-h-screen bg-white font-sans">
        <AvisoDemo />
        <Entrar />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <AvisoDemo />
      <div className="mx-auto flex min-h-[calc(100vh-28px)] max-w-md flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-slate-50/90 px-4 py-3 backdrop-blur">
          <Link to="/app" className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-600 text-white">
              <FileText className="h-4 w-4" />
            </div>
            <span className="font-bold text-slate-900">receitas.site</span>
          </Link>
          <button aria-label="Sair" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200" onClick={() => acoes.sair()}>
            <LogOut className="h-4 w-4" />
          </button>
        </header>

        <main className="flex-1 px-4 pb-28 pt-2">
          <Routes>
            <Route index element={<Inicio />} />
            <Route path="receitas" element={<Receitas />} />
            <Route path="receitas/:id" element={<ReceitaDocumento />} />
            <Route path="renovar" element={<Renovar />} />
            <Route path="consultas" element={<Consultas />} />
            <Route path="assistente" element={<Assistente />} />
            <Route path="assinatura" element={<Assinatura />} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
          <Rodape />
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur print:hidden">
          <div className="mx-auto grid max-w-md grid-cols-5">
            {ABAS.map(({ para, rotulo, icone: Icone, fim }) => (
              <NavLink
                key={para}
                to={para}
                end={fim}
                className={({ isActive }) => cn("flex flex-col items-center gap-1 py-2.5 text-[11px]", isActive ? "text-emerald-600" : "text-slate-400")}
              >
                <Icone className="h-5 w-5" />
                {rotulo}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default PacienteApp;
