import { LpFooter, LpHeader } from "@/components/lp/LpShell";
import { reabrirConsentimento } from "@/lib/consentimento";
import { WA_RENOVAR } from "@/lib/receitas";
import { useSeo } from "@/lib/seo";

/*
 * Privacidade, Termos e Reembolso. O texto será enviado pelo Dr. Roberto.
 * Quando entrar: trocar o aviso de pendente pelo texto, tirar o noindex e
 * incluir as rotas em public/sitemap.xml.
 */
const PAGINAS = {
  privacidade: "Política de Privacidade",
  termos: "Termos de Uso",
  reembolso: "Política de Reembolso",
};

export default function Legal({ pagina }: { pagina: keyof typeof PAGINAS }) {
  const titulo = PAGINAS[pagina];
  useSeo({
    title: `${titulo} | receitas.site`,
    description: `${titulo} do receitas.site.`,
    canonical: `https://receitas.site/${pagina}`,
    noindex: true,
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1115] font-sans text-white antialiased">
      <LpHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 md:px-8 md:py-24">
        <h1 className="text-balance text-3xl font-extrabold tracking-tighter md:text-5xl">{titulo}</h1>
        <div className="mt-8 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-6 leading-relaxed text-amber-100">
          <p className="font-bold">[PENDENTE: texto da página]</p>
          <p className="mt-2 text-amber-100/80">
            Este documento está em elaboração. Enquanto isso, tire suas dúvidas{" "}
            <a href={WA_RENOVAR} target="_blank" rel="noopener noreferrer" className="underline">
              pelo WhatsApp
            </a>
            .
          </p>
        </div>

        {pagina === "privacidade" && (
          <section className="mt-12">
            <h2 className="text-xl font-bold">Cookies de medição e anúncio</h2>
            <p className="mt-3 leading-relaxed text-white/60">
              Só são carregados se você aceitar. Você pode mudar sua escolha quando quiser.
            </p>
            <button
              type="button"
              onClick={reabrirConsentimento}
              className="mt-5 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold transition-colors hover:bg-white/20"
            >
              Alterar minha escolha
            </button>
          </section>
        )}
      </main>
      <LpFooter />
    </div>
  );
}
