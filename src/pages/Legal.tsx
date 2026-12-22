import type { ReactNode } from "react";
import { LpFooter, LpHeader } from "@/components/lp/LpShell";
import privacidade from "@/content/privacidade.md?raw";
import reembolso from "@/content/reembolso.md?raw";
import termos from "@/content/termos.md?raw";
import { reabrirConsentimento } from "@/lib/consentimento";
import { useSeo } from "@/lib/seo";

/*
 * Privacidade, Termos e Reembolso. O texto é do Dr. Roberto e fica em
 * src/content/*.md, palavra por palavra. Trechos entre [colchetes] estão
 * pendentes e aparecem destacados.
 *
 * Enquanto MINUTA for true, a página mostra o aviso de minuta e fica noindex.
 * Quando o Dr. Roberto aprovar: MINUTA = false e incluir as rotas em
 * public/sitemap.xml.
 */
const MINUTA = true;

const PAGINAS = {
  privacidade: { titulo: "Política de Privacidade", texto: privacidade },
  termos: { titulo: "Termos de Uso", texto: termos },
  reembolso: { titulo: "Política de Reembolso", texto: reembolso },
};

/** Destaca os trechos pendentes, escritos entre colchetes. */
const comPendencias = (texto: string): ReactNode[] =>
  texto.split(/(\[[^\]]+\])/).map((parte, i) =>
    parte.startsWith("[") ? (
      <mark key={i} className="rounded bg-amber-400/20 px-1 text-amber-200">
        {parte}
      </mark>
    ) : (
      parte
    ),
  );

const Tabela = ({ linhas }: { linhas: string[] }) => {
  const [cabecalho, ...corpo] = linhas.map((l) =>
    l
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim()),
  );
  return (
    <table className="w-full text-left text-sm">
      <thead className="hidden sm:table-header-group">
        <tr>
          {cabecalho.map((c) => (
            <th key={c} scope="col" className="border-b border-white/20 py-3 pr-4 font-bold text-white">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {corpo.map((celulas) => (
          <tr key={celulas[0]} className="block border-b border-white/10 py-3 sm:table-row sm:py-0">
            {celulas.map((c, i) => (
              <td key={cabecalho[i]} className="block py-1 align-top sm:table-cell sm:py-3 sm:pr-4">
                <span className="font-bold text-white sm:hidden">{cabecalho[i]}: </span>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

/** Formato aceito nos textos: "## título", "- item", "| tabela |" e parágrafos. */
const Bloco = ({ bloco }: { bloco: string }) => {
  const linhas = bloco.split("\n");
  if (bloco.startsWith("## ")) return <h2 className="pt-6 text-xl font-bold text-white">{bloco.slice(3)}</h2>;
  if (bloco.startsWith("| ")) return <Tabela linhas={linhas} />;
  if (bloco.startsWith("- "))
    return (
      <ul className="list-disc space-y-2 pl-5">
        {linhas.map((l) => (
          <li key={l}>{comPendencias(l.slice(2))}</li>
        ))}
      </ul>
    );
  return <p>{comPendencias(bloco)}</p>;
};

export default function Legal({ pagina }: { pagina: keyof typeof PAGINAS }) {
  const { titulo, texto } = PAGINAS[pagina];
  useSeo({
    title: `${titulo} | receitas.site`,
    description: `${titulo} do receitas.site.`,
    canonical: `https://receitas.site/${pagina}`,
    noindex: MINUTA,
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1115] font-sans text-white antialiased">
      <LpHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 md:px-8 md:py-24">
        <h1 className="text-balance text-3xl font-extrabold tracking-tighter md:text-5xl">{titulo}</h1>
        {MINUTA && (
          <p className="mt-8 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5 text-sm font-semibold text-amber-100">
            [PENDENTE: minuta em revisão, ainda sem validade]
          </p>
        )}
        <div className="mt-8 space-y-4 leading-relaxed text-white/70">
          {texto
            .trim()
            .split(/\r?\n\s*\r?\n/)
            .map((bloco) => (
              <Bloco key={bloco} bloco={bloco} />
            ))}
        </div>

        {pagina === "privacidade" && (
          <button
            type="button"
            onClick={reabrirConsentimento}
            className="mt-10 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold transition-colors hover:bg-white/20"
          >
            Alterar minha escolha de cookies
          </button>
        )}
      </main>
      <LpFooter />
    </div>
  );
}
