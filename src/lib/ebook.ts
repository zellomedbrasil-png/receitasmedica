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

/**
 * Links de pagamento da Cakto, um por preço, porque cada oferta tem o seu valor.
 * Enquanto estiver vazio, a compra daquele período segue pelo WhatsApp.
 */
export const CHECKOUT = { lancamento: "", depois: "" };

export const linkCheckout = (lancamento: boolean) => (lancamento ? CHECKOUT.lancamento : CHECKOUT.depois);

export const comprarEbook = (lancamento: boolean) =>
  linkCheckout(lancamento) ||
  waLink(`Olá! Quero comprar o e-book O Código da Farmácia por R$ ${precoEbook(lancamento)}.`);

/** Como a pessoa recebe o e-book: muda junto com o link de pagamento. */
export const entregaEbook = (lancamento: boolean) =>
  linkCheckout(lancamento)
    ? {
        curta: "Acesso após a confirmação do pagamento",
        resposta: "O pagamento é feito pela Cakto, e o acesso ao e-book é liberado após a confirmação, via Pix ou cartão.",
      }
    : {
        curta: "Enviado pelo WhatsApp após o pagamento",
        resposta: "O e-book é enviado pelo WhatsApp após a confirmação do pagamento, via Pix ou cartão.",
      };
