import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Leaf, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { acoes } from "./acoes";
import { MODO_BANCO } from "./dados";
import { linkLegal } from "./base";

export const Cartao = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <div
    onClick={onClick}
    className={cn("rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] [.tema-site_&]:shadow-none", className)}
  >
    {children}
  </div>
);

export const Selo = ({ children, cor = "cinza" }: { children: ReactNode; cor?: "verde" | "amarelo" | "vermelho" | "azul" | "cinza" }) => {
  const cores = {
    verde: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amarelo: "bg-amber-50 text-amber-800 ring-amber-200",
    vermelho: "bg-red-50 text-red-700 ring-red-200",
    azul: "bg-sky-50 text-sky-700 ring-sky-200",
    cinza: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return <span className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1", cores[cor])}>{children}</span>;
};

/** Linha pequena em verde acima do título, como nas seções do site oficial. */
export const Sobretitulo = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("sobretitulo", className)}>{children}</p>;

/** Ícone na moldura do site: quadrado verde translúcido com borda fina. */
export const Moldura = ({ icone: Icone, className }: { icone: LucideIcon; className?: string }) => (
  <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600", className)} aria-hidden="true">
    <Icone className="h-5 w-5" />
  </span>
);

/** Cartão de destaque do site: filete verde no alto, luz no canto e ícone de traço fino ao fundo. */
export const Destaque = ({ icone: Icone, tom = "verde", children, className }: { icone: LucideIcon; tom?: "verde" | "ambar"; children: ReactNode; className?: string }) => {
  const ambar = tom === "ambar";
  return (
    <div className={cn("relative overflow-hidden rounded-3xl border", ambar ? "border-amber-400/30 bg-amber-400/[0.07]" : "border-emerald-500/30 bg-emerald-500/[0.07]", className)}>
      <div className={cn("h-[3px] w-full bg-gradient-to-r", ambar ? "from-amber-400 to-amber-400/20" : "from-[#10b981] to-[#10b981]/20")} aria-hidden="true" />
      <div className={cn("pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full blur-3xl", ambar ? "bg-amber-400/10" : "bg-[#10b981]/15")} aria-hidden="true" />
      <Icone className="pointer-events-none absolute -bottom-5 -right-5 h-36 w-36 -rotate-[15deg] text-white/[0.09]" strokeWidth={0.5} aria-hidden="true" />
      <div className="relative p-6">{children}</div>
    </div>
  );
};

export const Titulo = ({ children, sub, voltar, sobre }: { children: ReactNode; sub?: ReactNode; voltar?: string; sobre?: ReactNode }) => (
  <div className="mb-7 pt-3">
    {voltar && (
      <Link to={voltar} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Link>
    )}
    {sobre && <Sobretitulo className="mb-2">{sobre}</Sobretitulo>}
    <h1 className="titulo text-[1.9em] text-slate-900">{children}</h1>
    {sub && <p className="mt-3 text-[0.95em] leading-relaxed text-slate-500">{sub}</p>}
  </div>
);

export const AvisoDemo = ({ escuro = false }: { escuro?: boolean }) =>
  MODO_BANCO ? null : (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 px-3 py-1 text-center text-[11px] print:hidden",
        escuro ? "bg-amber-400 text-amber-950" : "bg-amber-100 text-amber-900",
      )}
    >
      <span>Demonstração: dados de exemplo, guardados só neste navegador.</span>
      <button className="font-semibold underline" onClick={() => acoes.restaurarExemplo()}>
        Restaurar exemplo
      </button>
    </div>
  );

export const Rodape = () => (
  <div className="px-4 py-6 text-center text-xs leading-relaxed text-slate-400 print:hidden">
    <p className="mb-2 flex justify-center gap-3 font-medium text-slate-500">
      <a href={linkLegal("termos")} target="_blank" rel="noreferrer" className="underline">
        Termos de uso
      </a>
      <a href={linkLegal("privacidade")} target="_blank" rel="noreferrer" className="underline">
        Privacidade
      </a>
      <a href={linkLegal("reembolso")} target="_blank" rel="noreferrer" className="underline">
        Reembolso
      </a>
    </p>
    <p>
      Clínica Dr. Roberto Arcanjo Ltda - ME, CNPJ 55.409.706/0001-01, CREMEC nº 6724. Diretor e responsável técnico: Dr. Roberto Arcanjo, CRM-CE 26.155. Contato: contato@receitas.site.
      <br />
      Teleconsulta conforme a Res. CFM 2.314/2022. Em emergência, ligue 192 (SAMU).
    </p>
  </div>
);

export const Opcao = ({ ativo, onClick, children, className }: { ativo: boolean; onClick: () => void; children: ReactNode; className?: string }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={ativo}
    className={cn(
      "min-h-[52px] rounded-2xl border px-4 py-3 text-left text-[0.95em] font-medium transition duration-200 active:scale-[0.99]",
      ativo ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-[0_0_0_1px_hsl(160,84%,39%)]" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300",
      className,
    )}
  >
    {children}
  </button>
);

export const Passos = ({ total, atual }: { total: number; atual: number }) => (
  <div className="mb-3 flex gap-1.5" aria-label={`Etapa ${atual + 1} de ${total}`}>
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} className={cn("h-[3px] flex-1 rounded-full transition-colors", i <= atual ? "bg-emerald-500" : "bg-slate-200")} />
    ))}
  </div>
);

export const Logo = ({ pequeno = false }: { pequeno?: boolean }) => (
  <span className="flex items-center gap-2">
    <span className={cn("grid place-items-center rounded-xl bg-[hsl(160,84%,39%)] text-[#0F1115]", pequeno ? "h-8 w-8" : "h-10 w-10")}>
      <Leaf className={pequeno ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
    </span>
    <span className={cn("font-bold tracking-tight text-slate-900", pequeno ? "text-base" : "text-xl")}>
      receitas<span className="text-[hsl(160,84%,39%)]">.site</span>
    </span>
  </span>
);

/** Caixinha de marcar desenhada (para usar dentro de botões). */
export const Marca = ({ ativo }: { ativo: boolean }) => (
  <span
    aria-hidden="true"
    className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2", ativo ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white")}
  >
    {ativo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
  </span>
);
