import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { acoes } from "./acoes";
import { MODO_BANCO } from "./dados";
import { linkLegal } from "./base";

export const Cartao = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <div
    onClick={onClick}
    className={cn("rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]", className)}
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

export const Titulo = ({ children, sub, voltar }: { children: ReactNode; sub?: ReactNode; voltar?: string }) => (
  <div className="mb-5">
    {voltar && (
      <Link to={voltar} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Link>
    )}
    <h1 className="text-[1.6em] font-bold leading-tight tracking-tight text-slate-900">{children}</h1>
    {sub && <p className="mt-1.5 text-[0.95em] leading-relaxed text-slate-500">{sub}</p>}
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
  <div className="px-4 py-6 text-center text-[11px] leading-relaxed text-slate-400 print:hidden">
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
      "min-h-[52px] rounded-2xl border-2 px-4 py-3 text-left text-[0.95em] font-semibold transition active:scale-[0.98]",
      ativo ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300",
      className,
    )}
  >
    {children}
  </button>
);

export const Passos = ({ total, atual }: { total: number; atual: number }) => (
  <div className="mb-5 flex gap-1.5" aria-label={`Etapa ${atual + 1} de ${total}`}>
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= atual ? "bg-emerald-500" : "bg-slate-200")} />
    ))}
  </div>
);

export const Logo = ({ pequeno = false }: { pequeno?: boolean }) => (
  <span className="flex items-center gap-2">
    <span className={cn("grid place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm", pequeno ? "h-8 w-8" : "h-11 w-11")}>
      <svg
        viewBox="0 0 24 24"
        className={pequeno ? "h-4 w-4" : "h-6 w-6"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M7 3h7l4 4v14H7z" />
        <path d="M10 12h5M12.5 9.5v5" />
      </svg>
    </span>
    <span className={cn("font-bold tracking-tight text-slate-900", pequeno ? "text-base" : "text-xl")}>receitas.site</span>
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
