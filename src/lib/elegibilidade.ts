/**
 * Regras do quiz (/quiz).
 *
 * O quiz não dispensa ninguém: toda resposta leva a agendar a consulta online
 * (decisão do Dr. Roberto, 20/12/2026). Quem marca sintoma novo ou piora
 * também agenda, mas vê antes o aviso de emergência (SAMU 192).
 *
 * Regras fixas do site (CLAUDE.md): não renovar controle especial nem
 * antibiótico. Quem usa esses remédios ainda pode agendar, mas a página avisa
 * antes do pagamento que eles não são prescritos no atendimento online.
 */

export type Resposta = string;

export type PerguntaId = "uso" | "tipo" | "sintomas";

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
export const sequencia = (r: Respostas): PerguntaId[] =>
  r.uso === "primeira_vez" ? ["uso", "sintomas"] : ["uso", "tipo", "sintomas"];

/** Próxima pergunta sem resposta, ou `null` quando o teste terminou. */
export const proximaPergunta = (r: Respostas): PerguntaId | null =>
  sequencia(r).find((id) => !r[id]) ?? null;

export type Resultado =
  | { tipo: "renovacao"; ressalva: boolean }
  | { tipo: "consulta_nova" }
  | { tipo: "duvida" }
  | { tipo: "fora_do_escopo"; motivo: "controlado" | "antibiotico" }
  | { tipo: "urgencia" };

/** Resultado final. `null` enquanto faltar resposta. */
export const avaliar = (r: Respostas): Resultado | null => {
  if (proximaPergunta(r)) return null;
  if (r.sintomas === "sim") return { tipo: "urgencia" };
  if (r.uso === "primeira_vez") return { tipo: "consulta_nova" };
  if (r.tipo === "controlado" || r.tipo === "antibiotico")
    return { tipo: "fora_do_escopo", motivo: r.tipo };
  if (r.tipo === "nao_sei") return { tipo: "duvida" };
  return { tipo: "renovacao", ressalva: r.tipo === "outro_continuo" };
};

/** Todo resultado segue para agendar a consulta. */
export const levaAoAgendamento = (_r: Resultado) => true;

/** Resultado que mostra o aviso de emergência (SAMU 192) antes do agendamento. */
export const mostraAvisoEmergencia = (r: Resultado) => r.tipo === "urgencia";
