import type { Texto } from "./publicacoes";

/** Modelos com fonte. No banco entram pela migração, já na fila de aprovação. */
export const MODELOS: Texto[] = [
  {
    tema: "Saúde",
    capa: "pressao",
    titulo: "Como medir a pressão em casa",
    resumo: "Cinco minutos de descanso antes já fazem diferença no número que aparece no aparelho.",
    topicos: [
      "Descanse sentado por 5 minutos, com a bexiga vazia.",
      "Nos 30 minutos antes, evite café, cigarro, bebida alcoólica e exercício.",
      "Encoste as costas, descruze as pernas e apoie o braço na mesa, na altura do coração.",
      "Fique parado e sem conversar durante a medida.",
      "Espere 1 minuto e meça de novo. Anote os números com data e hora.",
    ],
    final: "Leve as anotações para a consulta. Não mude a dose do remédio por conta própria. Com dor no peito, falta de ar ou fraqueza de um lado do corpo, ligue 192 (SAMU).",
    fonte: { nome: "Sociedade Brasileira de Cardiologia, diretriz de medida da pressão em casa", url: "https://www.scielo.br/j/abc/a/TLqZC6DRBP6MV8RTxWVBqCM/?format=pdf&lang=pt" },
  },
  {
    tema: "Notícias",
    capa: "controlado",
    titulo: "Receita azul e amarela agora pode ser eletrônica",
    resumo: "Desde 30 de setembro de 2026, a Anvisa permite emitir essas receitas também por via eletrônica.",
    topicos: [
      "A receita em papel continua valendo.",
      "A versão eletrônica passa pelo SNCR, o sistema nacional que controla essas receitas.",
      "A farmácia pode conferir a numeração e registrar o uso da receita nesse sistema.",
    ],
    final: "A mudança é na forma de emitir. O remédio controlado continua dependendo da avaliação do médico.",
    fonte: { nome: "Anvisa, nova etapa do SNCR", url: "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/inicio-de-nova-etapa-do-sncr-o-que-muda-a-partir-de-30-de-setembro" },
  },
  {
    tema: "Medicamentos",
    capa: "guardar",
    titulo: "Banheiro e cozinha não são lugar de remédio",
    resumo: "Calor e umidade podem estragar o remédio antes do vencimento.",
    topicos: [
      "Prefira um armário no quarto ou na sala, longe do sol.",
      "Deixe na embalagem original, que mostra a validade.",
      "Só guarde na geladeira se a bula ou a embalagem pedir.",
      "Mantenha fora do alcance de crianças e animais.",
    ],
    fonte: { nome: "Conselho Federal de Farmácia", url: "https://site.cff.org.br/noticia/Noticias-gerais/17/10/2023/g1-fabio-porchat-gera-debate-nas-redes-sociais-medicamento-se-guarda-no-banheiro-ou-na-cozinha-" },
  },
  {
    tema: "Medicamentos",
    capa: "receita",
    titulo: "Confira se a receita digital é verdadeira",
    resumo: "O governo federal tem um site que confere a assinatura eletrônica do documento.",
    topicos: [
      "Entre em validar.iti.gov.br pelo celular ou computador.",
      "Leia o QR Code ou envie o PDF da receita.",
      "O site verifica quem assinou e se o arquivo foi alterado.",
    ],
    final: "Guarde o PDF original. Foto ou impressão não leva a assinatura eletrônica junto.",
    fonte: { nome: "Instituto Nacional de Tecnologia da Informação (ITI)", url: "https://www.gov.br/pt-br/servicos/realizar-validacao-de-assinaturas-eletronicas-validar" },
  },
  {
    tema: "Saúde",
    capa: "antibiotico",
    titulo: "Sobrou antibiótico? Não guarde para a próxima vez",
    resumo: "Usar sem avaliação ajuda as bactérias a ficarem mais resistentes.",
    topicos: [
      "Use só com receita, na dose, no horário e pelo tempo indicados.",
      "Melhorou antes do fim? Não pare sem falar com o médico.",
      "Antibiótico não trata gripe nem resfriado, que são causados por vírus.",
      "Não divida o remédio com outra pessoa.",
    ],
    fonte: { nome: "Ministério da Saúde, pela Agência Gov", url: "https://agenciagov.ebc.com.br/noticias/202511/ministerio-da-saude-alerta-para-a-conscientizacao-sobre-a-resistencia-aos-antimicrobianos" },
  },
  {
    tema: "Medicamentos",
    capa: "descarte",
    titulo: "Remédio vencido não vai no lixo nem no vaso",
    resumo: "Farmácias que participam da coleta recebem remédios vencidos ou que você não usa mais.",
    topicos: [
      "Separe o que venceu ou não usa mais, com a embalagem.",
      "Pergunte na farmácia perto de você se ela tem o coletor.",
      "Coloque no coletor de remédios vencidos ou em desuso.",
    ],
    final: "Agulhas e seringas não vão nesse coletor. Pergunte no posto de saúde como descartar.",
    fonte: { nome: "Decreto federal nº 10.388/2020", url: "https://planalto.gov.br/ccivil_03/_ato2019-2022/2020/Decreto/D10388.htm" },
  },
];
