/**
 * Endereço do app.
 *
 * Em app.receitas.site o app abre na raiz (app.receitas.site/receitas).
 * No site principal e nas prévias da Vercel ele fica em /app
 * (receitas.site/app/receitas). Todas as rotas do app passam por `r()`.
 */
export const NO_SUBDOMINIO = typeof window !== "undefined" && window.location.hostname.startsWith("app.");

export const BASE = NO_SUBDOMINIO ? "" : "/app";

export const r = (caminho = "") => `${BASE}${caminho}` || "/";

/** Endereço público do app, usado em links compartilhados (WhatsApp, e-mail). */
export const URL_APP = typeof window !== "undefined" ? `${window.location.origin}${BASE}` : "https://app.receitas.site";

/**
 * Páginas legais do site principal (/termos, /privacidade, /reembolso).
 * No subdomínio app.receitas.site elas ficam no domínio do site.
 */
export const linkLegal = (pagina: "termos" | "privacidade" | "reembolso") => `${NO_SUBDOMINIO ? "https://receitas.site" : ""}/${pagina}`;
