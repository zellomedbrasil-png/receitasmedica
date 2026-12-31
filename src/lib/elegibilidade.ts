/**
 * Regras do quiz de elegibilidade (/quiz).
 *
 * Fonte das regras fixas: CLAUDE.md do repositório (controle especial, de
 * receita branca, azul ou amarela, é avaliado na consulta; serviço só para tratamento contínuo já
 * estabelecido). A lista completa de elegibilidade ainda depende de decisão do
 * Dr. Roberto: para mudar o que entra ou sai, edite as opções e `avaliar`.
 */

export type Resposta = string;

export type Pergunta = {
  id: "uso" | "tipo" | "sintomas";
  texto: string;
  dica?: string;
  opcoes: { valor: Resposta; rotulo: string }[];
};

export const PERGUNTAS: Pergunta[] = [
  {
    id: "uso",
    texto: "Você já usa esse remédio, com receita de um médico que avaliou o seu caso?",
    opcoes: [
      { valor: "ja_uso", rotulo: "Sim, já uso e tenho ou tive receita" },
      { valor: "primeira_vez", rotulo: "Não, seria a primeira vez" },
    ],
  },
  {
    id: "tipo",
    texto: "Para que serve o remédio?",
    dica: "Se a caixa tem tarja preta ou a frase “só pode ser vendido com retenção da receita”, marque a opção de receita especial ou antibiótico.",
    opcoes: [
      { valor: "pressao", rotulo: "Pressão alta" },
      { valor: "diabetes", rotulo: "Diabetes" },
      { valor: "colesterol", rotulo: "Colesterol" },
      { valor: "tireoide", rotulo: "Tireoide" },
      { valor: "outro_continuo", rotulo: "Outro remédio de uso contínuo" },
      { valor: "antibiotico", rotulo: "Antibiótico ou remédio para infecção" },
      {
        valor: "controlado",
        rotulo:
          "Remédio de receita especial (amarela, azul ou branca em duas vias), como calmantes, remédios para dormir, alguns antidepressivos ou anticonvulsivantes",
      },
      { valor: "nao_sei", rotulo: "Não sei" },
    ],
  },
  {
    id: "sintomas",
    texto: "Você está com algum sintoma novo ou piora recente?",
    dica: "Por exemplo: dor no peito, falta de ar, desmaio, pressão ou glicemia muito alteradas.",
    opcoes: [
      { valor: "nao", rotulo: "Não, estou como sempre" },
      { valor: "sim", rotulo: "Sim" },
    ],
  },
];

export type Resultado =
  | { tipo: "provavel"; ressalva: boolean; controlado?: boolean }
  | { tipo: "nao_elegivel"; motivo: "antibiotico" | "inicio" }
  | { tipo: "urgencia" }
  | { tipo: "duvida" };

export type Respostas = Partial<Record<Pergunta["id"], Resposta>>;

/**
 * Avalia as respostas dadas até agora. Devolve `null` enquanto faltar
 * resposta e nenhuma das dadas já encerrar o teste.
 * Ordem de prioridade: urgência > não elegível > dúvida > provável.
 */
export const avaliar = (r: Respostas): Resultado | null => {
  if (r.sintomas === "sim") return { tipo: "urgencia" };
  if (r.tipo === "antibiotico") return { tipo: "nao_elegivel", motivo: "antibiotico" };
  if (r.uso === "primeira_vez") return { tipo: "nao_elegivel", motivo: "inicio" };
  if (!r.uso || !r.tipo || !r.sintomas) return null;
  if (r.tipo === "nao_sei") return { tipo: "duvida" };
  if (r.tipo === "controlado") return { tipo: "provavel", ressalva: false, controlado: true };

  return { tipo: "provavel", ressalva: r.tipo === "outro_continuo" };
};
