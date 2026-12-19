import { ReactNode } from "react";
import { Leaf, Instagram } from "lucide-react";
import {
  EMPRESA,
  INSTAGRAM_URL,
  RESPONSAVEL_TECNICO,
  pendente,
  track,
} from "@/lib/receitas";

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
    "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";
  const estilo =
    variant === "solid"
      ? "bg-emerald-600 text-white shadow-md hover:bg-emerald-700"
      : "border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50";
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

const Logo = () => (
  <a href="/" className="flex items-center gap-2" aria-label="receitas.site, página inicial">
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
      <Leaf className="h-4 w-4 text-white" aria-hidden="true" />
    </span>
    <span className="text-lg font-bold text-slate-900">receitas.site</span>
  </a>
);

export const LpHeader = ({ cta }: { cta?: ReactNode }) => (
  <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
    <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
      <Logo />
      {cta}
    </div>
  </header>
);

export const LpFooter = () => (
  <footer className="border-t border-slate-200 bg-slate-50 px-5 py-10 text-sm text-slate-600">
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Links do rodapé">
          <a href="/quiz" className="hover:text-emerald-700">
            Teste de elegibilidade
          </a>
          {INSTAGRAM_URL && (
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-emerald-700"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              Instagram
            </a>
          )}
        </nav>
      </div>

      <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed">
        <p>
          <strong>Responsável técnico:</strong> {RESPONSAVEL_TECNICO}
        </p>
        <p>
          <strong>Diretor técnico:</strong> {pendente(EMPRESA.diretorTecnico, "diretor técnico e CRM")}
        </p>
        <p>
          {pendente(EMPRESA.razaoSocial, "razão social")} · CNPJ {pendente(EMPRESA.cnpj, "CNPJ")} ·
          Inscrição no CRM {pendente(EMPRESA.registroCrm, "registro da empresa no CRM")}
        </p>
        <p className="pt-2">
          Atendimento por telemedicina conforme a Res. CFM 2.314/2022, exclusivo para avaliação de
          renovação de tratamentos contínuos já estabelecidos. Não substitui o acompanhamento médico
          regular nem o atendimento de urgência e emergência. Não renovamos medicamentos de controle
          especial nem antibióticos. Dados pessoais tratados conforme a LGPD (Lei 13.709/2018).
        </p>
      </div>

      <p className="text-xs text-slate-500">
        © {new Date().getFullYear()} receitas.site · Todos os direitos reservados
      </p>
    </div>
  </footer>
);
