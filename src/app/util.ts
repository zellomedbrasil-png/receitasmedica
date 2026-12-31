import { toast } from "sonner";
import { soDigitos } from "./dados";

/** Mostra o erro de uma ação para a pessoa, em vez de falhar calado. */
export const avisarErro = (e: unknown) => toast.error(e instanceof Error ? e.message : "Não foi possível concluir. Tente de novo.");

export const mascaraTelefone = (v: string) => {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
};

/** "1h35" ou "20 min". */
export const prazoTexto = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`);
