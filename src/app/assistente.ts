/**
 * Respostas automáticas do assistente do app.
 *
 * Hoje é um roteiro por palavras-chave: entende o pedido mais comum e leva o
 * paciente para a tela certa. Não dá orientação clínica. Tudo que não
 * reconhece vai para a equipe humana. Na produção, pode ser trocado por um
 * modelo de linguagem com as mesmas travas (sem conduta médica, emergência
 * sempre para o 192).
 */
import type { AcaoChat } from "./dados";
import { r } from "./base";
import { textoMencionaBloqueado } from "./regras";

export type Resposta = { texto: string; acoes?: AcaoChat[]; paraEquipe?: boolean };

const tem = (t: string, ...palavras: string[]) => palavras.some((p) => t.includes(p));

export const responder = (entrada: string): Resposta => {
  const t = entrada
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (tem(t, "dor no peito", "falta de ar", "desmai", "infarto", "avc", "derrame", "sangramento", "emergencia", "urgente")) {
    return {
      texto:
        "Isso pode ser uma emergência. Ligue agora para o SAMU (192) ou procure o pronto-socorro mais próximo. O app não faz atendimento de urgência.",
      paraEquipe: true,
    };
  }
  if (textoMencionaBloqueado(entrada)) {
    return {
      texto:
        "Pelo app não renovamos remédios de receita azul ou amarela, antidepressivos nem antibióticos. Para esses, procure o médico que acompanha o seu tratamento. Posso ajudar com os outros remédios de uso contínuo, como pressão, diabetes, colesterol e tireoide.",
      acoes: ["renovar", "humano"],
    };
  }
  if (tem(t, "renov", "receita venc", "nova receita", "acabou", "acabando")) {
    return {
      texto: "Vamos fazer o pedido de renovação. Você escolhe os remédios, responde 3 perguntas rápidas e a equipe marca a teleconsulta.",
      acoes: ["renovar"],
    };
  }
  if (tem(t, "receita", "baixar", "pdf", "farmacia", "qr")) {
    return { texto: "Suas receitas ficam na aba Receitas. Lá você baixa o documento ou mostra o código na farmácia.", acoes: ["receitas"] };
  }
  if (tem(t, "consulta", "horario", "meet", "link", "video", "chamada", "remarcar")) {
    return {
      texto: "Suas consultas e o link do Google Meet ficam na aba Consultas. Se precisar remarcar, me diga o melhor horário que eu passo para a equipe.",
      acoes: ["consultas", "humano"],
    };
  }
  if (tem(t, "assinatura", "plano", "cancelar", "cartao", "cobranca", "pagamento", "mensalidade", "boleto", "pix")) {
    return { texto: "Você vê e altera o seu plano, o cartão e os pagamentos na tela Assinatura.", acoes: ["assinatura"] };
  }
  if (tem(t, "atendente", "humano", "pessoa", "equipe", "falar com")) {
    return { texto: "Certo, passei a sua mensagem para a equipe. A resposta chega aqui mesmo, em horário comercial.", paraEquipe: true };
  }
  if (tem(t, "como funciona", "duvida", "ajuda", "preco", "quanto custa", "valor")) {
    return { texto: "Na tela Ajuda tem as perguntas mais comuns: como funciona, preços, farmácia e segurança dos dados.", acoes: ["ajuda", "humano"] };
  }
  if (tem(t, "oi", "ola", "bom dia", "boa tarde", "boa noite")) {
    return { texto: "Olá! Como posso ajudar?", acoes: ["renovar", "consultas", "assinatura", "humano"] };
  }
  return {
    texto: "Recebi a sua mensagem e passei para a equipe, que responde aqui em horário comercial. Se for sobre algo abaixo, já posso ajudar:",
    acoes: ["renovar", "receitas", "assinatura"],
    paraEquipe: true,
  };
};

export const ROTULO_ACAO: Record<AcaoChat, { rotulo: string; rota: string }> = {
  renovar: { rotulo: "Renovar receita", rota: r("/renovar") },
  consultas: { rotulo: "Minhas consultas", rota: r("/consultas") },
  assinatura: { rotulo: "Minha assinatura", rota: r("/assinatura") },
  receitas: { rotulo: "Minhas receitas", rota: r("/receitas") },
  ajuda: { rotulo: "Ajuda", rota: r("/ajuda") },
  humano: { rotulo: "Falar com a equipe", rota: "" },
};
