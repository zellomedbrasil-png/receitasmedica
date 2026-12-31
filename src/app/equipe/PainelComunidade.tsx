import { useState } from "react";
import { ArrowLeft, Check, ImagePlus, Loader2, PenLine, Plus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { CartaoPublicacao } from "../comunidade/Comunidade";
import { Capa, ImagemCapa } from "../comunidade/Capas";
import { LIMITES, Publicacao, StatusPub, TEMAS, Texto, decidirPublicacao, enviarImagem, faltando, salvarPublicacao, urlImagem } from "../comunidade/publicacoes";
import { Cartao, Selo } from "../ui";
import "../tema-site.css";
import { avisarErro } from "../util";

const ROTULO: Record<StatusPub, string> = { rascunho: "Rascunho", aguardando: "Aguardando aprovação", devolvida: "Devolvida", publicada: "Publicada", arquivada: "Fora do ar" };
const COR = { rascunho: "cinza", aguardando: "amarelo", devolvida: "vermelho", publicada: "verde", arquivada: "cinza" } as const;

const CAPAS: [Capa, string][] = [
  ["pressao", "Pressão"],
  ["guardar", "Armário"],
  ["receita", "Receita digital"],
  ["descarte", "Descarte"],
  ["antibiotico", "Antibiótico"],
  ["controlado", "Controlado"],
];

const VAZIO: Texto = { tema: "Saúde", capa: "pressao", titulo: "", resumo: "", topicos: [""], final: "", fonte: { nome: "", url: "" } };

const useOcupado = () => {
  const [ocupado, setOcupado] = useState(false);
  const rodar = async (f: () => Promise<unknown>, depois?: () => void) => {
    setOcupado(true);
    try {
      await f();
      depois?.();
    } catch (err) {
      avisarErro(err);
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, rodar };
};

const Campo = ({ rotulo, dica, children }: { rotulo: string; dica?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="flex justify-between gap-2 text-sm font-semibold text-slate-800">
      {rotulo} {dica && <span className="font-normal text-slate-500">{dica}</span>}
    </span>
    <span className="mt-1 block">{children}</span>
  </label>
);

/* ─── Escrever ─── */
const Editor = ({ inicial, fechar }: { inicial: Publicacao | null; fechar: () => void }) => {
  const [t, setT] = useState<Texto>(inicial ? { ...inicial, topicos: inicial.topicos.length ? inicial.topicos : [""] } : VAZIO);
  const { ocupado, rodar } = useOcupado();
  const mudar = (c: Partial<Texto>) => setT((x) => ({ ...x, ...c }));
  const falta = faltando(t);
  const previa: Publicacao = {
    ...t,
    titulo: t.titulo || "Título da publicação",
    resumo: t.resumo || "O resumo aparece aqui.",
    topicos: t.topicos.filter((x) => x.trim()),
    id: "previa",
    data: new Date().toISOString(),
    status: "rascunho",
    versao: 1,
    autor: "",
    motivo: "",
  };
  return (
    <div>
      <button onClick={fechar} className="-mt-2 mb-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-slate-500">
        <ArrowLeft className="h-4 w-4" /> Comunidade
      </button>
      <h1 className="mb-4 titulo text-2xl text-slate-900 md:text-[1.75rem]">{inicial ? "Editar publicação" : "Nova publicação"}</h1>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Cartao className="space-y-5">
          {inicial?.motivo && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              <strong>O médico pediu:</strong> {inicial.motivo}
            </p>
          )}
          {inicial?.status === "publicada" && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Ao salvar, ela sai do ar até ser aprovada de novo.</p>}
          <div>
            <p className="text-sm font-semibold text-slate-800">Tema</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {TEMAS.map((x) => (
                <Button key={x} type="button" size="sm" variant={t.tema === x ? "default" : "outline"} aria-pressed={t.tema === x} onClick={() => mudar({ tema: x })}>
                  {x}
                </Button>
              ))}
            </div>
          </div>
          <Campo rotulo="Título" dica={`${t.titulo.length}/${LIMITES.titulo}`}>
            <Input value={t.titulo} maxLength={LIMITES.titulo} placeholder="Ex.: Como medir a pressão em casa" onChange={(ev) => mudar({ titulo: ev.target.value })} />
          </Campo>
          <div>
            <p className="text-sm font-semibold text-slate-800">Imagem</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {CAPAS.map(([c, nome]) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Desenho: ${nome}`}
                  aria-pressed={!t.imagem && t.capa === c}
                  onClick={() => mudar({ capa: c, imagem: undefined })}
                  className={cn("h-16 w-16 overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-[#0F1115]", !t.imagem && t.capa === c ? "ring-emerald-600" : "ring-transparent")}
                >
                  <ImagemCapa mini capa={c} className="h-full w-full" />
                </button>
              ))}
              {t.imagem && <img src={urlImagem(t.imagem)} alt="Imagem enviada" className="h-16 w-16 rounded-xl object-cover ring-2 ring-emerald-600 ring-offset-2 ring-offset-[#0F1115]" />}
              <label className="flex h-16 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-semibold text-slate-700 focus-within:ring-2 focus-within:ring-emerald-600">
                {ocupado ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />} Enviar imagem
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={ocupado}
                  onChange={(ev) => {
                    const f = ev.target.files?.[0];
                    ev.target.value = "";
                    if (f) void rodar(async () => mudar({ imagem: await enviarImagem(f) }));
                  }}
                />
              </label>
            </div>
            <p className="mt-2 text-sm text-slate-500">Não use foto de paciente nem embalagem de remédio. A imagem é cortada em quadrado.</p>
          </div>
          <Campo rotulo="Resumo" dica={`${t.resumo.length}/${LIMITES.resumo}`}>
            <Textarea value={t.resumo} maxLength={LIMITES.resumo} rows={3} placeholder="Uma ou duas frases que aparecem no feed." onChange={(ev) => mudar({ resumo: ev.target.value })} />
          </Campo>
          <div>
            <p className="text-sm font-semibold text-slate-800">Passos ou pontos principais</p>
            <div className="mt-1 space-y-2">
              {t.topicos.map((x, i) => (
                <div key={i} className="flex gap-2">
                  <Input aria-label={`Ponto ${i + 1}`} value={x} placeholder={`Ponto ${i + 1}`} onChange={(ev) => mudar({ topicos: t.topicos.map((y, k) => (k === i ? ev.target.value : y)) })} />
                  <Button type="button" variant="outline" size="icon" className="shrink-0" aria-label={`Retirar ponto ${i + 1}`} onClick={() => mudar({ topicos: t.topicos.filter((_, k) => k !== i) })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {t.topicos.length < LIMITES.topicos && (
                <Button type="button" variant="outline" size="sm" onClick={() => mudar({ topicos: [...t.topicos, ""] })}>
                  <Plus className="h-4 w-4" /> Incluir ponto
                </Button>
              )}
            </div>
          </div>
          <Campo rotulo="Observação final" dica="opcional">
            <Textarea value={t.final ?? ""} maxLength={LIMITES.final} rows={3} onChange={(ev) => mudar({ final: ev.target.value })} />
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Fonte">
              <Input value={t.fonte.nome} placeholder="Ex.: Ministério da Saúde" onChange={(ev) => mudar({ fonte: { ...t.fonte, nome: ev.target.value } })} />
            </Campo>
            <Campo rotulo="Link da fonte">
              <Input type="url" value={t.fonte.url} placeholder="https://" onChange={(ev) => mudar({ fonte: { ...t.fonte, url: ev.target.value } })} />
            </Campo>
          </div>
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Antes de enviar, confira: sem marca de remédio, sem promessa de resultado e sem caso de paciente.</p>
          <div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={ocupado || !!falta} onClick={() => rodar(() => salvarPublicacao(inicial?.id ?? null, t, true), fechar)}>
                Enviar para aprovação
              </Button>
              <Button variant="outline" disabled={ocupado || t.titulo.trim().length < 5 || t.resumo.trim().length < 10} onClick={() => rodar(() => salvarPublicacao(inicial?.id ?? null, t, false), fechar)}>
                Salvar rascunho
              </Button>
            </div>
            {falta && <p className="mt-2 text-sm text-slate-500">Para enviar: {falta}</p>}
          </div>
        </Cartao>
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">Como o paciente vai ver</p>
          <div className="tema-site max-w-[380px] rounded-3xl bg-[#0F1115] p-3 text-white">
            <CartaoPublicacao p={previa} previa />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── Ler e decidir ─── */
const Leitura = ({ p, medico, editar, fechar }: { p: Publicacao; medico: boolean; editar: () => void; fechar: () => void }) => {
  const [devolvendo, setDevolvendo] = useState(false);
  const [motivo, setMotivo] = useState("");
  const { ocupado, rodar } = useOcupado();
  const podeEditar = medico || !["publicada", "arquivada"].includes(p.status);
  return (
    <div>
      <button onClick={fechar} className="-mt-2 mb-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-slate-500">
        <ArrowLeft className="h-4 w-4" /> Comunidade
      </button>
      <div className="grid max-w-4xl items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="tema-site max-w-[380px] rounded-3xl bg-[#0F1115] p-3 text-white">
          <CartaoPublicacao p={p} previa />
        </div>
        <Cartao className="space-y-3">
          <Selo cor={COR[p.status]}>{ROTULO[p.status]}</Selo>
          {p.autor && <p className="text-sm text-slate-600">Escrita por {p.autor}</p>}
          {p.motivo && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{p.motivo}</p>}
          {p.status === "aguardando" && !medico && <p className="text-sm text-slate-600">O médico precisa aprovar para ela aparecer aos pacientes.</p>}
          {p.status === "aguardando" && medico && !devolvendo && (
            <div className="flex flex-wrap gap-2">
              <Button disabled={ocupado} onClick={() => rodar(() => decidirPublicacao(p, "publicar"), fechar)}>
                <Check className="h-4 w-4" /> Aprovar e publicar
              </Button>
              <Button variant="outline" disabled={ocupado} onClick={() => setDevolvendo(true)}>
                <Undo2 className="h-4 w-4" /> Pedir mudança
              </Button>
            </div>
          )}
          {devolvendo && (
            <div className="space-y-2">
              <Campo rotulo="O que precisa mudar?">
                <Textarea value={motivo} rows={3} onChange={(ev) => setMotivo(ev.target.value)} />
              </Campo>
              <div className="flex gap-2">
                <Button disabled={ocupado || !motivo.trim()} onClick={() => rodar(() => decidirPublicacao(p, "devolver", motivo.trim()), fechar)}>
                  Devolver à equipe
                </Button>
                <Button variant="outline" onClick={() => setDevolvendo(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {podeEditar && (
              <Button variant="outline" onClick={editar}>
                <PenLine className="h-4 w-4" /> Editar
              </Button>
            )}
            {p.status === "publicada" && medico && (
              <Button variant="outline" disabled={ocupado} onClick={() => rodar(() => decidirPublicacao(p, "tirar"), fechar)}>
                Tirar do ar
              </Button>
            )}
          </div>
        </Cartao>
      </div>
    </div>
  );
};

const ORDEM: StatusPub[] = ["aguardando", "devolvida", "rascunho", "publicada", "arquivada"];

/** Aba Comunidade do painel: a equipe escreve e envia; só o médico publica. */
const PainelComunidade = ({ medico, lista, erro }: { medico: boolean; lista: Publicacao[]; erro: boolean }) => {
  const [tela, setTela] = useState<{ modo: "lista" } | { modo: "ler" | "editar"; id: string } | { modo: "nova" }>({ modo: "lista" });
  // A publicação fica como foi aberta: se a equipe mudar o texto no meio, o banco recusa a aprovação.
  const [aberta, setAberta] = useState<Publicacao | null>(null);
  const voltar = () => {
    setAberta(null);
    setTela({ modo: "lista" });
  };
  if (tela.modo === "nova") return <Editor inicial={null} fechar={voltar} />;
  if (tela.modo === "editar" && aberta) return <Editor key={aberta.id} inicial={aberta} fechar={voltar} />;
  if (tela.modo === "ler" && aberta) return <Leitura key={aberta.id} p={aberta} medico={medico} fechar={voltar} editar={() => setTela({ modo: "editar", id: aberta.id })} />;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="titulo text-2xl text-slate-900 md:text-[1.75rem]">Comunidade</h1>
          <p className="mt-2 text-sm text-slate-500">{medico ? "A equipe escreve. Só aparece ao paciente o que você aprovar." : "Escreva e envie. O médico aprova antes de aparecer ao paciente."}</p>
        </div>
        <Button className="w-full sm:w-auto" onClick={() => setTela({ modo: "nova" })}>
          <Plus className="h-4 w-4" /> Nova publicação
        </Button>
      </div>
      {erro && <p className="text-sm text-red-700">Não foi possível atualizar a lista. Tentamos de novo em um minuto.</p>}
      {ORDEM.map((s) => {
        const itens = lista.filter((p) => p.status === s);
        if (!itens.length) return null;
        return (
          <section key={s}>
            <h2 className="mb-3 font-semibold tracking-tight text-slate-900">
              {ROTULO[s]} ({itens.length})
            </h2>
            <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
              {itens.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setAberta(p);
                    setTela({ modo: "ler", id: p.id });
                  }}
                  className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-0 hover:bg-white/[0.03]"
                >
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                    {p.imagem ? <img src={urlImagem(p.imagem)} alt="" className="h-full w-full object-cover" /> : <ImagemCapa mini capa={p.capa} className="h-full w-full" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{p.titulo}</span>
                    <span className="block text-sm text-slate-500">
                      {p.tema}
                      {p.autor && ` · ${p.autor}`}
                    </span>
                  </span>
                  {s === "aguardando" && medico && <span className="text-sm font-semibold text-emerald-700">Revisar</span>}
                </button>
              ))}
            </div>
          </section>
        );
      })}
      {lista.length === 0 && !erro && <p className="text-sm text-slate-500">Nenhuma publicação ainda.</p>}
    </div>
  );
};

export default PainelComunidade;
