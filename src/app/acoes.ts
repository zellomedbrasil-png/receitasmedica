/**
 * Ações do app (o que as telas pedem para fazer).
 *
 * Duas implementações com a mesma assinatura:
 * - `acoesDemo`: muda o estado guardado neste navegador (demonstração);
 * - `acoesBanco` (em banco.ts): chama o Supabase.
 * As telas importam só `acoes`, que escolhe sozinho conforme as variáveis de ambiente.
 */
import { restaurarComunidade } from "./comunidade/publicacoes";
import {
  AcaoChat,
  Estado,
  Medicamento,
  Mensagem,
  MetodoPagamento,
  Notificacao,
  PLANO,
  PRAZO_PAGAMENTO_MIN,
  Paciente,
  Papel,
  Receita,
  Triagem,
  Plataforma,
  ROTULO_PLATAFORMA,
  TipoPedido,
  LOGIN_CANAL,
  MODO_BANCO,
  agora,
  atualizar,
  dadosDeExemplo,
  lerEstado,
  quandoLongo,
  reservaValida,
  salvar,
  soDigitos,
  uid,
  Pedido,
  validarComprovante,
} from "./dados";
import { acoesBanco } from "./banco";
import { limparRascunhos } from "./paciente/rascunho";

export { LOGIN_CANAL } from "./dados";

export type NovoPaciente = {
  nome: string;
  cpf: string;
  nascimento: string;
  email: string;
  whatsapp: string;
  alergias: string;
  medicamentos: Omit<Medicamento, "id" | "ativo">[];
};

export type CamposPaciente = Partial<Pick<Paciente, "alergias" | "lembreteWhatsapp" | "consentimentoTelemedicina" | "email">>;

export type Acoes = {
  restaurarExemplo: () => void;
  alternarLetraGrande: () => void;
  /* Paciente */
  enviarCodigo: (destino: string) => Promise<void>;
  confirmarCodigo: (destino: string, codigo: string) => Promise<"entrou" | "cadastro">;
  sair: () => Promise<void>;
  criarConta: (dados: NovoPaciente) => Promise<void>;
  atualizarPaciente: (pacienteId: string, campos: CamposPaciente) => Promise<void>;
  incluirRemedio: (pacienteId: string, m: Omit<Medicamento, "id" | "ativo">) => Promise<void>;
  alterarRemedio: (remedioId: string, campos: Partial<Omit<Medicamento, "id">>) => Promise<void>;
  reservar: (dados: { pacienteId: string; tipo: TipoPedido; medicamentoIds: string[]; triagem: Triagem; inicio: string }) => Promise<string>;
  /** Plantão (31/12/2026): paciente pagou e envia o comprovante; o pedido vai para o médico de plantão. Devolve a consulta. */
  pedirPlantao: (dados: { pacienteId: string; tipo: TipoPedido; medicamentoIds: string[]; triagem: Triagem; comprovante: File }) => Promise<string>;
  remarcar: (consultaId: string, inicio: string) => Promise<void>;
  cancelarConsulta: (consultaId: string) => Promise<void>;
  enviarMensagem: (pacienteId: string, de: Mensagem["de"], texto: string, acoesChat?: AcaoChat[]) => Promise<void>;
  marcarNotificacoesLidas: (pacienteId: string) => Promise<void>;
  /* Equipe */
  entrarEquipe: (email: string, senha: string) => Promise<void>;
  sairEquipe: () => Promise<void>;
  /** Só na demonstração: trocar entre médico e atendente para ver o que cada um vê. */
  verComo: (papel: Papel) => void;
  marcarConversaLida: (pacienteId: string) => Promise<void>;
  confirmarPagamento: (pedidoId: string, metodo: MetodoPagamento) => Promise<void>;
  registrarLinkEnviado: (consultaId: string) => Promise<void>;
  registrarReceitaEnviada: (pedidoId: string, dados: { plataforma: Plataforma; enviadaEm: string; observacao: string; pdf?: File | null }) => Promise<void>;
  anexarPdf: (receitaId: string, pdf: File) => Promise<void>;
  naoRenovar: (pedidoId: string, motivo: string, data: string) => Promise<void>;
  alternarHorario: (iso: string) => Promise<void>;
  definirDia: (horarios: string[], fechar: boolean) => Promise<void>;
  expirarReservas: () => Promise<void>;
  /** Endereço para abrir o PDF da receita (link temporário no banco). */
  urlPdf: (receita: Receita) => Promise<string | null>;
  /** Endereço para abrir o comprovante de pagamento (link temporário no banco). */
  urlComprovante: (pedido: Pedido) => Promise<string | null>;
  recarregar: () => Promise<void>;
};

/* ─── Demonstração ─── */
const notificar = (e: Estado, pacienteId: string, titulo: string, texto: string, rota?: string): Notificacao[] => [
  { id: uid("n"), pacienteId, titulo, texto, rota, em: agora(), lida: false },
  ...e.notificacoes,
];
const msg = (pacienteId: string, de: Mensagem["de"], texto: string, acoesChat?: AcaoChat[]): Mensagem => ({ id: uid("msg"), pacienteId, de, texto, em: agora(), acoes: acoesChat });
const falhar = (texto: string): never => {
  throw new Error(texto);
};
const lerArquivo = (f: File) =>
  new Promise<string>((ok, erro) => {
    if (f.type !== "application/pdf") return erro(new Error("Envie o arquivo em PDF."));
    if (f.size > 3 * 1024 * 1024) return erro(new Error("Na demonstração, o PDF pode ter até 3 MB."));
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result));
    leitor.onerror = () => erro(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(f);
  });

const lerComprovante = (f: File) =>
  new Promise<string>((ok, erro) => {
    try {
      validarComprovante(f, 3);
    } catch (err) {
      return erro(err);
    }
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result));
    leitor.onerror = () => erro(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(f);
  });

/** Libera reservas que passaram de 2 horas sem pagamento. */
const expirarDemo = (e: Estado): Estado => {
  const vencidos = e.pedidos.filter((p) => p.status === "aguardando_pagamento" && !reservaValida(p)).map((p) => p.id);
  if (!vencidos.length) return e;
  return {
    ...e,
    pedidos: e.pedidos.map((p) => (vencidos.includes(p.id) ? { ...p, status: "expirado", concluidoEm: agora() } : p)),
    consultas: e.consultas.map((c) => (vencidos.includes(c.pedidoId) && c.status === "reservada" ? { ...c, status: "expirada" } : c)),
    pagamentos: e.pagamentos.map((pg) => (pg.pedidoId && vencidos.includes(pg.pedidoId) && pg.status === "pendente" ? { ...pg, status: "estornado" } : pg)),
  };
};

const horarioOcupado = (e: Estado, inicio: string, ignorar?: string) =>
  e.bloqueios.some((b) => new Date(b).getTime() === new Date(inicio).getTime()) ||
  e.consultas.some((c) => c.id !== ignorar && new Date(c.inicio).getTime() === new Date(inicio).getTime() && (c.status === "agendada" || c.status === "reservada"));

export const acoesDemo: Acoes = {
  restaurarExemplo: () => {
    limparRascunhos();
    restaurarComunidade();
    salvar({ ...dadosDeExemplo(), equipe: lerEstado().equipe });
  },
  alternarLetraGrande: () => atualizar((e) => ({ ...e, letraGrande: !e.letraGrande })),

  enviarCodigo: async () => undefined,
  confirmarCodigo: async (destino) => {
    const e = lerEstado();
    const p =
      LOGIN_CANAL === "email" ? e.pacientes.find((x) => x.email.toLowerCase() === destino.trim().toLowerCase()) : e.pacientes.find((x) => x.whatsapp === soDigitos(destino));
    if (p) {
      atualizar((x) => ({ ...x, pacienteLogadoId: p.id, sessaoSemCadastro: null }));
      return "entrou";
    }
    atualizar((x) => ({ ...x, sessaoSemCadastro: LOGIN_CANAL === "email" ? { email: destino.trim() } : { whatsapp: soDigitos(destino) } }));
    return "cadastro";
  },
  sair: async () => {
    limparRascunhos();
    atualizar((e) => ({ ...e, pacienteLogadoId: null, sessaoSemCadastro: null }));
  },

  criarConta: async (d) => {
    const e = lerEstado();
    if (e.pacientes.some((p) => p.whatsapp === soDigitos(d.whatsapp))) falhar("Este WhatsApp já tem cadastro. Entre com o e-mail usado no cadastro ou fale com a equipe.");
    const id = uid("p");
    atualizar((x) => ({
      ...x,
      pacienteLogadoId: id,
      sessaoSemCadastro: null,
      pacientes: [
        ...x.pacientes,
        {
          id,
          nome: d.nome,
          cpf: d.cpf,
          nascimento: d.nascimento,
          email: d.email,
          whatsapp: soDigitos(d.whatsapp),
          alergias: d.alergias,
          consentimentoTelemedicina: true,
          lembreteWhatsapp: true,
          criadoEm: agora(),
          medicamentos: d.medicamentos.map((m) => ({ ...m, id: uid("m"), ativo: true })),
        },
      ],
      assinaturas: [...x.assinaturas, { pacienteId: id, status: "sem_plano" }],
      mensagens: [
        ...x.mensagens,
        msg(
          id,
          "assistente",
          `Boas-vindas, ${d.nome.split(" ")[0]}! Eu sou o assistente do receitas.site. Por aqui você pede a renovação da receita, paga a teleconsulta e acompanha tudo.`,
          ["renovar", "ajuda"],
        ),
      ],
      notificacoes: notificar(x, id, "Conta criada", "Seu cadastro está pronto. Quando quiser, peça a renovação da sua receita.", "/renovar"),
    }));
  },

  atualizarPaciente: async (id, campos) => atualizar((e) => ({ ...e, pacientes: e.pacientes.map((p) => (p.id === id ? { ...p, ...campos } : p)) })),
  incluirRemedio: async (id, m) =>
    atualizar((e) => ({ ...e, pacientes: e.pacientes.map((p) => (p.id === id ? { ...p, medicamentos: [...p.medicamentos, { ...m, id: uid("m"), ativo: true }] } : p)) })),
  alterarRemedio: async (remedioId, campos) =>
    atualizar((e) => ({ ...e, pacientes: e.pacientes.map((p) => ({ ...p, medicamentos: p.medicamentos.map((m) => (m.id === remedioId ? { ...m, ...campos } : m)) })) })),

  reservar: async (d) => {
    let e = expirarDemo(lerEstado());
    if (e.pedidos.some((p) => p.pacienteId === d.pacienteId && (p.status === "agendado" || p.status === "aguardando_pagamento")))
      falhar("Você já tem uma consulta reservada ou marcada.");
    if (horarioOcupado(e, d.inicio)) falhar("Esse horário acabou de ser ocupado. Escolha outro.");
    const pedidoId = uid("ped");
    const consultaId = uid("c");
    const reservadoAte = new Date(Date.now() + PRAZO_PAGAMENTO_MIN * 60000).toISOString();
    e = {
      ...e,
      pedidos: [
        {
          id: pedidoId,
          pacienteId: d.pacienteId, tipo: d.tipo,
          criadoEm: agora(),
          medicamentoIds: d.medicamentoIds,
          triagem: d.triagem,
          pagamento: "avulsa",
          status: "aguardando_pagamento",
          consultaId,
          reservadoAte,
        },
        ...e.pedidos,
      ],
      consultas: [...e.consultas, { id: consultaId, pacienteId: d.pacienteId, pedidoId, inicio: d.inicio, status: "reservada" }],
      pagamentos: [{ id: uid("pg"), pacienteId: d.pacienteId, pedidoId, em: agora(), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pendente" }, ...e.pagamentos],
      mensagens: [
        ...e.mensagens,
        msg(
          d.pacienteId,
          "assistente",
          `Horário reservado para ${quandoLongo(d.inicio)}. Para confirmar, combine o pagamento de R$ 39 com a clínica pelo WhatsApp em até 2 horas. Depois disso o horário é liberado.`,
          ["consultas"],
        ),
      ],
    };
    salvar({
      ...e,
      notificacoes: notificar(
        e,
        d.pacienteId,
        "Horário reservado: falta o pagamento",
        `${quandoLongo(d.inicio)}. Combine pelo WhatsApp em até 2 horas.`,
        `/consultas/${consultaId}`,
      ),
    });
    return consultaId;
  },

  pedirPlantao: async (d) => {
    const arquivo = await lerComprovante(d.comprovante);
    let e = expirarDemo(lerEstado());
    if (e.pedidos.some((p) => p.pacienteId === d.pacienteId && (p.status === "agendado" || reservaValida(p))))
      falhar("Você já tem uma consulta em andamento. Abra a aba Consultas.");
    const pedidoId = uid("ped");
    const consultaId = uid("c");
    e = {
      ...e,
      pedidos: [
        {
          id: pedidoId,
          pacienteId: d.pacienteId,
          tipo: d.tipo,
          criadoEm: agora(),
          medicamentoIds: d.medicamentoIds,
          triagem: d.triagem,
          pagamento: "avulsa",
          status: "aguardando_pagamento",
          consultaId,
          comprovante: arquivo,
          comprovanteEm: agora(),
        },
        ...e.pedidos,
      ],
      consultas: [...e.consultas, { id: consultaId, pacienteId: d.pacienteId, pedidoId, inicio: agora(), status: "reservada" }],
      pagamentos: [{ id: uid("pg"), pacienteId: d.pacienteId, pedidoId, em: agora(), valor: PLANO.avulsa, descricao: "Consulta avulsa", status: "pendente" }, ...e.pagamentos],
      mensagens: [
        ...e.mensagens,
        msg(
          d.pacienteId,
          "assistente",
          "Recebemos o seu comprovante. A secretária confere o pagamento e o médico de plantão chama você pelo WhatsApp para a consulta.",
          ["consultas"],
        ),
      ],
    };
    salvar({ ...e, notificacoes: notificar(e, d.pacienteId, "Comprovante recebido", "A secretária confere o pagamento e o médico de plantão chama você pelo WhatsApp.", `/consultas/${consultaId}`) });
    return consultaId;
  },

  remarcar: async (consultaId, inicio) => {
    const e = lerEstado();
    const c = e.consultas.find((x) => x.id === consultaId);
    if (!c) return;
    if (horarioOcupado(e, inicio, consultaId)) falhar("Esse horário acabou de ser ocupado. Escolha outro.");
    salvar({
      ...e,
      consultas: e.consultas.map((x) => (x.id === consultaId ? { ...x, inicio, linkEnviadoEm: undefined } : x)),
      notificacoes: notificar(e, c.pacienteId, "Consulta remarcada", quandoLongo(inicio), `/consultas/${consultaId}`),
    });
  },

  cancelarConsulta: async (consultaId) =>
    atualizar((e) => {
      const c = e.consultas.find((x) => x.id === consultaId);
      if (!c) return e;
      return {
        ...e,
        pedidos: e.pedidos.map((p) => (p.id === c.pedidoId ? { ...p, status: "cancelado", concluidoEm: agora() } : p)),
        consultas: e.consultas.map((x) => (x.id === consultaId ? { ...x, status: "cancelada" } : x)),
      };
    }),

  enviarMensagem: async (pacienteId, de, texto, acoesChat) =>
    atualizar((e) => ({
      ...e,
      mensagens: [...e.mensagens, msg(pacienteId, de, texto, acoesChat)],
      notificacoes: de === "equipe" ? notificar(e, pacienteId, "Nova mensagem da equipe", texto, "/assistente") : e.notificacoes,
    })),

  marcarNotificacoesLidas: async (pacienteId) => atualizar((e) => ({ ...e, notificacoes: e.notificacoes.map((n) => (n.pacienteId === pacienteId ? { ...n, lida: true } : n)) })),

  entrarEquipe: async () => atualizar((e) => ({ ...e, equipe: { nome: "Dr. Roberto Arcanjo", papel: "medico" } })),
  sairEquipe: async () => atualizar((e) => ({ ...e, equipe: null })),
  verComo: (papel) => atualizar((e) => ({ ...e, equipe: { nome: papel === "medico" ? "Dr. Roberto Arcanjo" : "Atendente (exemplo)", papel } })),

  marcarConversaLida: async (pacienteId) => atualizar((e) => ({ ...e, mensagens: e.mensagens.map((m) => (m.pacienteId === pacienteId ? { ...m, lidaPelaEquipe: true } : m)) })),

  confirmarPagamento: async (pedidoId, metodo) => {
    const e = expirarDemo(lerEstado());
    const p = e.pedidos.find((x) => x.id === pedidoId);
    const c = e.consultas.find((x) => x.pedidoId === pedidoId);
    if (!p || !c) return;
    if (p.status === "expirado" && horarioOcupado(e, c.inicio, c.id)) falhar("O prazo de 2 horas passou e o horário já foi ocupado. Combine outro horário com o paciente.");
    if (p.status !== "aguardando_pagamento" && p.status !== "expirado") falhar("Este pedido não está aguardando pagamento.");
    const novo: Estado = {
      ...e,
      pedidos: e.pedidos.map((x) => (x.id === pedidoId ? { ...x, status: "agendado", pagoEm: agora(), reservadoAte: undefined, concluidoEm: undefined } : x)),
      consultas: e.consultas.map((x) => (x.id === c.id ? { ...x, status: "agendada" } : x)),
      pagamentos: e.pagamentos.map((pg) => (pg.pedidoId === pedidoId && pg.status !== "pago" ? { ...pg, status: "pago", metodo } : pg)),
      mensagens: [
        ...e.mensagens,
        msg(
          p.pacienteId,
          "equipe",
          p.comprovante
            ? "Pagamento confirmado! Você está na fila do médico de plantão, que chama você pelo WhatsApp do cadastro com o link do Google Meet."
            : `Pagamento confirmado! Sua teleconsulta está marcada para ${quandoLongo(c.inicio)}. O link do Google Meet chega pelo seu WhatsApp antes do horário.`,
          ["consultas"],
        ),
      ],
    };
    salvar({ ...novo, notificacoes: notificar(novo, p.pacienteId, p.comprovante ? "Pagamento confirmado" : "Consulta confirmada", p.comprovante ? "O médico de plantão chama você pelo WhatsApp." : quandoLongo(c.inicio), `/consultas/${c.id}`) });
  },

  registrarLinkEnviado: async (consultaId) => atualizar((e) => ({ ...e, consultas: e.consultas.map((c) => (c.id === consultaId ? { ...c, linkEnviadoEm: agora() } : c)) })),

  registrarReceitaEnviada: async (pedidoId, d) => {
    if (lerEstado().equipe?.papel !== "medico") falhar("Só o médico registra a receita.");
    const pdf = d.pdf ? await lerArquivo(d.pdf) : undefined;
    atualizar((e) => {
      const p = e.pedidos.find((x) => x.id === pedidoId);
      if (!p || p.status !== "agendado") return e;
      const rx: Receita = { id: uid("r"), pacienteId: p.pacienteId, pedidoId, plataforma: d.plataforma, enviadaEm: d.enviadaEm, observacao: d.observacao, pdf };
      const novo: Estado = {
        ...e,
        receitas: [rx, ...e.receitas],
        pedidos: e.pedidos.map((x) => (x.id === pedidoId ? { ...x, status: "receita_enviada", concluidoEm: d.enviadaEm } : x)),
        consultas: e.consultas.map((c) => (c.pedidoId === pedidoId ? { ...c, status: "realizada" } : c)),
        mensagens: [
          ...e.mensagens,
          msg(
            p.pacienteId,
            "equipe",
            `Sua receita foi enviada pela ${ROTULO_PLATAFORMA[d.plataforma]}, no seu WhatsApp ou e-mail.${pdf ? " Uma cópia em PDF também está na aba Receitas." : ""}`,
            ["receitas"],
          ),
        ],
      };
      return { ...novo, notificacoes: notificar(novo, p.pacienteId, "Receita enviada", "Confira seu WhatsApp ou e-mail.", "/receitas") };
    });
  },

  anexarPdf: async (receitaId, arquivo) => {
    const pdf = await lerArquivo(arquivo);
    atualizar((e) => {
      const rx = e.receitas.find((x) => x.id === receitaId);
      if (!rx) return e;
      return {
        ...e,
        receitas: e.receitas.map((x) => (x.id === receitaId ? { ...x, pdf } : x)),
        notificacoes: notificar(e, rx.pacienteId, "PDF da receita disponível", "A cópia assinada está na aba Receitas.", "/receitas"),
      };
    });
  },

  naoRenovar: async (pedidoId, motivo, data) => {
    if (lerEstado().equipe?.papel !== "medico") falhar("Só o médico registra a conduta.");
    atualizar((e) => {
      const p = e.pedidos.find((x) => x.id === pedidoId);
      if (!p || p.status !== "agendado") return e;
      const novo: Estado = {
        ...e,
        pedidos: e.pedidos.map((x) => (x.id === pedidoId ? { ...x, status: "nao_renovado", motivoNaoRenovado: motivo, concluidoEm: data } : x)),
        consultas: e.consultas.map((c) => (c.pedidoId === pedidoId ? { ...c, status: "realizada" } : c)),
        mensagens: [...e.mensagens, msg(p.pacienteId, "equipe", `Orientação do médico após a consulta: ${motivo}`)],
      };
      return { ...novo, notificacoes: notificar(novo, p.pacienteId, "Orientação do médico", motivo, "/consultas") };
    });
  },

  alternarHorario: async (iso) =>
    atualizar((e) => {
      const t = new Date(iso).getTime();
      const fechado = e.bloqueios.some((b) => new Date(b).getTime() === t);
      return { ...e, bloqueios: fechado ? e.bloqueios.filter((b) => new Date(b).getTime() !== t) : [...e.bloqueios, iso] };
    }),

  definirDia: async (horarios, fechar) =>
    atualizar((e) => {
      const ts = new Set(horarios.map((h) => new Date(h).getTime()));
      const resto = e.bloqueios.filter((b) => !ts.has(new Date(b).getTime()));
      return { ...e, bloqueios: fechar ? [...resto, ...horarios] : resto };
    }),

  expirarReservas: async () => {
    const e = lerEstado();
    const novo = expirarDemo(e);
    if (novo !== e) salvar(novo);
  },

  urlPdf: async (rx) => rx.pdf ?? null,
  // Na demonstração o arquivo fica no navegador; vira endereço blob (o navegador não abre data: em aba nova).
  urlComprovante: async (p) => (p.comprovante ? URL.createObjectURL(await (await fetch(p.comprovante)).blob()) : null),
  recarregar: async () => undefined,
};

export const acoes: Acoes = MODO_BANCO ? acoesBanco : acoesDemo;
