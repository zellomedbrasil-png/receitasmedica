import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { acoes } from "../acoes";
import { avisarErro } from "../util";

const CONDICOES = ["Pressão alta", "Diabetes", "Colesterol", "Tireoide", "Outro"];

/**
 * Caixa para incluir um remédio ali mesmo, sem mandar o paciente para outra tela.
 * Usada na renovação (antes ficava no cadastro e no Perfil).
 */
const NovoRemedio = ({ pacienteId, destaque = false, aoAbrir }: { pacienteId: string; destaque?: boolean; aoAbrir?: (aberto: boolean) => void }) => {
  // Quem chegou sem nenhum remédio fica com a caixa aberta para incluir vários seguidos.
  const [fixo] = useState(destaque);
  const [aberto, setAberto] = useState(destaque);
  // Avisa a tela, para o botão fixo não cobrir os campos.
  useEffect(() => {
    aoAbrir?.(aberto);
    return () => aoAbrir?.(false);
  }, [aberto, aoAbrir]);
  const [novo, setNovo] = useState({ nome: "", posologia: "", condicao: "" });
  const [faltaCondicao, setFaltaCondicao] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const input = "h-12 rounded-xl text-base";

  if (!aberto)
    return (
      <Button variant="outline" className="h-[46px] w-full rounded-full border-dashed text-base" onClick={() => setAberto(true)}>
        <Plus className="h-4 w-4" /> Incluir outro remédio
      </Button>
    );

  const incluir = async () => {
    if (!novo.nome.trim()) return;
    if (!novo.condicao) return setFaltaCondicao(true);
    setOcupado(true);
    try {
      await acoes.incluirRemedio(pacienteId, { nome: novo.nome.trim(), posologia: novo.posologia.trim(), condicao: novo.condicao });
      setNovo({ nome: "", posologia: "", condicao: "" });
      if (!fixo) setAberto(false);
    } catch (err) {
      avisarErro(err);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-dashed border-slate-300 bg-white p-4">
      <p className="text-sm text-slate-500">Copie da caixa ou da receita antiga.</p>
      <Input className={input} placeholder="Nome e dose (ex.: Losartana 50 mg)" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
      <Input className={input} placeholder="Como toma (ex.: 1 de manhã)" value={novo.posologia} onChange={(e) => setNovo({ ...novo, posologia: e.target.value })} />
      <p className="text-[0.95em] font-semibold text-slate-900">Este remédio é para quê?</p>
      <div className="flex flex-wrap gap-2">
        {CONDICOES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={novo.condicao === c}
            onClick={() => {
              setNovo({ ...novo, condicao: c });
              setFaltaCondicao(false);
            }}
            className={cn("min-h-11 rounded-full px-4 py-2 text-sm font-medium", novo.condicao === c ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600")}
          >
            {c}
          </button>
        ))}
      </div>
      {faltaCondicao && <p role="alert" className="text-sm font-semibold text-amber-800">Toque em uma das opções acima para dizer para que serve.</p>}
      <Button variant="outline" className="h-[46px] w-full rounded-full" onClick={() => void incluir()} disabled={!novo.nome.trim() || ocupado}>
        {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Adicionar remédio
      </Button>
    </div>
  );
};

export default NovoRemedio;
