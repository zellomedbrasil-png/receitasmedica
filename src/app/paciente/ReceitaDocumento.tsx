import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MEDICO, dataCurta, useEstado, validadeAte } from "../dados";

/** Documento da receita, pronto para imprimir ou mostrar na farmácia. */
const ReceitaDocumento = () => {
  const { id } = useParams();
  const e = useEstado();
  const r = e.receitas.find((x) => x.id === id);
  if (!r) return <p className="text-sm text-slate-500">Receita não encontrada.</p>;
  const p = e.pacientes.find((x) => x.id === r.pacienteId)!;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between print:hidden">
        <Link to="/app/receitas" className="flex items-center gap-1 text-sm text-slate-500">
          <ArrowLeft className="h-4 w-4" /> Receitas
        </Link>
        <Button size="sm" variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Baixar / imprimir
        </Button>
      </div>

      <article className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-slate-800 shadow-sm">
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="-rotate-[30deg] select-none text-4xl font-black uppercase text-red-500/10">Demonstração · sem validade</span>
        </div>

        <header className="border-b border-slate-200 pb-3">
          <p className="text-base font-bold">{MEDICO.nome}</p>
          <p className="text-xs text-slate-500">
            {MEDICO.crm} · {MEDICO.empresa} · CNPJ {MEDICO.cnpj}
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Receituário · teleconsulta</p>
        </header>

        <section className="mt-3 text-sm">
          <p>
            <span className="text-slate-500">Paciente:</span> {p.nome}
          </p>
          <p>
            <span className="text-slate-500">CPF:</span> {p.cpf}
          </p>
        </section>

        <ol className="mt-4 space-y-3">
          {r.itens.map((i, n) => (
            <li key={n} className="text-sm">
              <p className="font-semibold">
                {n + 1}. {i.nome} <span className="font-normal text-slate-500">· {i.quantidade}</span>
              </p>
              <p className="text-slate-600">{i.posologia}</p>
            </li>
          ))}
        </ol>

        {r.orientacoes && (
          <section className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            <p className="text-xs font-semibold uppercase text-slate-400">Orientações</p>
            {r.orientacoes}
          </section>
        )}

        <footer className="mt-5 flex items-end justify-between gap-3 border-t border-slate-200 pt-3">
          <div className="text-xs text-slate-500">
            <p>Emitida em {dataCurta(r.emitidaEm)}</p>
            <p>Válida até {dataCurta(validadeAte(r))}</p>
            <p className="mt-1">
              Código: <span className="font-mono text-slate-800">{r.codigo}</span>
            </p>
            <p className="mt-1">Assinatura digital ICP-Brasil (integração pendente)</p>
          </div>
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg border border-dashed border-slate-300 text-slate-300">
            <QrCode className="h-10 w-10" />
          </div>
        </footer>
      </article>
    </div>
  );
};

export default ReceitaDocumento;
