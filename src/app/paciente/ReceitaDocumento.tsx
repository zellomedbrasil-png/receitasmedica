import { Link, useParams } from "react-router-dom";
import { ChevronRight, FileText, Printer, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MEDICO, dataCurta, diasRestantes, useEstado, validadeAte } from "../dados";
import { linkVerificacao, r } from "../base";
import { Cartao, QR, Titulo } from "../ui";
import { SituacaoSelo } from "./Inicio";


export const Receitas = () => {
  const e = useEstado();
  const lista = e.receitas.filter((x) => x.pacienteId === e.pacienteLogadoId);
  return (
    <div>
      <Titulo sub="Mostre na farmácia pelo celular ou imprima. Cada receita tem QR Code de verificação.">Receitas</Titulo>
      <div className="space-y-3">
        {lista.length === 0 && <Cartao className="text-center text-slate-500">Nenhuma receita ainda. Depois da teleconsulta, ela aparece aqui.</Cartao>}
        {lista.map((rx) => (
          <Link key={rx.id} to={r(`/receitas/${rx.id}`)} className="block">
            <Cartao className="flex items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900">{dataCurta(rx.emitidaEm)}</p>
                <p className="truncate text-sm text-slate-500">{rx.itens.map((i) => i.nome).join(" · ")}</p>
              </div>
              <SituacaoSelo dias={diasRestantes(rx)} />
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
            </Cartao>
          </Link>
        ))}
      </div>
    </div>
  );
};

/** Documento da receita, pronto para imprimir, compartilhar ou mostrar na farmácia. */
export const ReceitaDocumento = () => {
  const { id } = useParams();
  const e = useEstado();
  const rx = e.receitas.find((x) => x.id === id && x.pacienteId === e.pacienteLogadoId);
  if (!rx) return <p className="text-slate-500">Receita não encontrada.</p>;
  const p = e.pacientes.find((x) => x.id === rx.pacienteId)!;
  const link = linkVerificacao(rx.codigo);
  const textoEnvio = `Minha receita do receitas.site (${MEDICO.nome}, ${MEDICO.crm}). Código ${rx.codigo}. Verificar: ${link}`;

  const compartilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Minha receita", text: textoEnvio, url: link });
        return;
      } catch {
        /* cancelado: cai no WhatsApp */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(textoEnvio)}`, "_blank");
  };

  return (
    <div>
      <div className="print:hidden">
        <Titulo voltar={r("/receitas")}>Receita</Titulo>
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Button className="h-12 rounded-xl" onClick={compartilhar}>
            <Share2 className="h-4 w-4" /> Enviar
          </Button>
          <Button variant="outline" className="h-12 rounded-xl" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Baixar PDF
          </Button>
        </div>
      </div>

      <article className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-slate-800 shadow-sm print:rounded-none print:border-0 print:shadow-none">
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="-rotate-[30deg] select-none text-center text-4xl font-black uppercase text-red-500/10">Demonstração · sem validade</span>
        </div>

        <header className="border-b border-slate-200 pb-4">
          <p className="text-lg font-bold">{MEDICO.nome}</p>
          <p className="text-xs text-slate-500">
            {MEDICO.crm} · {MEDICO.empresa} · CNPJ {MEDICO.cnpj}
          </p>
          <p className="mt-2 text-xs font-bold uppercase tracking-widest text-emerald-700">Receituário · teleconsulta</p>
        </header>

        <section className="mt-4 text-sm">
          <p>
            <span className="text-slate-500">Paciente:</span> <strong>{p.nome}</strong>
          </p>
          <p>
            <span className="text-slate-500">CPF:</span> {p.cpf}
          </p>
        </section>

        <ol className="mt-5 space-y-4">
          {rx.itens.map((i, n) => (
            <li key={n}>
              <p className="font-bold">
                {n + 1}. {i.nome} <span className="font-normal text-slate-500">· {i.quantidade}</span>
              </p>
              <p className="text-slate-600">{i.posologia}</p>
            </li>
          ))}
        </ol>

        {rx.orientacoes && (
          <section className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <p className="mb-1 text-xs font-semibold uppercase text-slate-400">Orientações</p>
            {rx.orientacoes}
          </section>
        )}

        <footer className="mt-6 flex items-end justify-between gap-4 border-t border-slate-200 pt-4">
          <div className="text-xs leading-relaxed text-slate-500">
            <p>Emitida em {dataCurta(rx.emitidaEm)}</p>
            <p>
              Válida até <strong className="text-slate-700">{dataCurta(validadeAte(rx))}</strong>
            </p>
            <p className="mt-1">
              Código <span className="font-mono font-semibold text-slate-800">{rx.codigo}</span>
            </p>
            <p className="mt-1">Assinatura digital ICP-Brasil</p>
          </div>
          <QR texto={link} tamanho={104} className="rounded-lg" />
        </footer>
      </article>
      <p className="mt-3 text-center text-xs text-slate-400 print:hidden">A farmácia lê o QR Code para conferir a receita.</p>
    </div>
  );
};
