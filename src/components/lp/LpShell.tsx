import { ReactNode } from "react";
import { motion } from "framer-motion";
import { Leaf, Instagram } from "lucide-react";
import { CONTATO_EMPRESA } from "@/lib/legal";
import {
  EMPRESA,
  INSTAGRAM_URL,
  RESPONSAVEL_TECNICO,
  track,
} from "@/lib/receitas";

/*
 * Visual da home atual (IndexV2): fundo #0F1115, verde esmeralda
 * hsl(160,84%,39%) = emerald-500, cartões de vidro e títulos extrabold.
 */

/** Revela o bloco ao rolar, como na home. */
export const Reveal = ({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 0.65, delay, ease: [0.25, 0.1, 0.25, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

/** Botão de ação padrão da LP nova e do quiz. */
export const CtaButton = ({
  href,
  children,
  local,
  variant = "solid",
  className = "",
}: {
  href: string;
  children: ReactNode;
  /** Nome do ponto da página, enviado ao GTM. */
  local: string;
  variant?: "solid" | "outline";
  className?: string;
}) => {
  const externo = href.startsWith("http");
  const base =
    "inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1115]";
  const estilo =
    variant === "solid"
      ? "bg-emerald-500 text-[#0F1115] shadow-[0_8px_32px_rgba(16,185,129,0.35)] hover:shadow-[0_8px_40px_rgba(16,185,129,0.5)]"
      : "border-[1.5px] border-emerald-500/45 bg-emerald-500/[0.06] text-emerald-500 hover:border-emerald-500/70 hover:bg-emerald-500/10 hover:shadow-[0_0_24px_rgba(16,185,129,0.18)]";
  return (
    <a
      href={href}
      {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={() => track("cta_click", { local, pagina: window.location.pathname })}
      className={`${base} ${estilo} ${className}`}
    >
      {children}
    </a>
  );
};

/** Rótulo pequeno acima dos títulos de seção. */
export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-500">{children}</p>
);

export const Logo = () => (
  <a href="/" className="group flex items-center gap-2.5" aria-label="receitas.site, página inicial">
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 transition-transform group-hover:scale-95">
      <Leaf className="h-4 w-4 text-[#0F1115]" aria-hidden="true" />
    </span>
    <span className="text-lg font-bold tracking-tight text-white">
      receitas<span className="text-emerald-500">.site</span>
    </span>
  </a>
);

export const LpHeader = ({ cta }: { cta?: ReactNode }) => (
  <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0F1115]/85 backdrop-blur-xl">
    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
      <Logo />
      {cta}
    </div>
  </header>
);

export const LpFooter = () => (
  <footer className="border-t border-white/[0.08] px-5 py-12 text-sm text-white/55 md:px-8">
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Links do rodapé">
          <a href="/quiz" className="transition-colors hover:text-white">
            Teste de elegibilidade
          </a>
          <a href="/privacidade" className="transition-colors hover:text-white">
            Privacidade
          </a>
          <a href="/termos" className="transition-colors hover:text-white">
            Termos
          </a>
          <a href="/reembolso" className="transition-colors hover:text-white">
            Reembolso
          </a>
          {INSTAGRAM_URL && (
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              Instagram
            </a>
          )}
        </nav>
      </div>

      <div
        className="space-y-1 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 text-xs leading-relaxed text-white/40"
        role="note"
        aria-label="Informações de conformidade médica e regulatória"
      >
        {EMPRESA.diretorTecnico === RESPONSAVEL_TECNICO ? (
          <p>
            <strong className="text-white/60">Responsável e diretor técnico:</strong> {RESPONSAVEL_TECNICO}
          </p>
        ) : (
          <>
            <p>
              <strong className="text-white/60">Responsável técnico:</strong> {RESPONSAVEL_TECNICO}
            </p>
            <p>
              <strong className="text-white/60">Diretor técnico:</strong> {EMPRESA.diretorTecnico}
            </p>
          </>
        )}
        <p>
          {EMPRESA.razaoSocial} · CNPJ {EMPRESA.cnpj}
          {EMPRESA.registroCrm && <> · Inscrição no CRM {EMPRESA.registroCrm}</>}
        </p>
        <p className="pt-2">
          Atendimento por telemedicina conforme a Res. CFM 2.314/2022. Não substitui o acompanhamento
          médico regular nem o atendimento de urgência e emergência. Medicamentos
          de receita azul (B) ou amarela (A) dependem da avaliação do médico, sem garantia de receita. Dados pessoais tratados conforme a LGPD (Lei 13.709/2018).
        </p>
      </div>

      <p className="text-xs text-white/40">{CONTATO_EMPRESA}</p>

      <p className="text-xs text-white/30">
        © {new Date().getFullYear()} receitas.site · Todos os direitos reservados
      </p>
    </div>
  </footer>
);
