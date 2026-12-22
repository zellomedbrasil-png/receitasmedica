import { useEffect, useLayoutEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  aoMudarEmOutraAba,
  aoReabrirConsentimento,
  ehApp,
  iniciarConsentimento,
  lerConsentimento,
  salvarConsentimento,
  tagsCarregadas,
  type Consentimento,
} from "@/lib/consentimento";

/** Pede o consentimento antes de carregar as tags de medição e anúncio. */
const AvisoConsentimento = () => {
  const [aberto, setAberto] = useState(() => lerConsentimento() === null);

  const { pathname } = useLocation();
  const noApp = ehApp({ hostname: window.location.hostname, pathname });

  useLayoutEffect(() => {
    if (!noApp) iniciarConsentimento();
    // Veio do site sem recarregar, com as tags já na página: só reabrir as remove.
    else if (tagsCarregadas()) window.location.reload();
  }, [noApp]);

  useEffect(() => aoReabrirConsentimento(() => setAberto(true)), []);
  useEffect(() => aoMudarEmOutraAba(() => setAberto(false)), []);

  if (!aberto || noApp) return null;

  const responder = (valor: Consentimento) => {
    setAberto(false);
    salvarConsentimento(valor);
  };

  const botao =
    "flex-1 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:flex-none";

  return (
    <section
      aria-label="Consentimento de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-2xl border border-white/15 bg-[#161A20] p-5 font-sans text-white shadow-2xl shadow-black/60 sm:flex sm:items-center sm:gap-6"
    >
      <p className="text-sm leading-relaxed text-white/75">
        Podemos usar cookies de medição e anúncio, do Google e da Meta? Eles só são carregados se você
        aceitar, e o site funciona igual se você recusar.{" "}
        <a href="/privacidade" className="text-emerald-400 underline">
          Política de Privacidade
        </a>
      </p>
      <div className="mt-4 flex shrink-0 gap-3 sm:mt-0">
        <button type="button" onClick={() => responder("recusado")} className={botao}>
          Recusar
        </button>
        <button type="button" onClick={() => responder("aceito")} className={botao}>
          Aceitar
        </button>
      </div>
    </section>
  );
};

export default AvisoConsentimento;
