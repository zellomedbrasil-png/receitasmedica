/**
 * Dados do app do paciente e do painel da equipe.
 *
 * Os tipos abaixo espelham as tabelas do Supabase (`supabase/schema.sql` e
 * `supabase/migrations/`). O estado fica num armazenamento único, lido pelas
 * telas com `useEstado()`. Quem preenche o estado depende do modo:
 *
 * - Demonstração (sem as variáveis do Supabase): dados de exemplo guardados no
 *   localStorage deste navegador, com as ações de `acoesDemo` (fim do arquivo).
 * - Banco (com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`): `banco.ts` lê
 *   o Supabase e as ações chamam as funções do banco.
 *
 * Fluxo do lançamento (Dr. Roberto, 22/12/2026): o paciente reserva o horário
 * e o pedido fica "aguardando pagamento" por 2 horas; o pagamento é combinado
 * pelo WhatsApp da clínica e a equipe marca "pago" no painel. A receita é
 * emitida fora do app (plataforma de receita digital); aqui o médico só
 * registra "receita enviada" (com o PDF assinado, se quiser) ou "não renovada".
 * O link do Meet é criado fora e enviado pelo WhatsApp do paciente.
 */
import { useSyncExternalStore } from "react";

export type Medicamento = {
  id: string;
  nome: string; // ex.: "Losartana 50 mg"
  posologia: string; // ex.: "1 comprimido de manhã"
  condicao: string; // ex.: "Pressão alta"
  ativo: boolean; // remédio nunca é apagado; quem parou de usar fica inativo
};

export type Paciente = {
  id: string;
  nome: string;
  whatsapp: string; // só dígitos, com DDD
  email: string;
  nascimento: string; // AAAA-MM-DD (vazio para o atendente)
  cpf: string; // vazio para o atendente
  alergias: string;
  medicamentos: Medicamento[];
  consentimentoTelemedicina: boolean;
  lembreteWhatsapp: boolean;
  criadoEm: string;
};

/** Plataformas de receita digital usadas pelo médico (sem integração por API por enquanto). */
export type Plataforma = "memed" | "mevo";
export const ROTULO_PLATAFORMA: Record<Plataforma, string> = { memed: "Memed", mevo: "Mevo" };

/** Registro do envio da receita. A receita em si é emitida na plataforma externa. */
export type Receita = {
  id: string;
  pacienteId: string;
  pedidoId?: string;
  plataforma?: Plataforma; // onde a receita foi emitida
  enviadaEm: string; // ISO
  observacao: string;
  pdf?: string; // banco: caminho no Storage; demonstração: o próprio arquivo (data URL)
};

export type StatusPedido = "aguardando_pagamento" | "agendado" | "receita_enviada" | "nao_renovado" | "cancelado" | "expirado";

/**
 * Respostas da triagem (jsonb no banco). Campos opcionais conforme o tipo:
 * - renovação: azulOuAmarela, sintomaNovo, mudouDose e, se houver antidepressivo,
 *   humorPiorou e pensamentosAutoagressao;
 * - consulta nova (quem ainda não tem tratamento ou tem um quadro novo, como
 *   avaliar antibiótico): motivo, sintomas, inicioSintomas, febre, temperatura,
 *   alergias e sinaisAlarme.
 */
export type Triagem = {
  motivo?: "sem_tratamento" | "quadro_novo";
  azulOuAmarela?: boolean;
  /** Nome antigo da pergunta (pedidos feitos antes da regra de 22/12/2026). */
  controladoOuAntibiotico?: boolean;
  sintomaNovo?: boolean;
  mudouDose?: boolean;
  humorPiorou?: boolean;
  pensamentosAutoagressao?: boolean;
  sintomas?: string;
  inicioSintomas?: string;
  febre?: boolean;
  temperatura?: string;
  alergias?: string;
  sinaisAlarme?: boolean;
  observacao: string;
};

export type TipoPedido = "renovacao" | "consulta";
export const ROTULO_TIPO: Record<TipoPedido, string> = { renovacao: "Renovação de receita", consulta: "Consulta nova" };

/** Mensagem automática que avisa a equipe de risco na triagem ou no chat. */
export const PREFIXO_ALERTA = "ALERTA:";
export const ehAlerta = (m: { de: string; texto: string }) => m.de === "assistente" && m.texto.startsWith(PREFIXO_ALERTA);

export type Pedido = {
  id: string;
  pacienteId: string;
  criadoEm: string;
  tipo: TipoPedido;
  medicamentoIds: string[];
  triagem: Triagem | null; // null quando quem vê é o atendente
  pagamento: "plano" | "avulsa";
  status: StatusPedido;
  consultaId: string;
  reservadoAte?: string; // fim do prazo para pagar (2 horas após a reserva)
  /** Plantão (31/12/2026): comprovante de pagamento enviado pelo paciente (caminho no banco ou arquivo na demonstração). */
  comprovante?: string;
  comprovanteEm?: string;
  pagoEm?: string;
  concluidoEm?: string;
  motivoNaoRenovado?: string;
};

export type StatusConsulta = "reservada" | "agendada" | "realizada" | "cancelada" | "expirada";

export type Consulta = {
  id: string;
  pacienteId: string;
  pedidoId: string;
  inicio: string; // ISO
  status: StatusConsulta;
  linkEnviadoEm?: string; // equipe enviou o link do Meet pelo WhatsApp
};

export type AcaoChat = "renovar" | "quadro" | "consultas" | "assinatura" | "receitas" | "ajuda" | "humano";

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

export type MetodoPagamento = "pix" | "cartao" | "outro";

export type Pagamento = {
  id: string;
  pacienteId: string;
  pedidoId?: string;
  em: string;
  valor: number;
  descricao: string;
  status: "pago" | "pendente" | "estornado";
  metodo?: MetodoPagamento;
};

export type Assinatura = { pacienteId: string; status: "ativa" | "cancelada" | "sem_plano" | "inadimplente" };

export type Papel = "medico" | "atendente";

export type Estado = {
  versao: number;
  modo: "demo" | "banco";
  carregando: boolean;
  /** Paciente com login e cadastro feito. */
  pacienteLogadoId: string | null;
  /** Login do paciente feito, mas sem cadastro ainda (modo banco). */
  sessaoSemCadastro: { email?: string; whatsapp?: string } | null;
  /** Membro da equipe com login. Na demonstração, o papel escolhido no painel. */
  equipe: { nome: string; papel: Papel } | null;
  letraGrande: boolean;
  pacientes: Paciente[];
  receitas: Receita[];
  pedidos: Pedido[];
  consultas: Consulta[];
  mensagens: Mensagem[];
  notificacoes: Notificacao[];
  assinaturas: Assinatura[];
  pagamentos: Pagamento[];
  bloqueios: string[]; // horários que a equipe fechou (ISO)
  /** Horários ocupados vindos do banco (o paciente não vê a agenda dos outros). */
  ocupados: string[] | null;
};

/* ─── Regras de negócio que dependem do Dr. Roberto ─── */
export const PLANO = {
  nome: "Plano mensal",
  valor: 29,
  avulsa: 39,
  // Lançamento só com a consulta avulsa. A assinatura aparece como "em breve",
  // sem contratação, até o pagamento automático (Asaas) entrar.
  disponivel: false,
  consultasPorMes: 1,
  renovacoesIncluidas: "1 teleconsulta de renovação por mês, com todos os seus remédios contínuos elegíveis",
};

/** Tempo para combinar o pagamento antes de o horário ser liberado. */
export const PRAZO_PAGAMENTO_MIN = 120;

export const MEDICO = {
  nome: "Dr. Roberto Arcanjo",
  crm: "CRM-CE 26.155",
  empresa: "Clínica Dr. Roberto Arcanjo Ltda - ME",
  cnpj: "55.409.706/0001-01",
};

/**
 * Horários de teleconsulta, no horário de Fortaleza (= Brasília, UTC-3, sem
 * horário de verão). Regra do Dr. Roberto (22/12/2026): segunda a sexta, das
 * 10h às 20h (última consulta às 19h30). O paciente só vê os horários abertos.
 * O banco confere as mesmas regras em `validar_horario`.
 */
export const AGENDA = {
  diasAFrente: 10,
  diasDaSemana: [1, 2, 3, 4, 5], // 0 = domingo
  horas: Array.from({ length: 20 }, (_, i) => `${String(10 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`),
  antecedenciaMinutos: 60,
  // Feriados nacionais fixos (MM-DD). Feriados móveis e locais: a equipe fecha o dia no painel.
  feriados: ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"],
};

const FUSO = "America/Fortaleza";
const DESLOCAMENTO_MS = 3 * 3600_000; // UTC-3

/** Partes da data no horário de Fortaleza, seja qual for o fuso do aparelho. */
export const partesFortaleza = (d: Date | string) => {
  const x = new Date(new Date(d).getTime() - DESLOCAMENTO_MS);
  return { ano: x.getUTCFullYear(), mes: x.getUTCMonth(), dia: x.getUTCDate(), semana: x.getUTCDay(), hora: x.getUTCHours(), minuto: x.getUTCMinutes() };
};

/** Todos os horários da grade nos próximos dias (abertos ou não). */
export const gradeAgenda = () => {
  const dias: { dia: Date; horarios: Date[] }[] = [];
  const hoje = partesFortaleza(new Date());
  for (let i = 0; i <= AGENDA.diasAFrente; i++) {
    const base = new Date(Date.UTC(hoje.ano, hoje.mes, hoje.dia + i, 12));
    if (!AGENDA.diasDaSemana.includes(base.getUTCDay())) continue;
    const mmdd = `${String(base.getUTCMonth() + 1).padStart(2, "0")}-${String(base.getUTCDate()).padStart(2, "0")}`;
    if (AGENDA.feriados.includes(mmdd)) continue;
    const horarios = AGENDA.horas.map((h) => {
      const [hh, mm] = h.split(":").map(Number);
      return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hh, mm) + DESLOCAMENTO_MS);
    });
    dias.push({ dia: horarios[0], horarios });
  }
  return dias;
};

/* ─── Utilitários ─── */
export const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
export const agora = () => new Date().toISOString();
export const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Reserva ainda dentro do prazo de pagamento. */
/** Agora é horário de atendimento (seg a sex, 10h às 20h de Fortaleza, fora dos feriados)? */
export const emAtendimento = (agoraMs = Date.now()) => {
  const f = new Date(agoraMs - DESLOCAMENTO_MS);
  const mmdd = `${String(f.getUTCMonth() + 1).padStart(2, "0")}-${String(f.getUTCDate()).padStart(2, "0")}`;
  const min = f.getUTCHours() * 60 + f.getUTCMinutes();
  return AGENDA.diasDaSemana.includes(f.getUTCDay()) && !AGENDA.feriados.includes(mmdd) && min >= 10 * 60 && min < 20 * 60;
};

/** Fora do horário: "hoje", "amanhã" ou o dia da semana do próximo atendimento (às 10h). */
export const proximoAtendimento = (agoraMs = Date.now()) => {
  const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const f = new Date(agoraMs - DESLOCAMENTO_MS);
  const util = (d: Date) => {
    const mmdd = `${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    return AGENDA.diasDaSemana.includes(d.getUTCDay()) && !AGENDA.feriados.includes(mmdd);
  };
  if (util(f) && f.getUTCHours() < 10) return "hoje";
  for (let i = 1; i <= 14; i++) {
    const d = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate() + i, 12));
    if (util(d)) return i === 1 ? "amanhã" : DIAS[d.getUTCDay()];
  }
  return "o próximo dia útil";
};

/** Comprovante: foto ou PDF. */
export const TIPOS_COMPROVANTE = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
export const validarComprovante = (f: File, limiteMb = 10) => {
  if (!TIPOS_COMPROVANTE.includes(f.type)) throw new Error("Envie uma foto (JPG ou PNG) ou um PDF do comprovante.");
  if (f.size > limiteMb * 1024 * 1024) throw new Error(`O arquivo pode ter até ${limiteMb} MB.`);
};
/** Pedido aguardando pagamento que ainda vale: com comprovante enviado (plantão, não vence) ou dentro do prazo da reserva. */
export const reservaValida = (p: Pedido) =>
  p.status === "aguardando_pagamento" && (!!p.comprovante || (!!p.reservadoAte && new Date(p.reservadoAte).getTime() > Date.now()));

/** Minutos que faltam para a reserva vencer (0 se já venceu). */
export const minutosParaPagar = (p: Pedido) => (p.reservadoAte ? Math.max(0, Math.ceil((new Date(p.reservadoAte).getTime() - Date.now()) / 60000)) : 0);

/** Horários ocupados: do banco, ou calculados das consultas (demonstração e médico). */
const ocupadosDe = (e: Estado) => {
  if (e.ocupados) return new Set(e.ocupados.map((x) => new Date(x).getTime()));
  return new Set(
    e.consultas
      .filter((c) => {
        if (c.status === "agendada") return true;
        if (c.status !== "reservada") return false;
        const p = e.pedidos.find((x) => x.id === c.pedidoId);
        return !p || reservaValida(p);
      })
      .map((c) => new Date(c.inicio).getTime()),
  );
};

/** Horários livres nos próximos dias, agrupados por dia. */
export const horariosLivres = (e: Estado) => {
  const ocupados = ocupadosDe(e);
  const fechados = new Set(e.bloqueios.map((b) => new Date(b).getTime()));
  const limite = Date.now() + AGENDA.antecedenciaMinutos * 60_000;
  return gradeAgenda()
    .map(({ dia, horarios }) => ({ dia, horarios: horarios.filter((d) => d.getTime() > limite && !ocupados.has(d.getTime()) && !fechados.has(d.getTime())) }))
    .filter((d) => d.horarios.length > 0);
};

/* ─── Formatação (sempre no horário de Brasília/Fortaleza) ─── */
export const dataCurta = (iso: string | Date) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: FUSO });
export const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const diaSemana = (d: Date | string) => new Date(d).toLocaleDateString("pt-BR", { timeZone: FUSO, weekday: "short", day: "2-digit", month: "2-digit" });
export const hora = (d: Date | string) => new Date(d).toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
export const quandoLongo = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const telefone = (d: string) => {
  const x = soDigitos(d);
  return x.length === 11 ? `(${x.slice(0, 2)}) ${x.slice(2, 3)} ${x.slice(3, 7)}-${x.slice(7)}` : d;
};
export const mesmoDia = (a: Date | string, b: Date | string) => dataCurta(a) === dataCurta(b);

export const ROTULO_PEDIDO: Record<StatusPedido, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  agendado: "Consulta confirmada",
  receita_enviada: "Receita enviada",
  nao_renovado: "Não renovada",
  cancelado: "Cancelada",
  expirado: "Horário liberado",
};

export const COR_PEDIDO: Record<StatusPedido, "verde" | "amarelo" | "azul" | "cinza" | "vermelho"> = {
  aguardando_pagamento: "amarelo",
  agendado: "azul",
  receita_enviada: "verde",
  nao_renovado: "cinza",
  cancelado: "cinza",
  expirado: "cinza",
};

export const ROTULO_METODO: Record<MetodoPagamento, string> = { pix: "Pix", cartao: "Cartão", outro: "Outro" };

/* ─── Armazenamento ─── */
const VERSAO = 4;
const CHAVE = "receitas-app-demo";
const CHAVE_LETRA = "receitas-app-letra";
export const MODO_BANCO = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

/** Entrada do paciente. Lançamento: código por e-mail. Entrada por WhatsApp pronta para depois (VITE_LOGIN_CANAL=whatsapp). */
export const LOGIN_CANAL: "email" | "whatsapp" = import.meta.env.VITE_LOGIN_CANAL === "whatsapp" ? "whatsapp" : "email";

const letraSalva = () => {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(CHAVE_LETRA) === "1";
  } catch {
    return false;
  }
};

export const estadoVazio = (): Estado => ({
  versao: VERSAO,
  modo: MODO_BANCO ? "banco" : "demo",
  carregando: MODO_BANCO,
  pacienteLogadoId: null,
  sessaoSemCadastro: null,
  equipe: null,
  letraGrande: letraSalva(),
  pacientes: [],
  receitas: [],
  pedidos: [],
  consultas: [],
  mensagens: [],
  notificacoes: [],
  assinaturas: [],
  pagamentos: [],
  bloqueios: [],
  ocupados: null,
});

let estado: Estado = MODO_BANCO ? estadoVazio() : carregarDemo();
const ouvintes = new Set<() => void>();

function carregarDemo(): Estado {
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

/** Troca o estado e avisa as telas. Na demonstração, também salva no navegador. */
export function salvar(novo: Estado) {
  estado = novo;
  try {
    if (novo.modo === "demo") window.localStorage.setItem(CHAVE, JSON.stringify(novo));
    window.localStorage.setItem(CHAVE_LETRA, novo.letraGrande ? "1" : "0");
  } catch {
    /* sem espaço ou modo privado: segue só em memória */
  }
  ouvintes.forEach((f) => f());
}

export const atualizar = (f: (e: Estado) => Estado) => salvar(f(estado));

if (typeof window !== "undefined" && !MODO_BANCO) {
  // Mantém as abas (paciente e equipe) sincronizadas na demonstração.
  window.addEventListener("storage", (ev) => {
    if (ev.key === CHAVE) {
      estado = carregarDemo();
      ouvintes.forEach((f) => f());
    }
  });
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};

export const useEstado = () =>
  useSyncExternalStore(
    assinar,
    () => estado,
    () => estado,
  );
export const lerEstado = () => estado;

/* ─── Dados de exemplo (demonstração) ─── */
function seed(): Estado {
  const diasAtras = (d: number, h = 10, min = 0) => {
    const x = new Date();
    x.setDate(x.getDate() - d);
    x.setHours(h, min, 0, 0);
    return x.toISOString();
  };
  const grade = gradeAgenda().filter((d) => d.horarios[0].getTime() > Date.now() + 86_400_000 / 2);
  const dia1 = grade[0]?.horarios ?? [];
  const slot = (h: number, m = 0) => dia1.find((d) => partesFortaleza(d).hora === h && partesFortaleza(d).minuto === m)?.toISOString() ?? agora();

  const meds = (pid: string, lista: [string, string, string][]) => lista.map(([nome, posologia, condicao], i) => ({ id: `${pid}m${i}`, nome, posologia, condicao, ativo: true }));
  const p1: Paciente = {
    id: "p1",
    nome: "Maria Aparecida Souza",
    whatsapp: "85900000000",
    email: "maria.exemplo@email.com",
    nascimento: "1961-04-12",
    cpf: "000.000.000-00",
    alergias: "Dipirona",
    consentimentoTelemedicina: true,
    lembreteWhatsapp: true,
    criadoEm: diasAtras(180),
    medicamentos: meds("p1", [
      ["Losartana 50 mg", "1 comprimido de 12 em 12 horas", "Pressão alta"],
      ["Metformina 850 mg", "1 comprimido após almoço e jantar", "Diabetes"],
      ["Sinvastatina 20 mg", "1 comprimido à noite", "Colesterol"],
    ]),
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
    medicamentos: meds("p2", [["Levotiroxina 75 mcg", "1 comprimido em jejum", "Tireoide"]]),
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
    medicamentos: meds("p3", [["Anlodipino 5 mg", "1 comprimido de manhã", "Pressão alta"]]),
  };
  const semTriagem: Triagem = { azulOuAmarela: false, sintomaNovo: false, mudouDose: false, observacao: "" };
  const daqui = (min: number) => new Date(Date.now() + min * 60000).toISOString();

  return {
    ...estadoVazio(),
    modo: "demo",
    carregando: false,
    pacientes: [p1, p2, p3],
    receitas: [
      { id: "r1", pacienteId: "p1", pedidoId: "ped_p1", plataforma: "memed", enviadaEm: diasAtras(170, 16), observacao: "Enviada no WhatsApp e no e-mail." },
    ],
    pedidos: [
      {
        id: "ped_p1",
        tipo: "renovacao",
        pacienteId: "p1",
        criadoEm: diasAtras(171),
        medicamentoIds: p1.medicamentos.map((m) => m.id),
        triagem: semTriagem,
        pagamento: "avulsa",
        status: "receita_enviada",
        consultaId: "c_p1",
        pagoEm: diasAtras(171, 11),
        concluidoEm: diasAtras(170, 16),
      },
      {
        id: "ped_p2",
        tipo: "renovacao",
        pacienteId: "p2",
        criadoEm: daqui(-25),
        medicamentoIds: ["p2m0"],
        triagem: semTriagem,
        pagamento: "avulsa",
        status: "aguardando_pagamento",
        consultaId: "c_p2",
        reservadoAte: daqui(PRAZO_PAGAMENTO_MIN - 25),
      },
      {
        id: "ped_p3",
        tipo: "renovacao",
        pacienteId: "p3",
        criadoEm: diasAtras(1, 15),
        medicamentoIds: ["p3m0"],
        triagem: { ...semTriagem, observacao: "Tenho medido a pressão em casa, fica em 13 por 8." },
        pagamento: "avulsa",
        status: "agendado",
        consultaId: "c_p3",
        pagoEm: diasAtras(1, 15, 40),
      },
    ],
    consultas: [
      { id: "c_p1", pacienteId: "p1", pedidoId: "ped_p1", inicio: diasAtras(170, 15), status: "realizada", linkEnviadoEm: diasAtras(170, 14) },
      { id: "c_p2", pacienteId: "p2", pedidoId: "ped_p2", inicio: slot(10), status: "reservada" },
      { id: "c_p3", pacienteId: "p3", pedidoId: "ped_p3", inicio: slot(15), status: "agendada" },
    ],
    mensagens: [
      {
        id: "msg1",
        pacienteId: "p1",
        de: "assistente",
        em: diasAtras(0, 9),
        texto: "Olá, Maria! Eu sou o assistente do receitas.site. Faz quase 6 meses da sua última receita. Quer pedir a renovação?",
        acoes: ["renovar", "receitas", "humano"],
      },
      { id: "msg2", pacienteId: "p2", de: "paciente", em: daqui(-20), texto: "Bom dia, já fiz o Pix da consulta." },
    ],
    notificacoes: [
      {
        id: "n1",
        pacienteId: "p1",
        titulo: "Hora de renovar?",
        texto: "Peça a renovação com antecedência para não ficar sem o remédio.",
        em: diasAtras(0, 8),
        lida: false,
        rota: "/renovar",
      },
    ],
    assinaturas: [p1, p2, p3].map((p) => ({ pacienteId: p.id, status: "sem_plano" as const })),
    pagamentos: [
      { id: "pg1", pacienteId: "p1", pedidoId: "ped_p1", em: diasAtras(171, 11), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pago", metodo: "pix" },
      { id: "pg2", pacienteId: "p2", pedidoId: "ped_p2", em: daqui(-25), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pendente" },
      { id: "pg3", pacienteId: "p3", pedidoId: "ped_p3", em: diasAtras(1, 15, 40), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pago", metodo: "cartao" },
    ],
    // Exemplo: horário de almoço (13h e 13h30) fechado no próximo dia útil.
    bloqueios: [slot(13), slot(13, 30)],
  };
}

export const dadosDeExemplo = seed;
