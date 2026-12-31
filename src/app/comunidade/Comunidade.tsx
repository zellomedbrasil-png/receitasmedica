import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Bookmark, ChevronRight, ExternalLink, Leaf, Loader2, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { r } from "../base";
import { linkWhatsappClinica } from "../pagamentos";
import { AvisoDemo, Cartao, Logo, Rodape, Titulo } from "../ui";
import { ImagemCapa } from "./Capas";
import { Publicacao, TEMAS, Tema, alternarSalvo, linkPublicacao, urlImagem, usePublicacoes, useSalvos } from "./publicacoes";

const dataBr = (d: string) => new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" });

const Carregando = () => (
  <div className="grid place-items-center py-16">
    <Loader2 className="h-8 w-8 animate-spin text-emerald-600" aria-label="Carregando" />
  </div>
);

const compartilhar = async (p: Publicacao) => {
  const url = linkPublicacao(p.id);
  if (navigator.share) {
    try {
      await navigator.share({ title: p.titulo, text: p.titulo, url });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // a pessoa fechou
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${p.titulo}\n${url}`)}`, "_blank", "noopener");
};

const Figura = ({ p, className }: { p: Publicacao; className?: string }) =>
  p.imagem ? <img src={urlImagem(p.imagem)} alt="" loading="lazy" className={cn("object-cover", className)} /> : <ImagemCapa capa={p.capa} className={className} />;

const Imagem = ({ p }: { p: Publicacao }) => (
  <div className="relative aspect-square overflow-hidden">
    <Figura p={p} className="h-full w-full" />
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0E10] via-[#0B0E10]/70 to-transparent px-6 pb-7 pt-20">
      <p className="sobretitulo !text-[#34d399]">{p.tema}</p>
      <h2 className="titulo mt-2 text-[1.75em] text-white">{p.titulo}</h2>
    </div>
  </div>
);

const Cabecalho = ({ p }: { p: Publicacao }) => (
  <div className="flex items-center gap-3 px-5 py-4">
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[hsl(160,84%,39%)] text-[#0F1115]">
      <Leaf className="h-4 w-4" aria-hidden="true" />
    </span>
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block font-semibold tracking-tight text-slate-900">receitas.site</span>
      <span className="block text-xs text-slate-500">
        {dataBr(p.data)}
      </span>
    </span>
    {p.modelo && <span className="shrink-0 text-xs font-medium text-amber-800">Modelo</span>}
  </div>
);

/** Ações discretas, só ícone fino e texto, como no rodapé de uma publicação. */
const Acoes = ({ p }: { p: Publicacao }) => {
  const salvo = useSalvos().includes(p.id);
  const estilo = "inline-flex min-h-11 items-center gap-2 text-[0.9em] font-medium text-slate-600 transition active:scale-[0.97]";
  return (
    <div className="flex items-center justify-between border-t border-white/[0.07] pt-1">
      <button type="button" onClick={() => void compartilhar(p)} className={estilo}>
        <Share2 className="h-[18px] w-[18px] text-emerald-600" strokeWidth={1.75} /> Compartilhar
      </button>
      <button type="button" onClick={() => alternarSalvo(p.id)} aria-pressed={salvo} className={estilo}>
        <Bookmark className={cn("h-[18px] w-[18px] text-emerald-600", salvo && "fill-current")} strokeWidth={1.75} /> {salvo ? "Salvo" : "Salvar"}
      </button>
    </div>
  );
};

const FaleConosco = ({ titulo }: { titulo?: string }) => (
  <Cartao className="p-6">
    <p className="text-[1.1em] font-semibold tracking-tight text-slate-900">{titulo ? "Ficou com dúvida?" : "Sobre o que você quer ler?"}</p>
    <p className="mt-1 text-[0.95em] text-slate-500">
      {titulo ? "Fale com a nossa equipe no WhatsApp." : "Mande sua sugestão para a nossa equipe no WhatsApp."} A conversa é privada e não substitui a consulta.
    </p>
    <a
      href={linkWhatsappClinica(titulo ? `Olá! Li "${titulo}" na Comunidade do app e tenho uma dúvida.` : "Olá! Tenho uma sugestão de assunto para a Comunidade do app.")}
      target="_blank"
      rel="noreferrer"
      className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/[0.14] bg-white/[0.045] font-semibold text-slate-800"
    >
      <MessageCircle className="h-5 w-5" /> {titulo ? "Perguntar no WhatsApp" : "Sugerir um assunto"}
    </a>
  </Cartao>
);

/** Feed da Comunidade: publicações em cartões, como numa rede social. */
export const Comunidade = () => {
  const [filtro, setFiltro] = useState<Tema | "Tudo" | "Salvos">("Tudo");
  const salvos = useSalvos();
  const { lista: todas, carregando, erro } = usePublicacoes();
  const lista = todas.filter((p) => filtro === "Tudo" || (filtro === "Salvos" ? salvos.includes(p.id) : p.tema === filtro));
  return (
    <div>
      <Titulo sobre="Comunidade" sub="Saúde, medicamentos e notícias em leitura breve, sempre com a fonte.">
        Informação que <span className="text-emerald-600">cuida.</span>
      </Titulo>
      <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {(["Tudo", ...TEMAS, "Salvos"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => setFiltro(f)}
            className={cn("min-h-10 shrink-0 rounded-full border px-3.5 text-[0.82em] font-semibold transition", filtro === f ? "border-emerald-500/40 bg-emerald-500/[0.14] text-emerald-600" : "border-white/10 bg-white/[0.04] text-slate-600")}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-6">
        {lista.map((p) => (
          <article key={p.id}>
            <Cartao className="overflow-hidden p-0">
              <Link to={r(`/comunidade/${p.id}`)} className="block">
                <Cabecalho p={p} />
                <Imagem p={p} />
                <p className="px-5 pt-5 leading-relaxed text-slate-600">
                  {p.resumo} <span className="whitespace-nowrap font-semibold text-emerald-600">Ler mais</span>
                </p>
              </Link>
              <div className="px-5 pb-2 pt-4">
                <Acoes p={p} />
              </div>
            </Cartao>
          </article>
        ))}
        {carregando && <Carregando />}
        {!carregando && lista.length === 0 && (
          <p className="py-8 text-center text-slate-500">{erro ? "Não foi possível carregar agora. Tente de novo em um minuto." : filtro === "Salvos" ? "Toque em “Salvar” numa publicação para achar aqui depois." : "Em breve, novas publicações."}</p>
        )}
        <FaleConosco />
      </div>
    </div>
  );
};

/** A publicação inteira. Em `previa` (painel da equipe), sem os botões do paciente. */
export const CartaoPublicacao = ({ p, previa = false }: { p: Publicacao; previa?: boolean }) => (
        <Cartao className="overflow-hidden p-0">
          <Cabecalho p={p} />
          <Imagem p={p} />
          <div className="px-6 pb-3 pt-6">
            <p className="text-lg leading-relaxed text-slate-800">{p.resumo}</p>
            {p.topicos.length > 0 && <ol className="mt-6 space-y-4">
              {p.topicos.map((t, i) => (
                <li key={t} className="flex gap-3 text-slate-700">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-500/[0.14] font-mono text-xs font-bold text-emerald-600">{i + 1}</span>
                  <span className="leading-relaxed">{t}</span>
                </li>
              ))}
            </ol>}
            {p.final && <p className="mt-6 border-l-2 border-emerald-500/50 pl-4 leading-relaxed text-slate-600">{p.final}</p>}
            <a href={p.fonte.url} target="_blank" rel="noreferrer" className="mt-4 flex items-start gap-2 text-sm text-slate-500 underline">
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" /> Fonte: {p.fonte.nome}
            </a>
            <p className="mt-3 text-sm text-slate-500">Conteúdo educativo, que não substitui a consulta.</p>
            {p.modelo && <p className="mt-3 text-sm font-semibold text-amber-800">Modelo de publicação, aguardando a revisão do Dr. Roberto Arcanjo.</p>}
            {!previa && (
              <div className="mt-4">
                <Acoes p={p} />
              </div>
            )}
          </div>
        </Cartao>
);

/** Uma publicação. Abre também sem login, pelo link compartilhado. */
export const PublicacaoAberta = () => {
  const { id } = useParams();
  const { lista, carregando } = usePublicacoes();
  const p = lista.find((x) => x.id === id);
  if (!p && carregando) return <Carregando />;
  if (!p) return <Navigate to={r("/comunidade")} replace />;
  return (
    <div>
      <Link to={r("/comunidade")} className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-slate-500">
        <ArrowLeft className="h-4 w-4" /> Comunidade
      </Link>
      <article className="space-y-4">
        <CartaoPublicacao p={p} />
        <FaleConosco titulo={p.titulo} />
      </article>
    </div>
  );
};

/** Moldura para quem chega pelo link, sem entrar na conta. */
export const ComunidadePublica = ({ aberta = false }: { aberta?: boolean }) => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <AvisoDemo />
      <div className="mx-auto max-w-md">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.07] bg-slate-50/85 px-5 py-3 backdrop-blur-xl">
          <Logo pequeno />
          <Button asChild className="h-10 rounded-xl px-4 text-[0.85em]">
            <Link to={r()}>Entrar no app</Link>
          </Button>
        </header>
        <main className="px-5 pt-2">
          {aberta ? <PublicacaoAberta /> : <Comunidade />}
          <Rodape />
        </main>
      </div>
    </div>
  );
};

/** Botão da Comunidade na tela inicial, com a publicação mais recente. */
export const BotaoComunidade = () => {
  const p = usePublicacoes().lista[0];
  return (
    <Link to={r("/comunidade")} className="block transition active:scale-[0.98]">
      <Cartao className="flex items-center gap-4 p-4">
        {p && (
          <span className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
            {p.imagem ? <Figura p={p} className="h-full w-full" /> : <ImagemCapa mini capa={p.capa} className="h-full w-full" />}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="sobretitulo block">Comunidade</span>
          <span className="mt-1 block font-semibold leading-snug tracking-tight text-slate-900">{p ? p.titulo : "Saúde, remédios e notícias"}</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
      </Cartao>
    </Link>
  );
};
