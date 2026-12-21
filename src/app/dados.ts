/**
 * Dados do app do paciente (/app) e do painel da equipe (/app/equipe).
 *
 * VERSÃO DE DEMONSTRAÇÃO: tudo fica no localStorage deste navegador, e os
 * dois lados (paciente e equipe) leem o mesmo armazenamento para o fluxo
 * completo poder ser testado num aparelho só. Na versão de produção este
 * arquivo é trocado por chamadas ao backend (banco, login, pagamento,
 * assinatura digital ICP-Brasil e agenda com Google Meet).
 */
import { useSyncExternalStore } from "react";

export type Medicamento = {
  id: string;
  nome: string; // ex.: "Losartana 50 mg"
  posologia: string; // ex.: "1 comprimido de manhã"
  condicao: string; // ex.: "Pressão alta"
};

export type Paciente = {
  id: string;
  nome: string;
  whatsapp: string;
  email: string;
  nascimento: string; // AAAA-MM-DD
  cpf: string;
  alergias: string;
  medicamentos: Medicamento[];
  consentimentoTelemedicina: boolean;
};

export type Receita = {
  id: string;
  pacienteId: string;
  emitidaEm: string; // ISO
  validadeDias: number;
  itens: { nome: string; posologia: string; quantidade: string }[];
  orientacoes: string;
  codigo: string; // código de verificação mostrado no documento
  pedidoId?: string;
};

export type StatusPedido =
  | "aguardando_agendamento"
  | "agendado"
  | "receita_emitida"
  | "nao_renovado"
  | "cancelado";

export type Triagem = {
  sintomaNovo: boolean;
  mudouDose: boolean;
  observacao: string;
};

export type Pedido = {
  id: string;
  pacienteId: string;
  criadoEm: string;
  tipo: "renovacao" | "consulta";
  medicamentoIds: string[];
  triagem: Triagem;
  preferenciaHorario: string;
  status: StatusPedido;
  consultaId?: string;
  receitaId?: string;
  motivoNaoRenovado?: string;
};

export type Consulta = {
  id: string;
  pacienteId: string;
  pedidoId: string;
  inicio: string; // ISO
  meetLink: string;
  status: "agendada" | "realizada" | "cancelada";
};

export type Mensagem = {
  id: string;
  pacienteId: string;
  de: "paciente" | "assistente" | "equipe";
  texto: string;
  em: string;
  acoes?: AcaoChat[];
};

export type AcaoChat = "renovar" | "consultas" | "assinatura" | "receitas" | "humano";

export type Pagamento = { id: string; em: string; valor: number; descricao: string; status: "pago" | "pendente" };

export type Assinatura = {
  pacienteId: string;
  plano: "mensal" | null;
  status: "ativa" | "cancelada" | "sem_plano";
  desde?: string;
  proximaCobranca?: string;
  cartaoFinal?: string;
  pagamentos: Pagamento[];
};

export type Estado = {
  versao: number;
  pacienteLogadoId: string | null;
  pacientes: Paciente[];
  receitas: Receita[];
  pedidos: Pedido[];
  consultas: Consulta[];
  mensagens: Mensagem[];
  assinaturas: Assinatura[];
};

/* ─── Regras de negócio que dependem do Dr. Roberto ─── */
export const PLANO = {
  nome: "Plano mensal",
  valor: 29,
  avulsa: 39,
  // PENDENTE: quantas renovações a assinatura cobre por mês/ano.
  renovacoesIncluidas: "a definir",
};

export const MEDICO = {
  nome: "Dr. Roberto Arcanjo",
  crm: "CRM-CE 26.155",
  empresa: "Clínica Dr. Roberto Arcanjo Ltda - ME",
  cnpj: "55.409.706/0001-01",
};

/* ─── Utilitários ─── */
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const diasAtras = (d: number, hora = 10) => {
  const x = new Date();
  x.setDate(x.getDate() - d);
  x.setHours(hora, 0, 0, 0);
  return x.toISOString();
};
const diasAFrente = (d: number, hora = 10) => diasAtras(-d, hora);

export const validadeAte = (r: Receita) => {
  const x = new Date(r.emitidaEm);
  x.setDate(x.getDate() + r.validadeDias);
  return x;
};

export const diasRestantes = (r: Receita) =>
  Math.ceil((validadeAte(r).getTime() - Date.now()) / 86_400_000);

export const situacaoReceita = (r: Receita): "valida" | "vencendo" | "vencida" => {
  const d = diasRestantes(r);
  if (d < 0) return "vencida";
  if (d <= 15) return "vencendo";
  return "valida";
};

/* ─── Dados de exemplo ─── */
const VERSAO = 1;

const seed = (): Estado => {
  const p1: Paciente = {
    id: "p1",
    nome: "Maria Aparecida Souza",
    whatsapp: "(85) 9 0000-0000",
    email: "maria.exemplo@email.com",
    nascimento: "1961-04-12",
    cpf: "000.000.000-00",
    alergias: "Dipirona",
    consentimentoTelemedicina: true,
    medicamentos: [
      { id: "m1", nome: "Losartana 50 mg", posologia: "1 comprimido de 12 em 12 horas", condicao: "Pressão alta" },
      { id: "m2", nome: "Metformina 850 mg", posologia: "1 comprimido após almoço e jantar", condicao: "Diabetes" },
      { id: "m3", nome: "Sinvastatina 20 mg", posologia: "1 comprimido à noite", condicao: "Colesterol" },
    ],
  };
  const p2: Paciente = {
    id: "p2",
    nome: "José Carlos Lima",
    whatsapp: "(85) 9 0000-0001",
    email: "jose.exemplo@email.com",
    nascimento: "1957-09-30",
    cpf: "000.000.000-01",
    alergias: "Nenhuma conhecida",
    consentimentoTelemedicina: true,
    medicamentos: [
      { id: "m4", nome: "Levotiroxina 75 mcg", posologia: "1 comprimido em jejum", condicao: "Tireoide" },
    ],
  };
  const p3: Paciente = {
    id: "p3",
    nome: "Ana Beatriz Rocha",
    whatsapp: "(85) 9 0000-0002",
    email: "ana.exemplo@email.com",
    nascimento: "1972-01-18",
    cpf: "000.000.000-02",
    alergias: "Nenhuma conhecida",
    consentimentoTelemedicina: true,
    medicamentos: [
      { id: "m5", nome: "Anlodipino 5 mg", posologia: "1 comprimido de manhã", condicao: "Pressão alta" },
    ],
  };

  const r1: Receita = {
    id: "r1",
    pacienteId: "p1",
    emitidaEm: diasAtras(170),
    validadeDias: 180,
    itens: p1.medicamentos.map((m) => ({ nome: m.nome, posologia: m.posologia, quantidade: "Uso contínuo" })),
    orientacoes: "Manter acompanhamento da pressão e da glicemia. Trazer exames na próxima consulta.",
    codigo: "RX-7Q4K-2M9A",
  };

  const pedidoP2: Pedido = {
    id: "ped_p2",
    pacienteId: "p2",
    criadoEm: diasAtras(0, 8),
    tipo: "renovacao",
    medicamentoIds: ["m4"],
    triagem: { sintomaNovo: false, mudouDose: false, observacao: "" },
    preferenciaHorario: "Manhã",
    status: "aguardando_agendamento",
  };
  const pedidoP3: Pedido = {
    id: "ped_p3",
    pacienteId: "p3",
    criadoEm: diasAtras(1, 15),
    tipo: "renovacao",
    medicamentoIds: ["m5"],
    triagem: { sintomaNovo: false, mudouDose: false, observacao: "Tenho medido a pressão em casa, fica em 13 por 8." },
    preferenciaHorario: "Tarde",
    status: "agendado",
    consultaId: "c_p3",
  };
  const cP3: Consulta = {
    id: "c_p3",
    pacienteId: "p3",
    pedidoId: "ped_p3",
    inicio: diasAFrente(0, 16),
    meetLink: "https://meet.google.com/",
    status: "agendada",
  };

  return {
    versao: VERSAO,
    pacienteLogadoId: null,
    pacientes: [p1, p2, p3],
    receitas: [r1],
    pedidos: [pedidoP2, pedidoP3],
    consultas: [cP3],
    mensagens: [
      {
        id: "msg1",
        pacienteId: "p1",
        de: "assistente",
        em: diasAtras(0, 9),
        texto:
          "Olá, Maria! Eu sou o assistente do receitas.site. Posso ajudar com a renovação da sua receita, com suas consultas e com a sua assinatura. Sua receita atual vence em poucos dias.",
        acoes: ["renovar", "receitas", "assinatura", "humano"],
      },
    ],
    assinaturas: [
      {
        pacienteId: "p1",
        plano: "mensal",
        status: "ativa",
        desde: diasAtras(95),
        proximaCobranca: diasAFrente(12),
        cartaoFinal: "4242",
        pagamentos: [0, 1, 2].map((i) => ({
          id: `pg${i}`,
          em: diasAtras(18 + i * 30),
          valor: PLANO.valor,
          descricao: "Plano mensal receitas.site",
          status: "pago" as const,
        })),
      },
      { pacienteId: "p2", plano: null, status: "sem_plano", pagamentos: [] },
      { pacienteId: "p3", plano: "mensal", status: "ativa", desde: diasAtras(40), proximaCobranca: diasAFrente(20), pagamentos: [] },
    ],
  };
};

/* ─── Armazenamento ─── */
const CHAVE = "receitas-app-demo";
let estado: Estado = carregar();
const ouvintes = new Set<() => void>();

function carregar(): Estado {
  if (typeof window === "undefined") return seed();
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (bruto) {
      const e = JSON.parse(bruto) as Estado;
      if (e.versao === VERSAO) return e;
    }
  } catch {
    /* dados corrompidos: volta ao exemplo */
  }
  return seed();
}

function salvar(novo: Estado) {
  estado = novo;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(novo));
  } catch {
    /* sem espaço ou modo privado: segue só em memória */
  }
  ouvintes.forEach((f) => f());
}

if (typeof window !== "undefined") {
  // Mantém as duas abas (paciente e equipe) sincronizadas.
  window.addEventListener("storage", (ev) => {
    if (ev.key === CHAVE) {
      estado = carregar();
      ouvintes.forEach((f) => f());
    }
  });
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};

export const useEstado = () => useSyncExternalStore(assinar, () => estado, () => estado);

const atualizar = (f: (e: Estado) => Estado) => salvar(f(estado));

/* ─── Ações ─── */
export const acoes = {
  restaurarExemplo: () => salvar(seed()),

  entrar: (pacienteId: string) => atualizar((e) => ({ ...e, pacienteLogadoId: pacienteId })),
  sair: () => atualizar((e) => ({ ...e, pacienteLogadoId: null })),

  atualizarPaciente: (p: Paciente) =>
    atualizar((e) => ({ ...e, pacientes: e.pacientes.map((x) => (x.id === p.id ? p : x)) })),

  criarPedido: (dados: Omit<Pedido, "id" | "criadoEm" | "status">) => {
    const pedido: Pedido = { ...dados, id: uid("ped"), criadoEm: new Date().toISOString(), status: "aguardando_agendamento" };
    atualizar((e) => ({
      ...e,
      pedidos: [pedido, ...e.pedidos],
      mensagens: [
        ...e.mensagens,
        {
          id: uid("msg"),
          pacienteId: dados.pacienteId,
          de: "assistente",
          em: new Date().toISOString(),
          texto:
            "Recebemos o seu pedido. A equipe vai marcar o horário da sua teleconsulta e o link do Google Meet aparece aqui e em Consultas. A decisão de renovar é do médico, durante a consulta.",
          acoes: ["consultas"],
        },
      ],
    }));
    return pedido;
  },

  cancelarPedido: (pedidoId: string) =>
    atualizar((e) => ({
      ...e,
      pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, status: "cancelado" } : p)),
      consultas: e.consultas.map((c) => (c.pedidoId === pedidoId ? { ...c, status: "cancelada" } : c)),
    })),

  agendar: (pedidoId: string, inicio: string, meetLink: string) =>
    atualizar((e) => {
      const pedido = e.pedidos.find((p) => p.id === pedidoId);
      if (!pedido) return e;
      const existente = pedido.consultaId ? e.consultas.find((c) => c.id === pedido.consultaId) : undefined;
      const consulta: Consulta = existente
        ? { ...existente, inicio, meetLink, status: "agendada" }
        : { id: uid("c"), pacienteId: pedido.pacienteId, pedidoId, inicio, meetLink, status: "agendada" };
      const quando = new Date(inicio).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      return {
        ...e,
        pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, status: "agendado", consultaId: consulta.id } : p)),
        consultas: existente ? e.consultas.map((c) => (c.id === consulta.id ? consulta : c)) : [...e.consultas, consulta],
        mensagens: [
          ...e.mensagens,
          {
            id: uid("msg"),
            pacienteId: pedido.pacienteId,
            de: "equipe",
            em: new Date().toISOString(),
            texto: `Sua teleconsulta está marcada para ${quando}. No horário, toque em "Entrar na consulta" na aba Consultas. Tenha em mãos a receita anterior ou a caixa dos remédios.`,
            acoes: ["consultas"],
          },
        ],
      };
    }),

  emitirReceita: (pedidoId: string, dados: Pick<Receita, "itens" | "orientacoes" | "validadeDias">) =>
    atualizar((e) => {
      const pedido = e.pedidos.find((p) => p.id === pedidoId);
      if (!pedido) return e;
      const receita: Receita = {
        id: uid("r"),
        pacienteId: pedido.pacienteId,
        emitidaEm: new Date().toISOString(),
        codigo: `RX-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        pedidoId,
        ...dados,
      };
      return {
        ...e,
        receitas: [receita, ...e.receitas],
        pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, status: "receita_emitida", receitaId: receita.id } : p)),
        consultas: e.consultas.map((c) => (c.id === pedido.consultaId ? { ...c, status: "realizada" } : c)),
        mensagens: [
          ...e.mensagens,
          {
            id: uid("msg"),
            pacienteId: pedido.pacienteId,
            de: "equipe",
            em: new Date().toISOString(),
            texto: "Sua nova receita já está disponível na aba Receitas, com código de verificação. Você pode baixar ou mostrar na farmácia pelo celular.",
            acoes: ["receitas"],
          },
        ],
      };
    }),

  naoRenovar: (pedidoId: string, motivo: string) =>
    atualizar((e) => {
      const pedido = e.pedidos.find((p) => p.id === pedidoId);
      if (!pedido) return e;
      return {
        ...e,
        pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, status: "nao_renovado", motivoNaoRenovado: motivo } : p)),
        consultas: e.consultas.map((c) => (c.id === pedido.consultaId ? { ...c, status: "realizada" } : c)),
        mensagens: [
          ...e.mensagens,
          { id: uid("msg"), pacienteId: pedido.pacienteId, de: "equipe", em: new Date().toISOString(), texto: `Orientação do médico após a consulta: ${motivo}` },
        ],
      };
    }),

  enviarMensagem: (pacienteId: string, de: Mensagem["de"], texto: string, acoesChat?: AcaoChat[]) =>
    atualizar((e) => ({
      ...e,
      mensagens: [...e.mensagens, { id: uid("msg"), pacienteId, de, texto, em: new Date().toISOString(), acoes: acoesChat }],
    })),

  assinarPlano: (pacienteId: string) =>
    atualizar((e) => ({
      ...e,
      assinaturas: e.assinaturas.map((a) =>
        a.pacienteId === pacienteId
          ? {
              ...a,
              plano: "mensal",
              status: "ativa",
              desde: new Date().toISOString(),
              proximaCobranca: diasAFrente(30),
              cartaoFinal: a.cartaoFinal ?? "1234",
              pagamentos: [
                { id: uid("pg"), em: new Date().toISOString(), valor: PLANO.valor, descricao: "Plano mensal receitas.site", status: "pago" },
                ...a.pagamentos,
              ],
            }
          : a,
      ),
    })),

  cancelarPlano: (pacienteId: string) =>
    atualizar((e) => ({
      ...e,
      assinaturas: e.assinaturas.map((a) => (a.pacienteId === pacienteId ? { ...a, status: "cancelada" } : a)),
    })),

  trocarCartao: (pacienteId: string, final: string) =>
    atualizar((e) => ({
      ...e,
      assinaturas: e.assinaturas.map((a) => (a.pacienteId === pacienteId ? { ...a, cartaoFinal: final } : a)),
    })),
};

/* ─── Formatação ─── */
export const dataCurta = (iso: string | Date) => new Date(iso).toLocaleDateString("pt-BR");
export const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const ROTULO_PEDIDO: Record<StatusPedido, string> = {
  aguardando_agendamento: "Aguardando horário",
  agendado: "Consulta marcada",
  receita_emitida: "Receita emitida",
  nao_renovado: "Não renovado",
  cancelado: "Cancelado",
};
