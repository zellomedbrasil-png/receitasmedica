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
import { textoMencionaAntibiotico, textoMencionaBloqueado } from "./regras";

/** alerta: a equipe recebe um ALERTA na hora (risco de se machucar). */
export type Resposta = { texto: string; acoes?: AcaoChat[]; paraEquipe?: boolean; alerta?: boolean };

const tem = (t: string, ...palavras: string[]) => palavras.some((p) => t.includes(p));

export const responder = (entrada: string): Resposta => {
  const t = entrada
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (tem(t, "suicid", "me matar", "me machucar", "nao quero mais viver", "nao quero viver", "tirar minha vida", "tirar a minha vida", "acabar com tudo", "me cortar", "autolesao")) {
    return {
      texto:
        "Sinto muito que você esteja passando por isso, e obrigado por contar. Você não precisa enfrentar isso sozinho. Ligue agora para o CVV no 188 (24 horas, gratuito) ou fale pelo cvv.org.br. Se estiver em perigo agora, ligue 192 (SAMU) ou vá ao pronto-socorro. Já avisei a nossa equipe, que vai falar com você pelo WhatsApp.",
      paraEquipe: true,
      alerta: true,
    };
  }
  if (tem(t, "dor no peito", "falta de ar", "desmai", "infarto", "avc", "derrame", "sangramento", "emergencia", "urgente")) {
    return {
      texto: "Isso pode ser uma emergência. Ligue agora para o SAMU (192) ou procure o pronto-socorro mais próximo. O app não faz atendimento de urgência.",
      paraEquipe: true,
    };
  }
  if (textoMencionaBloqueado(entrada)) {
    return {
      texto:
        "Pelo app não renovamos remédios de receita azul ou amarela, como calmantes e alguns remédios para dormir. Para esses, procure o médico que acompanha o seu tratamento. Os outros remédios de uso contínuo, inclusive antidepressivos, podem ser avaliados na teleconsulta, sem garantia de receita.",
      acoes: ["renovar", "humano"],
    };
  }
  if (textoMencionaAntibiotico(entrada)) {
    return {
      texto:
        "Antibiótico não é renovação: é uma consulta nova, para avaliar o quadro, como uma infecção. Você conta os sintomas, reserva a teleconsulta e o médico decide o tratamento, sem garantia de receita. A consulta avulsa custa R$ 39.",
      acoes: ["quadro", "humano"],
    };
  }
  if (tem(t, "renov", "receita venc", "nova receita", "acabou", "acabando")) {
    return {
      texto:
        "Vamos fazer o pedido de renovação. Se você ainda não tem tratamento ou tem um quadro novo, peça uma consulta nova, também a R$ 39. Você escolhe os remédios, responde 3 perguntas rápidas e reserva o horário da teleconsulta. A consulta avulsa custa R$ 39, combinada com a clínica pelo WhatsApp.",
      acoes: ["renovar"],
    };
  }
  if (tem(t, "receita", "baixar", "pdf", "farmacia")) {
    return {
      texto:
        "A receita digital chega no seu WhatsApp ou e-mail, emitida pelo médico na Memed ou na Mevo. Na aba Receitas você vê cada envio e, quando houver, baixa a cópia em PDF.",
      acoes: ["receitas"],
    };
  }
  if (tem(t, "consulta", "horario", "meet", "link", "video", "chamada", "remarcar")) {
    return {
      texto: "Suas consultas ficam na aba Consultas, onde você também pode remarcar. O link do Google Meet chega pelo seu WhatsApp antes do horário.",
      acoes: ["consultas", "humano"],
    };
  }
  if (tem(t, "assinatura", "plano", "cancelar", "cartao", "cobranca", "pagamento", "mensalidade", "boleto", "pix")) {
    return {
      texto:
        "A consulta avulsa custa R$ 39. Depois de reservar o horário, o app abre o WhatsApp da clínica para combinar o pagamento (Pix ou cartão), e a consulta é confirmada quando a equipe recebe. O plano mensal de R$ 29 chega em breve.",
      acoes: ["consultas", "assinatura"],
    };
  }
  if (tem(t, "atendente", "humano", "pessoa", "equipe", "falar com")) {
    return { texto: "Certo, passei a sua mensagem para a equipe. A resposta chega aqui mesmo, de segunda a sexta, das 10h às 20h.", paraEquipe: true };
  }
  if (tem(t, "como funciona", "duvida", "ajuda", "preco", "quanto custa", "valor")) {
    return { texto: "Na tela Ajuda tem as perguntas mais comuns: como funciona, preço, pagamento, receita e segurança dos dados.", acoes: ["ajuda", "humano"] };
  }
  if (tem(t, "oi", "ola", "bom dia", "boa tarde", "boa noite")) {
    return { texto: "Olá! Como posso ajudar?", acoes: ["renovar", "consultas", "receitas", "humano"] };
  }
  return {
    texto: "Recebi a sua mensagem e passei para a equipe, que responde aqui de segunda a sexta, das 10h às 20h. Se for sobre algo abaixo, já posso ajudar:",
    acoes: ["renovar", "receitas", "assinatura"],
    paraEquipe: true,
  };
};

export const ROTULO_ACAO: Record<AcaoChat, { rotulo: string; rota: string }> = {
  renovar: { rotulo: "Renovar receita", rota: r("/renovar") },
  quadro: { rotulo: "Consulta nova", rota: r("/nova-consulta") },
  consultas: { rotulo: "Minhas consultas", rota: r("/consultas") },
  assinatura: { rotulo: "Pagamentos e plano", rota: r("/assinatura") },
  receitas: { rotulo: "Minhas receitas", rota: r("/receitas") },
  ajuda: { rotulo: "Ajuda", rota: r("/ajuda") },
  humano: { rotulo: "Falar com a equipe", rota: "" },
};
