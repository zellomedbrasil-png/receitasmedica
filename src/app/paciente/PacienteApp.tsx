import { useEffect } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CalendarClock, FileText, Home, Loader2, MessageCircle, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { useEstado } from "../dados";
import { acoes } from "../acoes";
import { NO_SUBDOMINIO, r } from "../base";
import { AvisoDemo, Logo, Rodape } from "../ui";
import Entrar from "./Entrar";
import Inicio from "./Inicio";
import Renovar from "./Renovar";
import NovaConsulta from "./NovaConsulta";
import Assistente from "./Assistente";
import Assinatura from "./Assinatura";
import Perfil from "./Perfil";
import { Consultas, SalaEspera } from "./Consultas";
import Receitas from "./Receitas";
import { Ajuda, Notificacoes } from "./Extras";
import { Comunidade, ComunidadePublica, PublicacaoAberta } from "../comunidade/Comunidade";
import "../tema-site.css";

/** Liga o manifesto do app instalável e o ícone do iPhone só dentro do app. */
const usePwa = () => {
  useEffect(() => {
    const criados: HTMLElement[] = [];
    const add = (tag: string, attrs: Record<string, string>) => {
      const el = document.createElement(tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      document.head.appendChild(el);
      criados.push(el);
    };
    add("link", { rel: "manifest", href: NO_SUBDOMINIO ? "/app/app-sub.webmanifest" : "/app/app.webmanifest" });
    add("link", { rel: "apple-touch-icon", href: "/app/app-apple-180.png" });
    add("meta", { name: "theme-color", content: "#f8fafc" });
    add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-title", content: "Receitas" });
    return () => criados.forEach((el) => el.remove());
  }, []);
};

/** "Letra maior" aumenta a fonte base de todo o app. */
const useLetra = (grande: boolean) => {
  useEffect(() => {
    // Padrão já maior (Dr. Roberto, 31/12/2026: público de 50 a 65 anos); "Letra maior" aumenta mais.
    document.documentElement.style.fontSize = grande ? "20px" : "18px";
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [grande]);
};

const ABAS = [
  { para: r(), rotulo: "Início", icone: Home, fim: true },
  { para: r("/receitas"), rotulo: "Receitas", icone: FileText },
  { para: r("/assistente"), rotulo: "Chat", icone: MessageCircle },
  { para: r("/consultas"), rotulo: "Consultas", icone: CalendarClock },
  { para: r("/perfil"), rotulo: "Perfil", icone: User },
];

/** Visual do site oficial (fundo escuro e verde) enquanto o app está aberto. */
const useTemaSite = () => {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("tema-site");
    const cor = document.querySelector('meta[name="theme-color"]');
    const antes = cor?.getAttribute("content");
    cor?.setAttribute("content", "#0F1115");
    return () => {
      html.classList.remove("tema-site");
      if (antes) cor?.setAttribute("content", antes);
    };
  }, []);
};

const PacienteApp = () => {
  useSeo({
    title: "App do paciente | receitas.site",
    description: "Área do paciente do receitas.site: receitas, teleconsultas, assistente e assinatura.",
    canonical: "https://receitas.site/",
    noindex: true,
  });
  usePwa();
  useTemaSite();
  const e = useEstado();
  useLetra(e.letraGrande);
  const local = useLocation();
  const logado = e.pacientes.find((p) => p.id === e.pacienteLogadoId);
  const naoLidas = logado ? e.notificacoes.filter((n) => n.pacienteId === logado.id && !n.lida).length : 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [local.pathname]);

  // Reservas sem pagamento voltam a ficar livres depois de 2 horas.
  const comLogin = Boolean(logado);
  useEffect(() => {
    if (!comLogin) return;
    const expirar = () => void acoes.expirarReservas().catch(() => undefined);
    expirar();
    const t = setInterval(expirar, 60_000);
    return () => clearInterval(t);
  }, [comLogin]);

  if (e.carregando) {
    return (
      <div className="grid min-h-screen place-items-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" aria-label="Carregando" />
      </div>
    );
  }

  if (e.equipe && e.modo === "banco") {
    return (
      <div className="grid min-h-screen place-items-center bg-white px-6 text-center">
        <div>
          <Logo />
          <p className="mt-6 text-slate-600">Você está com o login da equipe ({e.equipe.nome}).</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button asChild>
              <Link to={r("/equipe")}>Abrir o painel</Link>
            </Button>
            <Button variant="outline" onClick={() => void acoes.sairEquipe()}>
              Sair
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!logado) {
    // A Comunidade abre sem login, para o link compartilhado funcionar.
    if (local.pathname.startsWith(r("/comunidade")))
      return (
        <Routes>
          <Route path="comunidade" element={<ComunidadePublica />} />
          <Route path="comunidade/:id" element={<ComunidadePublica aberta />} />
          <Route path="*" element={<Navigate to={r()} replace />} />
        </Routes>
      );
    return (
      <div className="min-h-screen bg-white font-sans">
        <AvisoDemo />
        <Entrar />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <div className="luz-ambiente pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden="true" />
      <div className="relative">
        <AvisoDemo />
      </div>
      <div className="relative mx-auto flex min-h-[calc(100dvh-24px)] max-w-md flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.07] bg-slate-50/85 px-5 py-2 backdrop-blur-xl print:hidden">
          <Link to={r()} aria-label="Início">
            <Logo pequeno />
          </Link>
          <Link
            to={r("/avisos")}
            aria-label={`Avisos${naoLidas ? `, ${naoLidas} novos` : ""}`}
            className="relative grid h-11 w-11 place-items-center rounded-full text-slate-600 transition active:bg-white/[0.06]"
          >
            <Bell className="h-5 w-5" />
            {naoLidas > 0 && (
              <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{naoLidas}</span>
            )}
          </Link>
        </header>

        <main className="flex-1 px-5 pb-28 pt-3">
          <AnimatePresence mode="wait">
            <motion.div key={local.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <Routes location={local}>
                <Route index element={<Inicio />} />
                <Route path="receitas" element={<Receitas />} />
                <Route path="renovar" element={<Renovar />} />
                <Route path="nova-consulta" element={<NovaConsulta />} />
                <Route path="consultas" element={<Consultas />} />
                <Route path="consultas/:id" element={<SalaEspera />} />
                <Route path="assistente" element={<Assistente />} />
                <Route path="assinatura" element={<Assinatura />} />
                <Route path="perfil" element={<Perfil />} />
                <Route path="avisos" element={<Notificacoes />} />
                <Route path="comunidade" element={<Comunidade />} />
                <Route path="comunidade/:id" element={<PublicacaoAberta />} />
                <Route path="ajuda" element={<Ajuda />} />
                <Route path="*" element={<Navigate to={r()} replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
          <Rodape />
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden">
          <div className="mx-auto grid max-w-md grid-cols-5">
            {ABAS.map(({ para, rotulo, icone: Icone, fim }) => (
              <NavLink
                key={para}
                to={para}
                end={fim}
                className={({ isActive }) => cn("relative flex h-[62px] flex-col items-center justify-center gap-1 text-xs max-[359px]:!text-[0.68rem] font-medium transition-colors", isActive ? "text-emerald-600" : "text-slate-400")}
              >
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="aba-ativa" className="fio-aba" transition={{ type: "spring", stiffness: 420, damping: 36 }} aria-hidden="true" />}
                    <Icone className="h-5 w-5" />
                    {rotulo}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default PacienteApp;
