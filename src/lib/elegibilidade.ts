/**
 * Regras do quiz (/quiz).
 *
 * O quiz não dispensa ninguém: toda resposta leva a agendar a consulta online
 * (decisão do Dr. Roberto, 20/12/2026). Quem marca sintoma novo ou piora
 * também agenda, mas vê antes o aviso de emergência (SAMU 192).
 *
 * Regra de remédios do Dr. Roberto (22/12/2026), que substitui a anterior:
 * - PODE, sempre com avaliação na consulta e sem prometer receita:
 *   antidepressivos e outros controlados de receita branca, e antibióticos.
 *   Antibiótico é avaliação de quadro novo, não renovação.
 * - NÃO PODE: receita azul (B) e amarela (A). Quem usa ainda pode agendar,
 *   com aviso antes do cadastro de que esses remédios não são prescritos.
 * Para receita branca (antidepressivo), o quiz pergunta sobre humor e
 * pensamentos de se machucar; se houver, mostra CVV 188 e SAMU 192 e leva
 * direto à equipe no WhatsApp, fora do fluxo comum.
 */

export type Resposta = string;

export type PerguntaId = "uso" | "tipo" | "humor" | "sintomas";

export type Pergunta = {
  id: PerguntaId;
  texto: string;
  dica?: string;
  opcoes: { valor: Resposta; rotulo: string }[];
};

export const PERGUNTAS: Record<PerguntaId, Pergunta> = {
  uso: {
    id: "uso",
    texto: "Você já toma o remédio de que precisa?",
    opcoes: [
      { valor: "ja_uso", rotulo: "Sim, já tomo e preciso renovar a receita" },
      { valor: "primeira_vez", rotulo: "Não, ainda não tomo. Preciso de uma consulta" },
    ],
  },
  tipo: {
    id: "tipo",
    texto: "Para que serve o seu remédio?",
    dica: "Receita azul ou amarela é a notificação colorida que fica retida na farmácia. Antidepressivos costumam usar receita branca em duas vias.",
    opcoes: [
      { valor: "pressao", rotulo: "Pressão alta" },
      { valor: "diabetes", rotulo: "Diabetes" },
      { valor: "colesterol", rotulo: "Colesterol" },
      { valor: "tireoide", rotulo: "Tireoide" },
      {
        valor: "receita_branca",
        rotulo: "Depressão, ansiedade ou outro remédio de receita branca em duas vias (como antidepressivos)",
      },
      { valor: "outro_continuo", rotulo: "Outro remédio de uso contínuo" },
      { valor: "antibiotico", rotulo: "Antibiótico ou remédio para infecção" },
      {
        valor: "azul_amarela",
        rotulo: "Remédio de receita azul ou amarela (como alguns calmantes, remédios para dormir ou para dor forte)",
      },
      { valor: "nao_sei", rotulo: "Não sei" },
    ],
  },
  humor: {
    id: "humor",
    texto: "Nas últimas semanas, como está o seu humor?",
    dica: "Essa pergunta ajuda o médico a cuidar de você com segurança.",
    opcoes: [
      { valor: "estavel", rotulo: "Estável, como de costume" },
      { valor: "piorou", rotulo: "Piorou, mas sem pensamentos de me machucar" },
      { valor: "risco", rotulo: "Tive pensamentos de me machucar ou de não querer viver" },
    ],
  },
  sintomas: {
    id: "sintomas",
    texto: "Você está com algum sintoma novo ou piora recente?",
    dica: "Por exemplo: dor no peito, falta de ar, desmaio, pressão ou glicemia muito alteradas.",
    opcoes: [
      { valor: "nao", rotulo: "Não, estou como sempre" },
      { valor: "sim", rotulo: "Sim" },
    ],
  },
};

export type Respostas = Partial<Record<PerguntaId, Resposta>>;

/** Sequência de perguntas para as respostas dadas até agora. */
export const sequencia = (r: Respostas): PerguntaId[] => {
  if (r.uso === "primeira_vez") return ["uso", "sintomas"];
  if (r.tipo === "receita_branca") return ["uso", "tipo", "humor", "sintomas"];
  return ["uso", "tipo", "sintomas"];
};

/** Próxima pergunta sem resposta, ou `null` quando o teste terminou. */
export const proximaPergunta = (r: Respostas): PerguntaId | null =>
  sequencia(r).find((id) => !r[id]) ?? null;

export type Resultado =
  | { tipo: "renovacao"; ressalva: boolean; humorPiorou?: boolean }
  | { tipo: "consulta_nova" }
  | { tipo: "antibiotico" }
  | { tipo: "duvida" }
  | { tipo: "fora_do_escopo" }
  | { tipo: "urgencia" }
  | { tipo: "apoio_imediato" };

/**
 * Resultado. `null` enquanto faltar resposta. Pensamento de se machucar
 * encerra o teste na hora, sem esperar as outras perguntas.
 */
export const avaliar = (r: Respostas): Resultado | null => {
  if (r.humor === "risco") return { tipo: "apoio_imediato" };
  if (proximaPergunta(r)) return null;
  if (r.sintomas === "sim") return { tipo: "urgencia" };
  if (r.uso === "primeira_vez") return { tipo: "consulta_nova" };
  if (r.tipo === "antibiotico") return { tipo: "antibiotico" };
  if (r.tipo === "azul_amarela") return { tipo: "fora_do_escopo" };
  if (r.tipo === "nao_sei") return { tipo: "duvida" };
  return {
    tipo: "renovacao",
    ressalva: r.tipo === "outro_continuo",
    ...(r.humor === "piorou" ? { humorPiorou: true } : {}),
  };
};

/**
 * Todo resultado segue para agendar a consulta, menos pensamento de se
 * machucar, que vai direto ao CVV 188, ao SAMU 192 e à equipe no WhatsApp.
 */
export const levaAoAgendamento = (r: Resultado) => r.tipo !== "apoio_imediato";

/** Resultado que mostra o aviso de emergência (SAMU 192) antes do agendamento. */
export const mostraAvisoEmergencia = (r: Resultado) => r.tipo === "urgencia";
