/**
 * Dados do app do paciente e do painel da equipe.
 *
 * VERSÃO DE DEMONSTRAÇÃO: tudo fica no localStorage deste navegador, e os
 * dois lados (paciente e equipe) leem o mesmo armazenamento para o fluxo
 * completo poder ser testado num aparelho só. A estrutura espelha as tabelas
 * de `supabase/schema.sql`: na produção, as `acoes` abaixo passam a chamar o
 * banco, sem mudar as telas.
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
  whatsapp: string; // só dígitos, com DDD
  email: string;
  nascimento: string; // AAAA-MM-DD
  cpf: string;
  alergias: string;
  medicamentos: Medicamento[];
  consentimentoTelemedicina: boolean;
  consentimentoEm?: string;
  lembreteWhatsapp: boolean;
  criadoEm: string;
};

export type ItemReceita = { nome: string; posologia: string; quantidade: string };

export type Receita = {
  id: string;
  pacienteId: string;
  emitidaEm: string; // ISO
  validadeDias: number;
  itens: ItemReceita[];
  orientacoes: string;
  codigo: string; // código de verificação mostrado no documento
  pedidoId?: string;
};

export type StatusPedido = "agendado" | "receita_emitida" | "nao_renovado" | "cancelado";

export type Triagem = {
  controladoOuAntibiotico: boolean;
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
  pagamento: "plano" | "avulsa";
  status: StatusPedido;
  consultaId: string;
  receitaId?: string;
  motivoNaoRenovado?: string;
};

export type Consulta = {
  id: string;
  pacienteId: string;
  pedidoId: string;
  inicio: string; // ISO
  meetLink: string; // vazio até a equipe liberar
  status: "agendada" | "realizada" | "cancelada";
};

export type AcaoChat = "renovar" | "consultas" | "assinatura" | "receitas" | "ajuda" | "humano";

export type Mensagem = {
  id: string;
  pacienteId: string;
  de: "paciente" | "assistente" | "equipe";
  texto: string;
  em: string;
  acoes?: AcaoChat[];
  lidaPelaEquipe?: boolean;
};

export type Notificacao = {
  id: string;
  pacienteId: string;
  titulo: string;
  texto: string;
  em: string;
  lida: boolean;
  rota?: string; // caminho dentro do app, sem a base
};

export type Pagamento = { id: string; em: string; valor: number; descricao: string; status: "pago" | "pendente"; metodo: "cartao" | "pix" };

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
  letraGrande: boolean;
  pacientes: Paciente[];
  receitas: Receita[];
  pedidos: Pedido[];
  consultas: Consulta[];
  mensagens: Mensagem[];
  notificacoes: Notificacao[];
  assinaturas: Assinatura[];
  bloqueios: string[]; // horários que o médico fechou (ISO)
};

/* ─── Regras de negócio que dependem do Dr. Roberto ─── */
export const PLANO = {
  nome: "Plano mensal",
  valor: 29,
  avulsa: 39,
  // Regra do Dr. Roberto (22/12/2026): 1 teleconsulta de renovação por mês,
  // com todos os remédios contínuos elegíveis na mesma consulta.
  consultasPorMes: 1,
  renovacoesIncluidas: "1 teleconsulta de renovação por mês, com todos os seus remédios contínuos elegíveis",
};

export const MEDICO = {
  nome: "Dr. Roberto Arcanjo",
  crm: "CRM-CE 26.155",
  empresa: "Clínica Dr. Roberto Arcanjo Ltda - ME",
  cnpj: "55.409.706/0001-01",
};

/**
 * Horários de teleconsulta. Regra do Dr. Roberto (22/12/2026): segunda a
 * sexta, das 10h às 20h (última consulta às 19h30). O paciente só vê os
 * horários que o médico deixou abertos (`Estado.bloqueios` guarda os fechados).
 */
export const AGENDA = {
  diasAFrente: 10,
  diasDaSemana: [1, 2, 3, 4, 5], // 0 = domingo
  horas: Array.from({ length: 20 }, (_, i) => `${String(10 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`),
  antecedenciaMinutos: 60,
  // Feriados nacionais fixos (MM-DD). Feriados móveis e locais: o médico fecha o dia no painel.
  feriados: ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"],
};

/** Todos os horários da grade nos próximos dias (abertos ou não). */
export const gradeAgenda = () => {
  const dias: { dia: Date; horarios: Date[] }[] = [];
  for (let i = 0; i <= AGENDA.diasAFrente; i++) {
    const dia = new Date();
    dia.setDate(dia.getDate() + i);
    dia.setHours(0, 0, 0, 0);
    if (!AGENDA.diasDaSemana.includes(dia.getDay())) continue;
    const mmdd = `${String(dia.getMonth() + 1).padStart(2, "0")}-${String(dia.getDate()).padStart(2, "0")}`;
    if (AGENDA.feriados.includes(mmdd)) continue;
    const horarios = AGENDA.horas.map((h) => {
      const [hh, mm] = h.split(":").map(Number);
      const d = new Date(dia);
      d.setHours(hh, mm, 0, 0);
      return d;
    });
    dias.push({ dia, horarios });
  }
  return dias;
};

/* ─── Utilitários ─── */
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const agora = () => new Date().toISOString();
const diasAtras = (d: number, hora = 10, min = 0) => {
  const x = new Date();
  x.setDate(x.getDate() - d);
  x.setHours(hora, min, 0, 0);
  return x.toISOString();
};
const diasAFrente = (d: number, hora = 10, min = 0) => diasAtras(-d, hora, min);
export const soDigitos = (s: string) => s.replace(/\D/g, "");

export const validadeAte = (r: Receita) => {
  const x = new Date(r.emitidaEm);
  x.setDate(x.getDate() + r.validadeDias);
  return x;
};

export const diasRestantes = (r: Receita) => Math.ceil((validadeAte(r).getTime() - Date.now()) / 86_400_000);

export const situacaoReceita = (r: Receita): "valida" | "vencendo" | "vencida" => {
  const d = diasRestantes(r);
  if (d < 0) return "vencida";
  if (d <= 15) return "vencendo";
  return "valida";
};

const gerarCodigo = () => {
  const bloco = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RX-${bloco()}-${bloco()}`;
};

/** Horários livres nos próximos dias, agrupados por dia. */
export const horariosLivres = (e: Estado) => {
  const ocupados = new Set(e.consultas.filter((c) => c.status === "agendada").map((c) => new Date(c.inicio).getTime()));
  const fechados = new Set(e.bloqueios.map((b) => new Date(b).getTime()));
  const limite = Date.now() + AGENDA.antecedenciaMinutos * 60_000;
  return gradeAgenda()
    .map(({ dia, horarios }) => ({ dia, horarios: horarios.filter((d) => d.getTime() > limite && !ocupados.has(d.getTime()) && !fechados.has(d.getTime())) }))
    .filter((d) => d.horarios.length > 0);
};

/** Teleconsultas do plano já usadas no mês do horário escolhido (sem contar canceladas). */
export const consultasDoPlanoNoMes = (e: Estado, pacienteId: string, referencia: string | Date = new Date()) => {
  const ref = new Date(referencia);
  return e.pedidos.filter((p) => {
    if (p.pacienteId !== pacienteId || p.pagamento !== "plano" || p.status === "cancelado") return false;
    const c = e.consultas.find((x) => x.id === p.consultaId);
    const d = new Date(c?.inicio ?? p.criadoEm);
    return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear();
  }).length;
};

/* ─── Dados de exemplo ─── */
const VERSAO = 3;

const seed = (): Estado => {
  const p1: Paciente = {
    id: "p1",
    nome: "Maria Aparecida Souza",
    whatsapp: "85900000000",
    email: "maria.exemplo@email.com",
    nascimento: "1961-04-12",
    cpf: "000.000.000-00",
    alergias: "Dipirona",
    consentimentoTelemedicina: true,
    consentimentoEm: diasAtras(180),
    lembreteWhatsapp: true,
    criadoEm: diasAtras(180),
    medicamentos: [
      { id: "m1", nome: "Losartana 50 mg", posologia: "1 comprimido de 12 em 12 horas", condicao: "Pressão alta" },
      { id: "m2", nome: "Metformina 850 mg", posologia: "1 comprimido após almoço e jantar", condicao: "Diabetes" },
      { id: "m3", nome: "Sinvastatina 20 mg", posologia: "1 comprimido à noite", condicao: "Colesterol" },
    ],
  };
  const p2: Paciente = {
    id: "p2",
    nome: "José Carlos Lima",
    whatsapp: "85900000001",
    email: "jose.exemplo@email.com",
    nascimento: "1957-09-30",
    cpf: "000.000.000-01",
    alergias: "Nenhuma conhecida",
    consentimentoTelemedicina: true,
    lembreteWhatsapp: true,
    criadoEm: diasAtras(2),
    medicamentos: [{ id: "m4", nome: "Levotiroxina 75 mcg", posologia: "1 comprimido em jejum", condicao: "Tireoide" }],
  };
  const p3: Paciente = {
    id: "p3",
    nome: "Ana Beatriz Rocha",
    whatsapp: "85900000002",
    email: "ana.exemplo@email.com",
    nascimento: "1972-01-18",
    cpf: "000.000.000-02",
    alergias: "Nenhuma conhecida",
    consentimentoTelemedicina: true,
    lembreteWhatsapp: false,
    criadoEm: diasAtras(40),
    medicamentos: [{ id: "m5", nome: "Anlodipino 5 mg", posologia: "1 comprimido de manhã", condicao: "Pressão alta" }],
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
  const r0: Receita = {
    id: "r0",
    pacienteId: "p1",
    emitidaEm: diasAtras(350),
    validadeDias: 180,
    itens: p1.medicamentos.slice(0, 2).map((m) => ({ nome: m.nome, posologia: m.posologia, quantidade: "Uso contínuo" })),
    orientacoes: "",
    codigo: "RX-3H8D-K1PZ",
  };

  // Próximo dia útil (seg a sex) a partir de amanhã, para os exemplos caírem na agenda.
  const util = (n: number) => {
    let d = 0;
    let conta = 0;
    while (conta < n) {
      d++;
      const x = new Date();
      x.setDate(x.getDate() + d);
      if (AGENDA.diasDaSemana.includes(x.getDay())) conta++;
    }
    return d;
  };
  const semTriagem: Triagem = { controladoOuAntibiotico: false, sintomaNovo: false, mudouDose: false, observacao: "" };

  return {
    versao: VERSAO,
    pacienteLogadoId: null,
    letraGrande: false,
    pacientes: [p1, p2, p3],
    receitas: [r1, r0],
    pedidos: [
      { id: "ped_p2", pacienteId: "p2", criadoEm: diasAtras(0, 8), tipo: "renovacao", medicamentoIds: ["m4"], triagem: semTriagem, pagamento: "avulsa", status: "agendado", consultaId: "c_p2" },
      {
        id: "ped_p3",
        pacienteId: "p3",
        criadoEm: diasAtras(1, 15),
        tipo: "renovacao",
        medicamentoIds: ["m5"],
        triagem: { ...semTriagem, observacao: "Tenho medido a pressão em casa, fica em 13 por 8." },
        pagamento: "plano",
        status: "agendado",
        consultaId: "c_p3",
      },
    ],
    consultas: [
      { id: "c_p2", pacienteId: "p2", pedidoId: "ped_p2", inicio: diasAFrente(util(1), 10), meetLink: "", status: "agendada" },
      { id: "c_p3", pacienteId: "p3", pedidoId: "ped_p3", inicio: diasAFrente(util(1), 15), meetLink: "https://meet.google.com/", status: "agendada" },
    ],
    mensagens: [
      {
        id: "msg1",
        pacienteId: "p1",
        de: "assistente",
        em: diasAtras(0, 9),
        texto: "Olá, Maria! Eu sou o assistente do receitas.site. Sua receita atual vence em poucos dias. Quer que eu ajude a pedir a renovação?",
        acoes: ["renovar", "receitas", "assinatura", "humano"],
      },
      { id: "msg2", pacienteId: "p2", de: "paciente", em: diasAtras(0, 8, 5), texto: "Bom dia, a consulta é por vídeo mesmo?" },
    ],
    notificacoes: [
      { id: "n1", pacienteId: "p1", titulo: "Sua receita vence em breve", texto: "Peça a renovação com antecedência para não ficar sem o remédio.", em: diasAtras(0, 8), lida: false, rota: "/renovar" },
    ],
    assinaturas: [
      {
        pacienteId: "p1",
        plano: "mensal",
        status: "ativa",
        desde: diasAtras(95),
        proximaCobranca: diasAFrente(12),
        cartaoFinal: "4242",
        pagamentos: [0, 1, 2].map((i) => ({ id: `pg${i}`, em: diasAtras(18 + i * 30), valor: PLANO.valor, descricao: "Plano mensal", status: "pago" as const, metodo: "cartao" as const })),
      },
      { pacienteId: "p2", plano: null, status: "sem_plano", pagamentos: [{ id: "pgx", em: diasAtras(0, 8), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pago", metodo: "pix" }] },
      { pacienteId: "p3", plano: "mensal", status: "ativa", desde: diasAtras(40), proximaCobranca: diasAFrente(20), cartaoFinal: "1111", pagamentos: [] },
    ],
    // Exemplo: médico fechou o horário de almoço (13h e 13h30) do próximo dia útil.
    bloqueios: [diasAFrente(util(1), 13), diasAFrente(util(1), 13, 30)],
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
  // Mantém as abas (paciente e equipe) sincronizadas.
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
export const lerEstado = () => estado;

const atualizar = (f: (e: Estado) => Estado) => salvar(f(estado));

const notificar = (e: Estado, pacienteId: string, titulo: string, texto: string, rota?: string): Notificacao[] => [
  { id: uid("n"), pacienteId, titulo, texto, rota, em: agora(), lida: false },
  ...e.notificacoes,
];

const msg = (pacienteId: string, de: Mensagem["de"], texto: string, acoes?: AcaoChat[]): Mensagem => ({ id: uid("msg"), pacienteId, de, texto, em: agora(), acoes });

const quandoTexto = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/* ─── Ações ─── */
export type NovoPaciente = Omit<Paciente, "id" | "criadoEm" | "consentimentoEm" | "lembreteWhatsapp">;

export const acoes = {
  restaurarExemplo: () => salvar(seed()),

  /** Procura a conta pelo WhatsApp. Devolve o id ou null se for cadastro novo. */
  buscarPorWhatsapp: (tel: string) => estado.pacientes.find((p) => p.whatsapp === soDigitos(tel))?.id ?? null,

  entrar: (pacienteId: string) => atualizar((e) => ({ ...e, pacienteLogadoId: pacienteId })),
  sair: () => atualizar((e) => ({ ...e, pacienteLogadoId: null })),

  criarConta: (dados: NovoPaciente) => {
    const id = uid("p");
    atualizar((e) => ({
      ...e,
      pacienteLogadoId: id,
      pacientes: [...e.pacientes, { ...dados, id, whatsapp: soDigitos(dados.whatsapp), criadoEm: agora(), consentimentoEm: agora(), lembreteWhatsapp: true }],
      assinaturas: [...e.assinaturas, { pacienteId: id, plano: null, status: "sem_plano", pagamentos: [] }],
      mensagens: [
        ...e.mensagens,
        msg(id, "assistente", `Boas-vindas, ${dados.nome.split(" ")[0]}! Eu sou o assistente do receitas.site. Por aqui você pede a renovação da receita, marca a teleconsulta e acompanha tudo.`, ["renovar", "ajuda"]),
      ],
      notificacoes: notificar(e, id, "Conta criada", "Seu cadastro está pronto. Quando quiser, peça a renovação da sua receita.", "/renovar"),
    }));
    return id;
  },

  atualizarPaciente: (p: Paciente) => atualizar((e) => ({ ...e, pacientes: e.pacientes.map((x) => (x.id === p.id ? p : x)) })),

  alternarLetraGrande: () => atualizar((e) => ({ ...e, letraGrande: !e.letraGrande })),

  /** Paciente pede renovação e já escolhe o horário da teleconsulta. */
  criarPedido: (dados: { pacienteId: string; medicamentoIds: string[]; triagem: Triagem; inicio: string; pagamento: Pedido["pagamento"]; metodo?: Pagamento["metodo"] }) => {
    const pedidoId = uid("ped");
    const consultaId = uid("c");
    atualizar((e) => {
      const pedido: Pedido = {
        id: pedidoId,
        pacienteId: dados.pacienteId,
        criadoEm: agora(),
        tipo: "renovacao",
        medicamentoIds: dados.medicamentoIds,
        triagem: dados.triagem,
        pagamento: dados.pagamento,
        status: "agendado",
        consultaId,
      };
      const consulta: Consulta = { id: consultaId, pacienteId: dados.pacienteId, pedidoId, inicio: dados.inicio, meetLink: "", status: "agendada" };
      const assinaturas =
        dados.pagamento === "avulsa"
          ? e.assinaturas.map((a) =>
              a.pacienteId === dados.pacienteId
                ? { ...a, pagamentos: [{ id: uid("pg"), em: agora(), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pago" as const, metodo: dados.metodo ?? "pix" }, ...a.pagamentos] }
                : a,
            )
          : e.assinaturas;
      return {
        ...e,
        pedidos: [pedido, ...e.pedidos],
        consultas: [...e.consultas, consulta],
        assinaturas,
        mensagens: [
          ...e.mensagens,
          msg(
            dados.pacienteId,
            "assistente",
            `Pronto! Sua teleconsulta ficou para ${quandoTexto(dados.inicio)}. O link do Google Meet aparece na sala de espera antes do horário. A decisão de renovar é do médico, durante a consulta.`,
            ["consultas"],
          ),
        ],
        notificacoes: notificar(e, dados.pacienteId, "Teleconsulta marcada", quandoTexto(dados.inicio), `/consultas/${consultaId}`),
      };
    });
    return consultaId;
  },

  remarcar: (consultaId: string, inicio: string) =>
    atualizar((e) => {
      const c = e.consultas.find((x) => x.id === consultaId);
      if (!c) return e;
      return {
        ...e,
        consultas: e.consultas.map((x) => (x.id === consultaId ? { ...x, inicio } : x)),
        mensagens: [...e.mensagens, msg(c.pacienteId, "assistente", `Consulta remarcada para ${quandoTexto(inicio)}.`, ["consultas"])],
        notificacoes: notificar(e, c.pacienteId, "Consulta remarcada", quandoTexto(inicio), `/consultas/${consultaId}`),
      };
    }),

  cancelarPedido: (pedidoId: string) =>
    atualizar((e) => ({
      ...e,
      pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, status: "cancelado" } : p)),
      consultas: e.consultas.map((c) => (c.pedidoId === pedidoId ? { ...c, status: "cancelada" } : c)),
    })),

  /** Equipe libera o link do Meet. Na produção, o link é criado pela API do Google Agenda. */
  liberarLink: (consultaId: string, meetLink: string) =>
    atualizar((e) => {
      const c = e.consultas.find((x) => x.id === consultaId);
      if (!c) return e;
      return {
        ...e,
        consultas: e.consultas.map((x) => (x.id === consultaId ? { ...x, meetLink } : x)),
        mensagens: [...e.mensagens, msg(c.pacienteId, "equipe", "O link da sua teleconsulta já está na sala de espera. No horário, é só tocar em “Entrar no Google Meet”.", ["consultas"])],
        notificacoes: notificar(e, c.pacienteId, "Link da consulta liberado", "Abra a sala de espera para testar câmera e microfone.", `/consultas/${consultaId}`),
      };
    }),

  emitirReceita: (pedidoId: string, dados: Pick<Receita, "itens" | "orientacoes" | "validadeDias">) =>
    atualizar((e) => {
      const pedido = e.pedidos.find((p) => p.id === pedidoId);
      if (!pedido) return e;
      const receita: Receita = { id: uid("r"), pacienteId: pedido.pacienteId, emitidaEm: agora(), codigo: gerarCodigo(), pedidoId, ...dados };
      return {
        ...e,
        receitas: [receita, ...e.receitas],
        pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, status: "receita_emitida", receitaId: receita.id } : p)),
        consultas: e.consultas.map((c) => (c.id === pedido.consultaId ? { ...c, status: "realizada" } : c)),
        mensagens: [...e.mensagens, msg(pedido.pacienteId, "equipe", "Sua nova receita já está na aba Receitas, com QR Code de verificação. Você pode baixar, enviar pelo WhatsApp ou mostrar na farmácia.", ["receitas"])],
        notificacoes: notificar(e, pedido.pacienteId, "Receita disponível", "Sua nova receita está pronta no app.", `/receitas/${receita.id}`),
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
        mensagens: [...e.mensagens, msg(pedido.pacienteId, "equipe", `Orientação do médico após a consulta: ${motivo}`)],
        notificacoes: notificar(e, pedido.pacienteId, "Orientação do médico", motivo, "/consultas"),
      };
    }),

  enviarMensagem: (pacienteId: string, de: Mensagem["de"], texto: string, acoesChat?: AcaoChat[]) =>
    atualizar((e) => ({
      ...e,
      mensagens: [...e.mensagens, msg(pacienteId, de, texto, acoesChat)],
      notificacoes: de === "equipe" ? notificar(e, pacienteId, "Nova mensagem da equipe", texto, "/assistente") : e.notificacoes,
    })),

  marcarConversaLida: (pacienteId: string) =>
    atualizar((e) => ({ ...e, mensagens: e.mensagens.map((m) => (m.pacienteId === pacienteId ? { ...m, lidaPelaEquipe: true } : m)) })),

  marcarNotificacoesLidas: (pacienteId: string) =>
    atualizar((e) => ({ ...e, notificacoes: e.notificacoes.map((n) => (n.pacienteId === pacienteId ? { ...n, lida: true } : n)) })),

  assinarPlano: (pacienteId: string, metodo: Pagamento["metodo"] = "cartao") =>
    atualizar((e) => ({
      ...e,
      assinaturas: e.assinaturas.map((a) =>
        a.pacienteId === pacienteId
          ? {
              ...a,
              plano: "mensal",
              status: "ativa",
              desde: agora(),
              proximaCobranca: diasAFrente(30),
              cartaoFinal: metodo === "cartao" ? (a.cartaoFinal ?? "1234") : a.cartaoFinal,
              pagamentos: [{ id: uid("pg"), em: agora(), valor: PLANO.valor, descricao: "Plano mensal", status: "pago", metodo }, ...a.pagamentos],
            }
          : a,
      ),
      notificacoes: notificar(e, pacienteId, "Plano ativado", "Seu plano mensal está ativo.", "/assinatura"),
    })),

  /** Médico abre ou fecha um horário da agenda. */
  alternarHorario: (iso: string) =>
    atualizar((e) => {
      const t = new Date(iso).getTime();
      const fechado = e.bloqueios.some((b) => new Date(b).getTime() === t);
      return { ...e, bloqueios: fechado ? e.bloqueios.filter((b) => new Date(b).getTime() !== t) : [...e.bloqueios, iso] };
    }),

  /** Abre ou fecha o dia inteiro. */
  definirDia: (horarios: string[], fechar: boolean) =>
    atualizar((e) => {
      const ts = new Set(horarios.map((h) => new Date(h).getTime()));
      const resto = e.bloqueios.filter((b) => !ts.has(new Date(b).getTime()));
      return { ...e, bloqueios: fechar ? [...resto, ...horarios] : resto };
    }),

  cancelarPlano: (pacienteId: string) =>
    atualizar((e) => ({ ...e, assinaturas: e.assinaturas.map((a) => (a.pacienteId === pacienteId ? { ...a, status: "cancelada" } : a)) })),

  trocarCartao: (pacienteId: string, final: string) =>
    atualizar((e) => ({ ...e, assinaturas: e.assinaturas.map((a) => (a.pacienteId === pacienteId ? { ...a, cartaoFinal: final } : a)) })),
};

/* ─── Formatação ─── */
export const dataCurta = (iso: string | Date) => new Date(iso).toLocaleDateString("pt-BR");
export const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const diaSemana = (d: Date | string) => new Date(d).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
export const hora = (d: Date | string) => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export const quandoLongo = quandoTexto;
export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const telefone = (d: string) => {
  const x = soDigitos(d);
  return x.length === 11 ? `(${x.slice(0, 2)}) ${x.slice(2, 3)} ${x.slice(3, 7)}-${x.slice(7)}` : d;
};

export const ROTULO_PEDIDO: Record<StatusPedido, string> = {
  agendado: "Consulta marcada",
  receita_emitida: "Receita emitida",
  nao_renovado: "Não renovado",
  cancelado: "Cancelado",
};
