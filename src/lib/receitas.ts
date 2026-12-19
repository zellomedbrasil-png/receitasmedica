/**
 * Dados compartilhados da LP nova (/v3) e do quiz (/quiz).
 *
 * Os campos marcados como PENDENTE aparecem na página entre colchetes até
 * serem preenchidos. Não publique na main com marcador visível.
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
 * Preencher com os dados reais. Enquanto estiver vazio, a página mostra o
 * marcador "[PENDENTE: ...]".
 */
export const EMPRESA = {
  razaoSocial: "",
  cnpj: "",
  registroCrm: "", // ex.: "CRM-CE nº 0000"
  diretorTecnico: "", // ex.: "Dr. Fulano de Tal, CRM-CE 00.000"
};

/** Endereço do Instagram da marca. Vazio esconde o link do rodapé. */
export const INSTAGRAM_URL = "";

/** Página da política de reembolso. Vazio mostra o marcador na FAQ. */
export const REEMBOLSO_URL = "";

export const pendente = (valor: string, rotulo: string) =>
  valor.trim() ? valor : `[PENDENTE: ${rotulo}]`;

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] };

/** Envia um evento ao Google Tag Manager (já instalado no index.html). */
export const track = (event: string, params: Record<string, unknown> = {}) => {
  if (typeof window === "undefined") return;
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
};
