import { useSyncExternalStore } from "react";
import { MODO_BANCO } from "../dados";
import { URL_APP } from "../base";
import type { Capa } from "./Capas";

/**
 * Publicações da Comunidade (feed de saúde do app).
 *
 * Regras de conteúdo:
 * - só educação e notícia, com fonte; sem propaganda de remédio de receita ao público
 *   (RDC Anvisa 96/2008), sem marca, sem promessa de resultado e sem caso de paciente
 *   (Res. CFM 2.336/2023);
 * - `revisado: false` é modelo: aparece só na demonstração, com aviso. No modo banco
 *   só entra o que o Dr. Roberto revisou.
 */
export const TEMAS = ["Saúde", "Medicamentos", "Notícias"] as const;
export type Tema = (typeof TEMAS)[number];

export type Publicacao = {
  id: string;
  tema: Tema;
  capa: Capa;
  titulo: string;
  resumo: string;
  topicos: string[];
  final?: string;
  fonte: { nome: string; url: string };
  data: string; // AAAA-MM-DD
  revisado: boolean;
};

const TODAS: Publicacao[] = [
  {
    id: "medir-pressao-em-casa",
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
    fonte: { nome: "Sociedade Brasileira de Cardiologia, diretriz de medida da pressão em casa", url: "http://departamentos.cardiol.br/dha/revista/18-1/06-parte3.pdf" },
    data: "2026-12-31",
    revisado: false,
  },
  {
    id: "receita-azul-amarela-eletronica",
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
    data: "2026-12-31",
    revisado: false,
  },
  {
    id: "onde-guardar-os-remedios",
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
    data: "2026-12-31",
    revisado: false,
  },
  {
    id: "conferir-receita-digital",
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
    data: "2026-12-31",
    revisado: false,
  },
  {
    id: "sobrou-antibiotico",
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
    data: "2026-12-31",
    revisado: false,
  },
  {
    id: "descarte-de-remedios",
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
    data: "2026-12-31",
    revisado: false,
  },
];

export const PUBLICACOES = TODAS.filter((x) => x.revisado || !MODO_BANCO);

export const linkPublicacao = (id: string) => `${URL_APP}/comunidade/${id}`;

/* Publicações salvas: ficam só neste aparelho. */
const CHAVE = "receitas-comunidade-salvos";
const ler = (): string[] => {
  try {
    const v = JSON.parse(window.localStorage.getItem(CHAVE) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
let salvos = ler();
const ouvintes = new Set<() => void>();

export const useSalvos = () =>
  useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => salvos,
  );

export const alternarSalvo = (id: string) => {
  salvos = salvos.includes(id) ? salvos.filter((x) => x !== id) : [...salvos, id];
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(salvos));
  } catch {
    // sem espaço ou navegação privada: vale só até fechar
  }
  ouvintes.forEach((f) => f());
};
