/**
 * Consentimento para as tags de medição e anúncio (LGPD).
 *
 * O Google Tag Manager só é carregado depois do "Aceitar". Sem resposta ou
 * com "Recusar", nenhum contêiner é baixado.
 *
 * O app do paciente (/app e app.receitas.site) tem dados de saúde: nele as tags
 * nunca carregam, nem para quem aceitou no site, e o aviso não aparece.
 */

export const CONTEINERES_GTM = ["GTM-5QZF57J6", "GTM-TWLN2TMD"];

const CHAVE = "receitas-consentimento-medicao";
const EVENTO_REABRIR = "receitas:reabrir-consentimento";

export type Consentimento = "aceito" | "recusado";

type JanelaGtm = Window & { dataLayer?: Record<string, unknown>[] };

let carregado = false;

export const lerConsentimento = (): Consentimento | null => {
  try {
    const valor = localStorage.getItem(CHAVE);
    return valor === "aceito" || valor === "recusado" ? valor : null;
  } catch {
    return null;
  }
};

/** O endereço pertence ao app do paciente? O React Router não diferencia maiúsculas. */
export const ehApp = ({ hostname, pathname }: Pick<Location, "hostname" | "pathname">) =>
  hostname.toLowerCase().startsWith("app.") || /^\/app(\/|$)/i.test(pathname);

export const tagsCarregadas = () => carregado;

const carregarTags = () => {
  if (carregado || ehApp(window.location)) return;
  carregado = true;
  // Descarta o que a página registrou antes do aceite: não pode ser enviado depois.
  const dataLayer: Record<string, unknown>[] = [];
  (window as JanelaGtm).dataLayer = dataLayer;
  CONTEINERES_GTM.forEach((id) => {
    dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
    document.head.appendChild(script);
  });
};

/** Apaga os cookies que as tags do Google e da Meta gravam neste domínio. */
const apagarCookiesDeMedicao = () => {
  const dominio = window.location.hostname.split(".").slice(-2).join(".");
  document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((nome) => /^(_ga|_gid|_gcl|_fbp|_fbc)/.test(nome))
    .forEach((nome) => {
      const vencido = `${nome}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      document.cookie = vencido;
      document.cookie = `${vencido}; domain=.${dominio}`;
    });
};

/** Chamar ao abrir uma página do site: carrega as tags só para quem já aceitou. */
export const iniciarConsentimento = () => {
  if (lerConsentimento() === "aceito") carregarTags();
};

const aplicar = (valor: Consentimento) => {
  if (valor === "aceito") {
    carregarTags();
    return;
  }
  apagarCookiesDeMedicao();
  // Tag já carregada não descarrega: só uma nova abertura da página a remove.
  if (carregado) window.location.reload();
};

export const salvarConsentimento = (valor: Consentimento) => {
  try {
    localStorage.setItem(CHAVE, valor);
  } catch {
    // Sem armazenamento (navegação privada): a escolha vale só para esta página.
  }
  aplicar(valor);
};

/** Escolha feita em outra aba do site: vale também nesta. */
export const aoMudarEmOutraAba = (fn: () => void) => {
  const ouvir = (e: StorageEvent) => {
    const valor = lerConsentimento();
    if (e.key !== CHAVE || !valor) return;
    aplicar(valor);
    fn();
  };
  window.addEventListener("storage", ouvir);
  return () => {
    window.removeEventListener("storage", ouvir);
  };
};

export const reabrirConsentimento = () => window.dispatchEvent(new Event(EVENTO_REABRIR));

export const aoReabrirConsentimento = (fn: () => void) => {
  window.addEventListener(EVENTO_REABRIR, fn);
  return () => {
    window.removeEventListener(EVENTO_REABRIR, fn);
  };
};
