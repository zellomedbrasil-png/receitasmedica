/**
 * Ligação com o Supabase (modo banco).
 *
 * Só é usado quando a Vercel tem VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
 * A chave anon é pública por natureza: quem protege os dados são as regras de
 * acesso (RLS) e as funções do banco, testadas em supabase/tests. Nenhuma
 * chave secreta (service role) entra no app.
 *
 * Quem vê o quê:
 * - paciente: só os próprios dados (tabelas, filtradas pelo banco);
 * - médico: tudo, e só ele registra receita enviada ou não renovada;
 * - atendente: visões equipe_contatos, equipe_agenda e equipe_entregas
 *   (sem CPF, nascimento, alergias, remédios nem triagem), mensagens e cobranças.
 */
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import type { Acoes } from "./acoes";
import { limparRascunhos } from "./paciente/rascunho";
import {
  AcaoChat,
  Consulta,
  Estado,
  LOGIN_CANAL,
  MODO_BANCO,
  Medicamento,
  Mensagem,
  Notificacao,
  Paciente,
  Pagamento,
  Papel,
  Pedido,
  Receita,
  estadoVazio,
  validarComprovante,
  lerEstado,
  atualizar,
  salvar,
  soDigitos,
} from "./dados";

export const supabase = MODO_BANCO
  ? createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "receitas-app-auth" },
    })
  : null;

const sb = () => {
  if (!supabase) throw new Error("Banco não configurado.");
  return supabase;
};

type Linha = Record<string, unknown>;
const txt = (v: unknown) => (v == null ? "" : String(v));
const opc = (v: unknown) => (v == null ? undefined : String(v));

/** Mensagem do banco em português para mostrar na tela. */
const erroAmigavel = (e: { message?: string; code?: string } | null): never => {
  const m = e?.message ?? "Não foi possível concluir. Tente de novo.";
  if (e?.code === "23505" && /whatsapp/.test(m)) throw new Error("Este WhatsApp já tem cadastro. Entre com o e-mail usado no cadastro ou fale com a equipe.");
  if (e?.code === "23505" && /cpf/.test(m)) throw new Error("Este CPF já tem cadastro. Fale com a equipe pelo WhatsApp.");
  if (/Token has expired|invalid/i.test(m) && /otp|token/i.test(m)) throw new Error("Código inválido ou vencido. Peça um novo.");
  if (/rate limit|security purposes/i.test(m)) throw new Error("Muitas tentativas. Aguarde um minuto e peça o código de novo.");
  if (/Invalid login credentials/i.test(m)) throw new Error("E-mail ou senha incorretos.");
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) throw new Error("Sem conexão com o servidor. Verifique a internet e tente de novo.");
  throw new Error(m);
};

const checar = async <T>(p: PromiseLike<{ data: T; error: { message?: string; code?: string } | null }>) => {
  let resposta: { data: T; error: { message?: string; code?: string } | null };
  try {
    resposta = await p;
  } catch (e) {
    return erroAmigavel({ message: e instanceof Error ? e.message : String(e) });
  }
  const { data, error } = resposta;
  if (error) erroAmigavel(error);
  return data;
};

/* ─── Conversão das linhas do banco ─── */
const remedio = (l: Linha): Medicamento & { pacienteId: string } => ({
  id: txt(l.id),
  pacienteId: txt(l.paciente_id),
  nome: txt(l.nome),
  posologia: txt(l.posologia),
  condicao: txt(l.condicao),
  ativo: l.ativo !== false,
});

const paciente = (l: Linha, meds: (Medicamento & { pacienteId: string })[]): Paciente => ({
  id: txt(l.id),
  nome: txt(l.nome),
  whatsapp: txt(l.whatsapp),
  email: txt(l.email),
  nascimento: txt(l.nascimento),
  cpf: txt(l.cpf),
  alergias: txt(l.alergias),
  consentimentoTelemedicina: l.consentimento_telemedicina !== false,
  lembreteWhatsapp: l.lembrete_whatsapp !== false,
  criadoEm: txt(l.criado_em),
  medicamentos: meds.filter((m) => m.pacienteId === l.id).map(({ pacienteId: _p, ...m }) => m),
});

const pedido = (l: Linha, consultas: Linha[]): Pedido => ({
  id: txt(l.id),
  pacienteId: txt(l.paciente_id),
  criadoEm: txt(l.criado_em),
  tipo: l.tipo === "consulta" ? "consulta" : "renovacao",
  medicamentoIds: (l.medicamento_ids as string[]) ?? [],
  triagem: (l.triagem as Pedido["triagem"]) ?? null,
  pagamento: l.pagamento === "plano" ? "plano" : "avulsa",
  status: l.status as Pedido["status"],
  consultaId: txt(consultas.find((c) => c.pedido_id === l.id)?.id),
  reservadoAte: opc(l.reservado_ate),
  comprovante: opc(l.comprovante_path),
  comprovanteEm: opc(l.comprovante_em),
  pagoEm: opc(l.pago_em),
  concluidoEm: opc(l.concluido_em),
  motivoNaoRenovado: opc(l.motivo_nao_renovado),
});

const consulta = (l: Linha): Consulta => ({
  id: txt(l.id),
  pacienteId: txt(l.paciente_id),
  pedidoId: txt(l.pedido_id),
  inicio: txt(l.inicio),
  status: l.status as Consulta["status"],
  linkEnviadoEm: opc(l.link_enviado_em),
});

const receita = (l: Linha): Receita => ({
  id: txt(l.id ?? l.receita_id),
  pacienteId: txt(l.paciente_id),
  pedidoId: opc(l.pedido_id),
  plataforma: l.plataforma === "memed" || l.plataforma === "mevo" ? l.plataforma : undefined,
  enviadaEm: txt(l.enviada_em ?? l.emitida_em),
  observacao: txt(l.observacao),
  pdf: opc(l.pdf_path),
});

const mensagem = (l: Linha): Mensagem => ({
  id: txt(l.id),
  pacienteId: txt(l.paciente_id),
  de: l.de as Mensagem["de"],
  texto: txt(l.texto),
  em: txt(l.em),
  acoes: (l.acoes as AcaoChat[] | null) ?? undefined,
  lidaPelaEquipe: Boolean(l.lida_pela_equipe),
});

const notificacao = (l: Linha): Notificacao => ({
  id: txt(l.id),
  pacienteId: txt(l.paciente_id),
  titulo: txt(l.titulo),
  texto: txt(l.texto),
  em: txt(l.em),
  lida: Boolean(l.lida),
  rota: opc(l.rota),
});

const pagamento = (l: Linha): Pagamento => ({
  id: txt(l.id),
  pacienteId: txt(l.paciente_id),
  pedidoId: opc(l.pedido_id),
  em: txt(l.em),
  valor: Number(l.valor),
  descricao: txt(l.descricao),
  status: l.status as Pagamento["status"],
  metodo: (l.metodo as Pagamento["metodo"]) ?? undefined,
});

const todos = (tabela: string, ordem?: string) => {
  const q = sb().from(tabela).select("*");
  return checar(ordem ? q.order(ordem) : q) as Promise<Linha[]>;
};

/* ─── Leitura conforme quem entrou ─── */
async function lerPaciente(base: Estado, email?: string, telefone?: string): Promise<Estado> {
  const pacs = await todos("pacientes");
  if (!pacs.length) return { ...base, sessaoSemCadastro: { email, whatsapp: telefone ? soDigitos(telefone).replace(/^55/, "") : undefined } };
  const de = new Date().toISOString();
  const ate = new Date(Date.now() + 15 * 86_400_000).toISOString();
  const [meds, peds, cons, rxs, msgs, nots, ass, pags, ocup] = await Promise.all([
    todos("medicamentos", "criado_em"),
    todos("pedidos", "criado_em"),
    todos("consultas", "inicio"),
    todos("receitas", "emitida_em"),
    todos("mensagens", "em"),
    todos("notificacoes", "em"),
    todos("assinaturas"),
    todos("pagamentos", "em"),
    checar(sb().rpc("horarios_ocupados", { p_de: de, p_ate: ate })) as Promise<unknown[]>,
  ]);
  return {
    ...base,
    pacienteLogadoId: txt(pacs[0].id),
    pacientes: pacs.map((p) => paciente(p, meds.map(remedio))),
    pedidos: peds.map((p) => pedido(p, cons)).reverse(),
    consultas: cons.map(consulta),
    receitas: rxs.map(receita).reverse(),
    mensagens: msgs.map(mensagem),
    notificacoes: nots.map(notificacao).reverse(),
    assinaturas: ass.map((a) => ({ pacienteId: txt(a.paciente_id), status: a.status as Estado["assinaturas"][number]["status"] })),
    pagamentos: pags.map(pagamento).reverse(),
    ocupados: (ocup ?? []).map((x) => (typeof x === "string" ? x : txt(Object.values(x as Linha)[0]))),
  };
}

async function lerEquipe(base: Estado, papel: Papel): Promise<Estado> {
  const comum = await Promise.all([todos("mensagens", "em"), todos("pagamentos", "em"), todos("assinaturas"), todos("agenda_bloqueios")]);
  const [msgs, pags, ass, bloq] = comum;
  const resto = {
    mensagens: msgs.map(mensagem),
    pagamentos: pags.map(pagamento).reverse(),
    assinaturas: ass.map((a) => ({ pacienteId: txt(a.paciente_id), status: a.status as Estado["assinaturas"][number]["status"] })),
    bloqueios: bloq.map((b) => txt(b.inicio)),
    ocupados: null,
  };

  if (papel === "medico") {
    const [pacs, meds, peds, cons, rxs] = await Promise.all([
      todos("pacientes", "nome"),
      todos("medicamentos", "criado_em"),
      todos("pedidos", "criado_em"),
      todos("consultas", "inicio"),
      todos("receitas", "emitida_em"),
    ]);
    return {
      ...base,
      ...resto,
      pacientes: pacs.map((p) => paciente(p, meds.map(remedio))),
      pedidos: peds.map((p) => pedido(p, cons)).reverse(),
      consultas: cons.map(consulta),
      receitas: rxs.map(receita).reverse(),
    };
  }

  // Atendente: só as visões, sem dado clínico.
  const [contatos, agenda, entregas] = await Promise.all([todos("equipe_contatos", "nome"), todos("equipe_agenda", "inicio"), todos("equipe_entregas", "enviada_em")]);
  return {
    ...base,
    ...resto,
    pacientes: contatos.map((c) => paciente({ ...c, alergias: "", consentimento_telemedicina: true }, [])),
    pedidos: agenda
      .map((a) =>
        pedido(
          {
            id: a.pedido_id,
            paciente_id: a.paciente_id,
            criado_em: a.pedido_em,
            tipo: a.tipo,
            status: a.pedido_status,
            pagamento: a.pagamento,
            reservado_ate: a.reservado_ate,
            comprovante_path: a.comprovante_path,
            comprovante_em: a.comprovante_em,
            pago_em: a.pago_em,
            concluido_em: a.concluido_em,
            motivo_nao_renovado: a.motivo_nao_renovado,
            triagem: null,
          },
          [{ id: a.consulta_id, pedido_id: a.pedido_id }],
        ),
      )
      .reverse(),
    consultas: agenda.map((a) =>
      consulta({ id: a.consulta_id, paciente_id: a.paciente_id, pedido_id: a.pedido_id, inicio: a.inicio, status: a.consulta_status, link_enviado_em: a.link_enviado_em }),
    ),
    receitas: entregas.map(receita).reverse(),
  };
}

let carregando: Promise<void> | null = null;
let canal: RealtimeChannel | null = null;

/** Relê tudo do banco conforme quem está com login. */
export function carregar(): Promise<void> {
  if (carregando) return carregando;
  carregando = (async () => {
    try {
      const atual = lerEstado();
      const base: Estado = { ...estadoVazio(), letraGrande: atual.letraGrande, carregando: false };
      const { data } = await sb().auth.getSession();
      const sessao = data.session;
      if (!sessao) {
        pararTempoReal();
        salvar(base);
        return;
      }
      const papel = (await checar(sb().rpc("papel_equipe"))) as Papel | null;
      if (papel) {
        const eu = ((await todos("equipe")) as Linha[]).find((x) => x.usuario_id === sessao.user.id);
        salvar(await lerEquipe({ ...base, equipe: { nome: txt(eu?.nome) || "Equipe", papel } }, papel));
      } else {
        salvar(await lerPaciente(base, sessao.user.email ?? undefined, sessao.user.phone ?? undefined));
      }
      iniciarTempoReal();
    } catch (e) {
      console.error("Erro ao carregar do banco", e);
      atualizar((x) => ({ ...x, carregando: false }));
    } finally {
      carregando = null;
    }
  })();
  return carregando;
}

/** Atualiza sozinho quando algo muda no banco (mensagens, agenda, pagamentos...). */
function iniciarTempoReal() {
  if (canal || !supabase) return;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const recarregar = () => {
    clearTimeout(espera);
    espera = setTimeout(() => void carregar(), 400);
  };
  canal = supabase.channel("app");
  for (const table of ["mensagens", "notificacoes", "consultas", "pedidos", "pagamentos", "receitas", "agenda_bloqueios"]) {
    canal.on("postgres_changes", { event: "*", schema: "public", table }, recarregar);
  }
  canal.subscribe();
}

function pararTempoReal() {
  if (canal && supabase) void supabase.removeChannel(canal);
  canal = null;
}

if (supabase && typeof window !== "undefined") {
  void carregar();
  supabase.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_IN" || evento === "SIGNED_OUT") void carregar();
  });
  // Rede de segurança caso o tempo real caia: relê a cada minuto com a aba aberta.
  setInterval(() => {
    if (document.visibilityState === "visible") void carregar();
  }, 60_000);
}

/* ─── Ações ─── */
const depois = async <T>(p: Promise<T>) => {
  const r = await p;
  await carregar();
  return r;
};

const rpc = (nome: string, args: Record<string, unknown>) => depois(checar(sb().rpc(nome, args)));

const subirPdf = async (pacienteId: string, nome: string, arquivo: File) => {
  if (arquivo.type !== "application/pdf") throw new Error("Envie o arquivo em PDF.");
  if (arquivo.size > 5 * 1024 * 1024) throw new Error("O PDF pode ter até 5 MB.");
  const caminho = `${pacienteId}/${nome}-${Date.now()}.pdf`;
  await checar(sb().storage.from("receitas").upload(caminho, arquivo, { contentType: "application/pdf", upsert: false }));
  return caminho;
};

const fone = (destino: string) => `+55${soDigitos(destino).replace(/^55(?=\d{10,11}$)/, "")}`;

export const acoesBanco: Acoes = {
  restaurarExemplo: () => undefined,
  alternarLetraGrande: () => atualizar((e) => ({ ...e, letraGrande: !e.letraGrande })),

  enviarCodigo: async (destino) => {
    if (LOGIN_CANAL === "email") await checar(sb().auth.signInWithOtp({ email: destino.trim(), options: { shouldCreateUser: true } }));
    else await checar(sb().auth.signInWithOtp({ phone: fone(destino), options: { shouldCreateUser: true, channel: "whatsapp" } }));
  },

  confirmarCodigo: async (destino, codigo) => {
    if (LOGIN_CANAL === "email") await checar(sb().auth.verifyOtp({ email: destino.trim(), token: codigo, type: "email" }));
    else await checar(sb().auth.verifyOtp({ phone: fone(destino), token: codigo, type: "sms" }));
    await carregar();
    return lerEstado().pacienteLogadoId ? "entrou" : "cadastro";
  },

  sair: async () => {
    limparRascunhos();
    await sb().auth.signOut();
    await carregar();
  },

  criarConta: async (d) => {
    const { data } = await sb().auth.getUser();
    if (!data.user) throw new Error("Sua sessão expirou. Entre de novo.");
    const novo = (await checar(
      sb()
        .from("pacientes")
        .insert({
          usuario_id: data.user.id,
          nome: d.nome,
          cpf: soDigitos(d.cpf),
          nascimento: d.nascimento,
          email: d.email || null,
          whatsapp: soDigitos(d.whatsapp),
          alergias: d.alergias,
          consentimento_telemedicina: true,
          consentimento_em: new Date().toISOString(),
        })
        .select("id")
        .single(),
    )) as Linha;
    if (d.medicamentos.length)
      await checar(
        sb()
          .from("medicamentos")
          .insert(d.medicamentos.map((m) => ({ ...m, paciente_id: novo.id }))),
      );
    await carregar();
  },

  atualizarPaciente: async (id, c) => {
    const campos: Linha = {};
    if (c.alergias !== undefined) campos.alergias = c.alergias;
    if (c.lembreteWhatsapp !== undefined) campos.lembrete_whatsapp = c.lembreteWhatsapp;
    if (c.email !== undefined) campos.email = c.email;
    if (c.consentimentoTelemedicina !== undefined) {
      campos.consentimento_telemedicina = c.consentimentoTelemedicina;
      campos.consentimento_em = new Date().toISOString();
    }
    await depois(checar(sb().from("pacientes").update(campos).eq("id", id)));
  },

  incluirRemedio: (id, m) =>
    depois(
      checar(
        sb()
          .from("medicamentos")
          .insert({ ...m, paciente_id: id }),
      ),
    ).then(() => undefined),
  alterarRemedio: (remedioId, campos) => depois(checar(sb().from("medicamentos").update(campos).eq("id", remedioId))).then(() => undefined),

  reservar: async (d) => txt(await rpc("reservar_consulta", { p_medicamento_ids: d.medicamentoIds, p_triagem: d.triagem, p_inicio: d.inicio, p_pagamento: "avulsa", p_tipo: d.tipo })),
  pedirPlantao: async (d) => {
    validarComprovante(d.comprovante);
    const ext = (d.comprovante.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "") || (d.comprovante.type === "application/pdf" ? "pdf" : "jpg");
    const caminho = `${d.pacienteId}/comprovante-${Date.now()}.${ext}`;
    await checar(sb().storage.from("comprovantes").upload(caminho, d.comprovante, { contentType: d.comprovante.type, upsert: false }));
    return txt(await rpc("pedir_plantao", { p_medicamento_ids: d.medicamentoIds, p_triagem: d.triagem, p_tipo: d.tipo, p_comprovante_path: caminho }));
  },
  remarcar: (consultaId, inicio) => rpc("remarcar_consulta", { p_consulta: consultaId, p_inicio: inicio }).then(() => undefined),
  cancelarConsulta: (consultaId) => rpc("cancelar_consulta", { p_consulta: consultaId }).then(() => undefined),

  enviarMensagem: (pacienteId, de, texto, acoesChat) =>
    depois(
      checar(
        sb()
          .from("mensagens")
          .insert({ paciente_id: pacienteId, de, texto, acoes: acoesChat ?? null }),
      ),
    ).then(() => undefined),
  marcarNotificacoesLidas: (pacienteId) => depois(checar(sb().from("notificacoes").update({ lida: true }).eq("paciente_id", pacienteId).eq("lida", false))).then(() => undefined),

  entrarEquipe: async (email, senha) => {
    await checar(sb().auth.signInWithPassword({ email: email.trim(), password: senha }));
    const papel = await checar(sb().rpc("papel_equipe"));
    if (!papel) {
      await sb().auth.signOut();
      throw new Error("Este login não faz parte da equipe.");
    }
    await carregar();
  },
  sairEquipe: async () => {
    await sb().auth.signOut();
    await carregar();
  },
  verComo: () => undefined,

  marcarConversaLida: (pacienteId) =>
    depois(checar(sb().from("mensagens").update({ lida_pela_equipe: true }).eq("paciente_id", pacienteId).eq("lida_pela_equipe", false))).then(
      () => undefined,
    ),
  confirmarPagamento: (pedidoId, metodo) => rpc("confirmar_pagamento", { p_pedido: pedidoId, p_metodo: metodo }).then(() => undefined),
  registrarLinkEnviado: (consultaId) => rpc("registrar_link_enviado", { p_consulta: consultaId }).then(() => undefined),

  registrarReceitaEnviada: async (pedidoId, d) => {
    const p = lerEstado().pedidos.find((x) => x.id === pedidoId);
    if (!p) throw new Error("Pedido não encontrado.");
    const caminho = d.pdf ? await subirPdf(p.pacienteId, "receita", d.pdf) : null;
    await rpc("registrar_receita_enviada", { p_pedido: pedidoId, p_plataforma: d.plataforma, p_enviada_em: d.enviadaEm, p_observacao: d.observacao, p_pdf_path: caminho });
  },

  anexarPdf: async (receitaId, arquivo) => {
    const rx = lerEstado().receitas.find((x) => x.id === receitaId);
    if (!rx) throw new Error("Receita não encontrada.");
    const caminho = await subirPdf(rx.pacienteId, "receita", arquivo);
    await rpc("anexar_pdf_receita", { p_receita: receitaId, p_pdf_path: caminho });
  },

  naoRenovar: (pedidoId, motivo, data) => rpc("nao_renovar", { p_pedido: pedidoId, p_motivo: motivo, p_data: data }).then(() => undefined),

  alternarHorario: async (iso) => {
    const fechado = lerEstado().bloqueios.some((b) => new Date(b).getTime() === new Date(iso).getTime());
    if (fechado) await depois(checar(sb().from("agenda_bloqueios").delete().eq("inicio", iso)));
    else await depois(checar(sb().from("agenda_bloqueios").insert({ inicio: iso })));
  },

  definirDia: async (horarios, fechar) => {
    if (fechar)
      await depois(
        checar(
          sb()
            .from("agenda_bloqueios")
            .upsert(
              horarios.map((inicio) => ({ inicio })),
              { onConflict: "inicio", ignoreDuplicates: true },
            ),
        ),
      );
    else await depois(checar(sb().from("agenda_bloqueios").delete().in("inicio", horarios)));
  },

  expirarReservas: async () => {
    const n = (await checar(sb().rpc("expirar_reservas"))) as number;
    if (n) await carregar();
  },

  urlPdf: async (rx) => {
    if (!rx.pdf) return null;
    const { data, error } = await sb().storage.from("receitas").createSignedUrl(rx.pdf, 300);
    if (error) erroAmigavel(error);
    return data?.signedUrl ?? null;
  },

  urlComprovante: async (p) => {
    if (!p.comprovante) return null;
    const { data, error } = await sb().storage.from("comprovantes").createSignedUrl(p.comprovante, 300);
    if (error) erroAmigavel(error);
    return data?.signedUrl ?? null;
  },

  recarregar: () => carregar(),
};
