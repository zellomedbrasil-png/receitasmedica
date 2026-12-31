import { useState } from "react";
import { cn } from "@/lib/utils";
import { diaSemana, hora, horariosLivres, partesFortaleza, quandoLongo, useEstado } from "../dados";

/** Escolha de dia e horário da teleconsulta, com os horários livres da agenda. */
const SeletorHorario = ({ valor, onChange }: { valor: string | null; onChange: (iso: string) => void }) => {
  const e = useEstado();
  const dias = horariosLivres(e);
  const [diaSel, setDiaSel] = useState(0);
  const idx = diaSel < dias.length ? diaSel : 0;
  const atual = dias[idx];

  if (dias.length === 0 || !atual) return <p className="text-sm text-slate-500">Sem horários livres nos próximos dias. Fale com a equipe pelo chat.</p>;

  const periodos = [
    { nome: "Manhã", filtro: (d: Date) => partesFortaleza(d).hora < 12 },
    { nome: "Tarde", filtro: (d: Date) => partesFortaleza(d).hora >= 12 && partesFortaleza(d).hora < 18 },
    { nome: "Noite", filtro: (d: Date) => partesFortaleza(d).hora >= 18 },
  ];

  const primeiro = dias[0].horarios[0];
  const primeiroIso = primeiro?.toISOString();

  return (
    <div>
      {primeiro && (
        <button
          type="button"
          onClick={() => {
            setDiaSel(0);
            onChange(primeiroIso!);
          }}
          className={cn(
            "mb-4 flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition",
            valor === primeiroIso ? "border-emerald-600 bg-emerald-50" : "border-slate-200 bg-white",
          )}
        >
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">Primeiro horário livre</span>
            <span className="block font-bold first-letter:uppercase text-slate-900">{quandoLongo(primeiroIso!)}</span>
          </span>
          <span className={cn("shrink-0 rounded-full px-3 py-1 text-sm font-semibold", valor === primeiroIso ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700")}>
            {valor === primeiroIso ? "Escolhido" : "Quero este"}
          </span>
        </button>
      )}
      <p className="mb-2 text-sm text-slate-500">Ou escolha outro dia e horário:</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {dias.map(({ dia }, i) => {
          const [sem, data] = diaSemana(dia).replace(".", "").split(", ");
          return (
            <button
              key={dia.toISOString()}
              type="button"
              onClick={() => setDiaSel(i)}
              className={cn(
                "flex min-w-[64px] flex-col items-center rounded-2xl border-2 px-3 py-2 transition",
                i === idx ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-700",
              )}
            >
              <span className="text-xs font-medium uppercase opacity-80">{sem}</span>
              <span className="text-base font-bold">{data}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-xs text-slate-400">Horário de Brasília.</p>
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
                      className={cn(
                        "h-11 rounded-xl border-2 text-sm font-semibold transition",
                        valor === iso ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-700",
                      )}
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
