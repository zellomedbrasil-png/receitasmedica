import { useEffect, useSyncExternalStore } from "react";
import { MODO_BANCO, lerEstado } from "../dados";
import { supabase } from "../banco";
import { URL_APP } from "../base";
import type { Capa } from "./Capas";
import { MODELOS } from "./modelos";

/**
 * Publicações da Comunidade (feed de saúde do app).
 *
 * Quem publica (Dr. Roberto, 31/12/2026): a equipe escreve, só o médico aprova.
 * O banco garante a regra (supabase/migrations/20261231120000_comunidade.sql);
 * na demonstração ela é imitada aqui, com os dados só neste navegador.
 *
 * Regras de conteúdo: só educação e notícia, com fonte; sem propaganda de remédio de
 * receita ao público (RDC Anvisa 96/2008), sem marca, sem promessa de resultado e sem
 * caso de paciente (Res. CFM 2.336/2023).
 */
export const TEMAS = ["Saúde", "Medicamentos", "Notícias"] as const;
export type Tema = (typeof TEMAS)[number];
export type StatusPub = "rascunho" | "aguardando" | "devolvida" | "publicada" | "arquivada";

export type Texto = {
  tema: Tema;
  capa: Capa;
  /** Foto enviada pela equipe: caminho no banco ou arquivo na demonstração. Sem foto, vale o desenho da capa. */
  imagem?: string;
  titulo: string;
  resumo: string;
  topicos: string[];
  final?: string;
  fonte: { nome: string; url: string };
};

export type Publicacao = Texto & {
  id: string;
  data: string; // ISO
  status: StatusPub;
  versao: number;
  autor: string;
  motivo: string;
  /** Modelo da demonstração, ainda sem revisão. */
  modelo?: boolean;
};

export const LIMITES = { titulo: 80, resumo: 240, final: 500, topicos: 8 };

/** O que falta para enviar à aprovação (ou null). */
export const faltando = (t: Texto): string | null => {
  if (t.titulo.trim().length < 5) return "Escreva o título.";
  if (t.resumo.trim().length < 10) return "Escreva o resumo.";
  if (!t.fonte.nome.trim()) return "Informe a fonte.";
  if (!/^https?:\/\/\S+$/.test(t.fonte.url.trim())) return "Cole o link da fonte, começando com https://";
  return null;
};

/* ─── Guarda das publicações ─── */
const CHAVE_DEMO = "receitas-comunidade-demo";
type Guarda = { lista: Publicacao[]; carregando: boolean; erro: boolean };

const exemplo = (): Publicacao[] =>
  MODELOS.map((m, i) => ({
    ...m,
    id: `modelo-${i + 1}`,
    data: "2026-12-31T12:00:00-03:00",
    // O último fica na fila, para mostrar a aprovação no painel.
    status: i === MODELOS.length - 1 ? "aguardando" : "publicada",
    versao: 1,
    autor: "Equipe",
    motivo: "",
    modelo: true,
  }));

const lerDemo = (): Publicacao[] => {
  try {
    const v = JSON.parse(window.localStorage.getItem(CHAVE_DEMO) ?? "null");
    if (Array.isArray(v)) return v;
  } catch {
    // dados corrompidos: volta ao exemplo
  }
  return exemplo();
};

let guarda: Guarda = MODO_BANCO ? { lista: [], carregando: true, erro: false } : { lista: lerDemo(), carregando: false, erro: false };
const ouvintesPub = new Set<() => void>();
const trocar = (g: Guarda) => {
  guarda = g;
  ouvintesPub.forEach((f) => f());
};

const salvarDemo = (lista: Publicacao[]) => {
  try {
    window.localStorage.setItem(CHAVE_DEMO, JSON.stringify(lista));
  } catch {
    throw new Error("Sem espaço neste navegador. Use uma imagem menor.");
  }
  trocar({ lista, carregando: false, erro: false });
};

export const restaurarComunidade = () => salvarDemo(exemplo());

if (typeof window !== "undefined" && !MODO_BANCO)
  window.addEventListener("storage", (ev) => {
    if (ev.key === CHAVE_DEMO) trocar({ lista: lerDemo(), carregando: false, erro: false });
  });

type Linha = Record<string, unknown>;
const txt = (v: unknown) => (v == null ? "" : String(v));
const daLinha = (l: Linha): Publicacao => ({
  id: txt(l.id),
  tema: l.tema as Tema,
  capa: l.capa as Capa,
  imagem: txt(l.imagem_path) || undefined,
  titulo: txt(l.titulo),
  resumo: txt(l.resumo),
  topicos: (l.topicos as string[]) ?? [],
  final: txt(l.final),
  fonte: { nome: txt(l.fonte_nome), url: txt(l.fonte_url) },
  data: txt(l.publicado_em ?? l.criado_em),
  status: (l.status as StatusPub) ?? "publicada",
  versao: Number(l.versao ?? 1),
  autor: txt(l.autor_nome),
  motivo: txt(l.motivo),
});

/** Lê do banco. A equipe vê tudo; o paciente e o visitante, só o que está publicado. */
const carregar = async (equipe: boolean) => {
  if (!supabase) return;
  const { data, error } = equipe
    ? await supabase.from("publicacoes").select("*").order("criado_em", { ascending: false })
    : await supabase.from("publicacoes_publicas").select("*").order("publicado_em", { ascending: false });
  if (error) {
    console.error("Erro ao ler a Comunidade", error);
    trocar({ ...guarda, carregando: false, erro: true });
  } else trocar({ lista: (data as Linha[]).map(daLinha), carregando: false, erro: false });
};

export const usePublicacoes = (equipe = false) => {
  useEffect(() => {
    void carregar(equipe);
    const t = setInterval(() => document.visibilityState === "visible" && void carregar(equipe), 60_000);
    return () => clearInterval(t);
  }, [equipe]);
  const g = useSyncExternalStore(
    (f) => {
      ouvintesPub.add(f);
      return () => ouvintesPub.delete(f);
    },
    () => guarda,
  );
  return equipe ? g : { ...g, lista: g.lista.filter((p) => p.status === "publicada").sort((a, b) => b.data.localeCompare(a.data)) };
};

/* ─── Ações do painel ─── */
const rpc = async (nome: string, args: Linha) => {
  const { error } = await supabase!.rpc(nome, args);
  if (error) throw new Error(/violates check constraint/.test(error.message) ? "Confira o tamanho dos textos e o link da fonte." : error.message);
  await carregar(true);
};

const souMedico = () => lerEstado().equipe?.papel === "medico";

export const salvarPublicacao = async (id: string | null, t: Texto, enviar: boolean) => {
  const topicos = t.topicos.map((x) => x.trim()).filter(Boolean);
  if (enviar) {
    const f = faltando(t);
    if (f) throw new Error(f);
  }
  if (MODO_BANCO)
    return rpc("salvar_publicacao", {
      p_id: id,
      p_dados: { tema: t.tema, titulo: t.titulo, resumo: t.resumo, topicos, final: t.final ?? "", fonteNome: t.fonte.nome, fonteUrl: t.fonte.url, capa: t.capa, imagem: t.imagem ?? "" },
      p_enviar: enviar,
    });
  const antes = guarda.lista.find((p) => p.id === id);
  if (antes && (antes.status === "publicada" || antes.status === "arquivada") && !souMedico()) throw new Error("Esta publicação já foi aprovada. Só o médico altera.");
  const nova: Publicacao = {
    ...t,
    topicos,
    id: id ?? `demo-${Date.now()}`,
    data: new Date().toISOString(),
    status: enviar ? "aguardando" : "rascunho",
    versao: (antes?.versao ?? 0) + 1,
    autor: antes?.autor || lerEstado().equipe?.nome || "Equipe",
    motivo: enviar ? "" : (antes?.motivo ?? ""),
  };
  salvarDemo([nova, ...guarda.lista.filter((p) => p.id !== id)]);
};

export const decidirPublicacao = async (p: Publicacao, acao: "publicar" | "devolver" | "tirar", motivo = "") => {
  if (MODO_BANCO) return rpc("decidir_publicacao", { p_id: p.id, p_versao: p.versao, p_acao: acao, p_motivo: motivo });
  if (!souMedico()) throw new Error("Só o médico decide o que é publicado.");
  if (guarda.lista.find((x) => x.id === p.id)?.versao !== p.versao) throw new Error("O texto mudou depois que você abriu. Leia de novo antes de decidir.");
  const status: StatusPub = acao === "publicar" ? "publicada" : acao === "devolver" ? "devolvida" : "arquivada";
  salvarDemo(guarda.lista.map((x) => (x.id === p.id ? { ...x, status, motivo, modelo: false, data: acao === "publicar" ? new Date().toISOString() : x.data } : x)));
};

/** Reduz a foto (isso também retira a localização gravada pelo celular) e guarda. */
export const enviarImagem = async (arquivo: File): Promise<string> => {
  let img: ImageBitmap;
  try {
    img = await createImageBitmap(arquivo);
  } catch {
    throw new Error("Não consegui abrir a imagem. Use JPG ou PNG.");
  }
  const lado = Math.min(img.width, img.height);
  const fim = Math.min(lado, MODO_BANCO ? 1080 : 640);
  const c = document.createElement("canvas");
  c.width = c.height = fim;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, fim, fim);
  ctx.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, fim, fim);
  if (!supabase) return c.toDataURL("image/jpeg", 0.8);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("Não consegui preparar a imagem.");
  const nome = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("comunidade").upload(nome, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error(error.message);
  return nome;
};

export const urlImagem = (imagem: string) => (supabase ? supabase.storage.from("comunidade").getPublicUrl(imagem).data.publicUrl : imagem);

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
