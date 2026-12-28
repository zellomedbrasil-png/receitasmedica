import { waLink } from "@/lib/receitas";

/**
 * Oferta de lançamento aprovada pelo Dr. Roberto em 22/12/2026: R$ 19 até
 * 31/12/2026 às 23h59 (Brasília) e R$ 97 depois. A página troca o preço
 * sozinha. Não prorrogar o prazo sem decisão dele: o contador é uma promessa.
 */
export const FIM_LANCAMENTO = new Date("2027-01-01T00:00:00-03:00").getTime();
export const PRECO_LANCAMENTO = 19;
export const PRECO_DEPOIS = 97;

export const emLancamento = (agora = Date.now()) => agora < FIM_LANCAMENTO;

export const precoEbook = (lancamento: boolean) => (lancamento ? PRECO_LANCAMENTO : PRECO_DEPOIS);

/** Compra pelo WhatsApp enquanto não houver link de pagamento. */
export const comprarEbook = (lancamento: boolean) =>
  waLink(`Olá! Quero comprar o e-book O Código da Farmácia por R$ ${precoEbook(lancamento)}.`);
