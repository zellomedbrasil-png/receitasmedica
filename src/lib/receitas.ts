/**
 * Dados compartilhados da LP nova (/v3) e do quiz (/quiz).
 *
 * Campo opcional vazio (registro da empresa no CRM, reembolso, Instagram)
 * simplesmente não aparece na página.
 */

export const WHATSAPP_NUMBER = "5585991275429";

export const waLink = (mensagem: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensagem)}`;

export const WA_RENOVAR = waLink("Olá! Gostaria de solicitar a renovação da minha receita.");
export const WA_AVULSA = waLink("Olá! Quero contratar a consulta avulsa de R$ 39.");
export const WA_ASSINATURA = waLink("Olá! Quero assinar o plano mensal de R$ 29.");

export const PRECO_AVULSA = "R$ 39,00";
export const PRECO_ASSINATURA = "R$ 29,00";

/** Regra fixa do site (CFM): toda página pública mostra o responsável técnico. */
export const RESPONSAVEL_TECNICO = "Dr. Roberto Arcanjo, CRM-CE 26.155";

/**
 * Identificação da empresa exigida pela Res. CFM 2.336/2023 (arts. 5º e 6º).
 * Dados informados pelo Dr. Roberto em 20/12/2026.
 */
export const EMPRESA = {
  razaoSocial: "Clínica Dr. Roberto Arcanjo Ltda - ME",
  cnpj: "55.409.706/0001-01",
  /** Número de inscrição da empresa no CRM, quando houver. Vazio esconde o campo. */
  registroCrm: "",
  diretorTecnico: RESPONSAVEL_TECNICO,
};

/** Endereço do Instagram da marca. Vazio esconde o link do rodapé. */
export const INSTAGRAM_URL = "";

/** Página da política de reembolso. Vazio: a FAQ mostra só o texto, sem link. */
export const REEMBOLSO_URL = "";

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] };

/** Envia um evento ao Google Tag Manager (já instalado no index.html). */
export const track = (event: string, params: Record<string, unknown> = {}) => {
  if (typeof window === "undefined") return;
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
};

/**
 * Checkout do agendamento feito pelo quiz.
 * ATENÇÃO: hoje o único link de pagamento do site é o da InfinitePay usado em
 * /pagamento ("Renovação de Receita", R$ 29,00). Trocar pelos links certos
 * quando existirem (consulta avulsa de R$ 39 e consulta nova).
 */
const CHECKOUT_INFINITEPAY = "https://pay.infinitepay.io/zellomed/VC1DLTItSQ-2Z2zPWDEXL-29,00";
export const CHECKOUT_RENOVACAO = CHECKOUT_INFINITEPAY;
export const CHECKOUT_CONSULTA_NOVA = CHECKOUT_INFINITEPAY;

/** Endpoint que recebe nome e telefone antes do checkout (api/lead.js). */
export const LEAD_ENDPOINT = "/api/lead";
