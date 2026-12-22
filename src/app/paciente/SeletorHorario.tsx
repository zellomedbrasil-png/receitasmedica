import { useState } from "react";
import { cn } from "@/lib/utils";
import { diaSemana, hora, horariosLivres, useEstado } from "../dados";

/** Escolha de dia e horário da teleconsulta, com os horários livres da agenda. */
const SeletorHorario = ({ valor, onChange }: { valor: string | null; onChange: (iso: string) => void }) => {
  const e = useEstado();
  const dias = horariosLivres(e);
  const [diaSel, setDiaSel] = useState(0);
  const atual = dias[diaSel];

  if (dias.length === 0) return <p className="text-sm text-slate-500">Sem horários livres nos próximos dias. Fale com a equipe pelo chat.</p>;

  const periodos = [
    { nome: "Manhã", filtro: (d: Date) => d.getHours() < 12 },
    { nome: "Tarde", filtro: (d: Date) => d.getHours() >= 12 && d.getHours() < 18 },
    { nome: "Noite", filtro: (d: Date) => d.getHours() >= 18 },
  ];

  return (
    <div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {dias.map(({ dia }, i) => {
          const [sem, data] = diaSemana(dia).replace(".", "").split(", ");
          return (
            <button
              key={dia.toISOString()}
              type="button"
              onClick={() => setDiaSel(i)}
              className={cn("flex min-w-[64px] flex-col items-center rounded-2xl border-2 px-3 py-2 transition", i === diaSel ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-700")}
            >
              <span className="text-xs font-medium uppercase opacity-80">{sem}</span>
              <span className="text-base font-bold">{data}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 space-y-3">
        {periodos.map(({ nome, filtro }) => {
          const lista = atual.horarios.filter(filtro);
          if (!lista.length) return null;
          return (
            <div key={nome}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{nome}</p>
              <div className="grid grid-cols-4 gap-2">
                {lista.map((h) => {
                  const iso = h.toISOString();
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => onChange(iso)}
                      className={cn("h-11 rounded-xl border-2 text-sm font-semibold transition", valor === iso ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-700")}
                    >
                      {hora(h)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SeletorHorario;
