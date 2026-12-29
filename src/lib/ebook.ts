import { waLink } from "@/lib/receitas";

/**
 * Oferta pedida pelo Dr. Roberto em 28/12/2026: R$ 49 por 24 horas, contadas da
 * primeira visita de cada pessoa, e R$ 97 depois. O início fica guardado no
 * navegador e nunca recomeça: o contador é uma promessa, e o preço precisa subir.
 */
export const PRECO_OFERTA = 49;
export const PRECO_DEPOIS = 97;
export const DURACAO_OFERTA = 24 * 60 * 60 * 1000;

const CHAVE = "receitas-ebook-primeira-visita";

/**
 * Quando a oferta desta pessoa termina. Na primeira visita, registra o início.
 * Sem onde guardar, devolve 0 (oferta encerrada), porque o contador recomeçaria
 * a cada visita.
 */
export const fimDaOferta = (agora = Date.now()): number => {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo !== null) {
      const inicio = Number(salvo);
      // Data inválida ou no futuro (relógio alterado) não dá prazo extra.
      return inicio > 0 && inicio <= agora ? inicio + DURACAO_OFERTA : 0;
    }
    localStorage.setItem(CHAVE, String(agora));
    return localStorage.getItem(CHAVE) === String(agora) ? agora + DURACAO_OFERTA : 0;
  } catch {
    return 0;
  }
};

export const precoEbook = (oferta: boolean) => (oferta ? PRECO_OFERTA : PRECO_DEPOIS);

/**
 * Links de pagamento da Cakto, um por preço, porque cada oferta tem o seu valor.
 * Enquanto estiver vazio, a compra daquele preço segue pelo WhatsApp.
 */
export const CHECKOUT = { oferta: "https://pay.cakto.com.br/daitrcn_1575236", depois: "" };

export const linkCheckout = (oferta: boolean) => (oferta ? CHECKOUT.oferta : CHECKOUT.depois);

export const comprarEbook = (oferta: boolean) =>
  linkCheckout(oferta) ||
  waLink(`Olá! Quero comprar o e-book O Código da Farmácia por R$ ${precoEbook(oferta)}.`);

/** Como a pessoa recebe o e-book: muda junto com o link de pagamento. */
export const entregaEbook = (oferta: boolean) =>
  linkCheckout(oferta)
    ? {
        curta: "Acesso após a confirmação do pagamento",
        resposta: "O pagamento é feito pela Cakto, e o acesso ao e-book é liberado após a confirmação, via Pix ou cartão.",
      }
    : {
        curta: "Enviado pelo WhatsApp após o pagamento",
        resposta: "O e-book é enviado pelo WhatsApp após a confirmação do pagamento, via Pix ou cartão.",
      };
