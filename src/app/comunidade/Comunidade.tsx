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
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-5 pb-5 pt-12">
      <h2 className="text-balance text-[1.4em] font-extrabold leading-tight tracking-tight text-white">{p.titulo}</h2>
    </div>
  </div>
);

const Cabecalho = ({ p }: { p: Publicacao }) => (
  <div className="flex items-center gap-3 px-4 py-3">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[hsl(160,84%,39%)] text-[#0F1115]">
      <Leaf className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block font-bold text-slate-900">receitas.site</span>
      <span className="block text-xs text-slate-500">
        {p.tema} · {dataBr(p.data)}
      </span>
    </span>
    {p.modelo && <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Modelo</span>}
  </div>
);

const Acoes = ({ p }: { p: Publicacao }) => {
  const salvo = useSalvos().includes(p.id);
  const estilo = "flex min-h-12 flex-auto items-center justify-center gap-2 rounded-xl px-3 font-semibold transition active:scale-[0.97]";
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => void compartilhar(p)} className={cn(estilo, "bg-emerald-50 text-emerald-700")}>
        <Share2 className="h-5 w-5" /> Compartilhar
      </button>
      <button type="button" onClick={() => alternarSalvo(p.id)} aria-pressed={salvo} className={cn(estilo, "bg-slate-100 text-slate-700")}>
        <Bookmark className={cn("h-5 w-5", salvo && "fill-current text-emerald-600")} /> {salvo ? "Salvo" : "Salvar"}
      </button>
    </div>
  );
};

const FaleConosco = ({ titulo }: { titulo?: string }) => (
  <Cartao>
    <p className="font-bold text-slate-900">{titulo ? "Ficou com dúvida?" : "Sobre o que você quer ler?"}</p>
    <p className="mt-1 text-[0.95em] text-slate-500">
      {titulo ? "Fale com a nossa equipe no WhatsApp." : "Mande sua sugestão para a nossa equipe no WhatsApp."} A conversa é privada e não substitui a consulta.
    </p>
    <a
      href={linkWhatsappClinica(titulo ? `Olá! Li "${titulo}" na Comunidade do app e tenho uma dúvida.` : "Olá! Tenho uma sugestão de assunto para a Comunidade do app.")}
      target="_blank"
      rel="noreferrer"
      className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 font-semibold text-slate-700"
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
      <Titulo sub="Saúde, remédios e notícias em textos curtos, com a fonte.">Comunidade</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["Tudo", ...TEMAS, "Salvos"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => setFiltro(f)}
            className={cn("min-h-11 rounded-full px-4 text-[0.9em] font-semibold", filtro === f ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700")}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-5">
        {lista.map((p) => (
          <article key={p.id}>
            <Cartao className="overflow-hidden p-0">
              <Link to={r(`/comunidade/${p.id}`)} className="block">
                <Cabecalho p={p} />
                <Imagem p={p} />
                <p className="px-4 pt-4 text-slate-700">
                  {p.resumo} <span className="whitespace-nowrap font-semibold text-emerald-600">Ler mais</span>
                </p>
              </Link>
              <div className="p-4">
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
          <div className="p-5">
            <p className="text-lg leading-relaxed text-slate-800">{p.resumo}</p>
            {p.topicos.length > 0 && <ol className="mt-4 space-y-3">
              {p.topicos.map((t, i) => (
                <li key={t} className="flex gap-3 text-slate-700">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">{i + 1}</span>
                  <span className="leading-relaxed">{t}</span>
                </li>
              ))}
            </ol>}
            {p.final && <p className="mt-4 rounded-2xl bg-slate-100 p-4 leading-relaxed text-slate-700">{p.final}</p>}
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
        <header className="sticky top-0 z-20 flex items-center justify-between bg-slate-50/85 px-5 py-3 backdrop-blur-md">
          <Logo pequeno />
          <Button asChild className="h-11 rounded-xl font-semibold">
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
      <Cartao className="flex items-center gap-4 p-3">
        {p && (
          <span className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
            <Figura p={p} className="h-full w-full" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold text-slate-900">Comunidade</span>
          <span className="block text-sm leading-snug text-slate-500">{p ? p.titulo : "Saúde, remédios e notícias"}</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
      </Cartao>
    </Link>
  );
};
