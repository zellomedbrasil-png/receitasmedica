import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { acoes } from "./dados";

export const Cartao = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("rounded-2xl border border-slate-200 bg-white p-4 shadow-sm", className)}>{children}</div>
);

export const Selo = ({ children, cor = "cinza" }: { children: ReactNode; cor?: "verde" | "amarelo" | "vermelho" | "azul" | "cinza" }) => {
  const cores = {
    verde: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amarelo: "bg-amber-50 text-amber-700 ring-amber-200",
    vermelho: "bg-red-50 text-red-700 ring-red-200",
    azul: "bg-sky-50 text-sky-700 ring-sky-200",
    cinza: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", cores[cor])}>{children}</span>;
};

export const Titulo = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <div className="mb-4">
    <h1 className="text-xl font-bold text-slate-900">{children}</h1>
    {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
  </div>
);

export const AvisoDemo = ({ escuro = false }: { escuro?: boolean }) => (
  <div className={cn("flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 py-1.5 text-center text-[11px]", escuro ? "bg-amber-400/90 text-amber-950" : "bg-amber-100 text-amber-900")}>
    <span>Versão de demonstração: dados de exemplo, guardados só neste navegador. Receitas sem validade.</span>
    <button className="underline" onClick={() => acoes.restaurarExemplo()}>
      Restaurar exemplo
    </button>
  </div>
);

export const Rodape = () => (
  <p className="px-4 py-6 text-center text-[11px] leading-relaxed text-slate-400">
    Responsável técnico: Dr. Roberto Arcanjo, CRM-CE 26.155 · Clínica Dr. Roberto Arcanjo Ltda - ME, CNPJ 55.409.706/0001-01.
    <br />
    Teleconsulta conforme a Res. CFM 2.314/2022. Em emergência, ligue 192 (SAMU).
  </p>
);
