import { waLink } from "@/lib/receitas";

/** Preço usado na mensagem de compra. Ao mudar, trocar também os valores escritos em Ebook.tsx. */
export const PRECO_EBOOK = 19;
export const PRECO_EBOOK_TEXTO = `R$ ${PRECO_EBOOK}`;

/**
 * Link de compra. Enquanto não houver checkout do e-book, a venda é pelo
 * WhatsApp, como os outros fechamentos do site. Ao trocar por um checkout,
 * rever em Ebook.tsx os textos que dizem que o pagamento e a entrega são pelo
 * WhatsApp.
 */
export const COMPRAR_EBOOK = waLink(`Olá! Quero comprar o e-book O Código da Farmácia por ${PRECO_EBOOK_TEXTO}.`);
