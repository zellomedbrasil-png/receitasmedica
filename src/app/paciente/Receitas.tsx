import { useState } from "react";
import { Link } from "react-router-dom";
import { Download, FileCheck2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROTULO_PLATAFORMA, Receita, dataCurta, useEstado } from "../dados";
import { acoes } from "../acoes";
import { r } from "../base";
import { Cartao, Selo, Titulo } from "../ui";
import { avisarErro } from "../util";

/** Abre o PDF assinado (no banco, por um link temporário de 5 minutos). */
export const BotaoPdf = ({ receita, className }: { receita: Receita; className?: string }) => {
  const [abrindo, setAbrindo] = useState(false);
  if (!receita.pdf) return null;
  const abrir = async () => {
    setAbrindo(true);
    // Abre a aba antes da espera, para o navegador do celular não bloquear.
    const aba = window.open("", "_blank");
    try {
      const url = await acoes.urlPdf(receita);
      if (!url) throw new Error("PDF não encontrado.");
      if (aba) aba.location.href = url;
      else window.location.href = url;
    } catch (err) {
      aba?.close();
      avisarErro(err);
    } finally {
      setAbrindo(false);
    }
  };
  return (
    <Button variant="outline" className={className} onClick={abrir} disabled={abrindo}>
      {abrindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Baixar PDF assinado
    </Button>
  );
};

/**
 * Receitas enviadas. A receita digital é emitida na plataforma externa e chega
 * ao paciente por WhatsApp ou e-mail; aqui fica o registro e, quando o médico
 * anexa, a cópia em PDF.
 */
const Receitas = () => {
  const e = useEstado();
  const lista = e.receitas.filter((x) => x.pacienteId === e.pacienteLogadoId);
  return (
    <div>
      <Titulo sub="A receita digital chega no seu WhatsApp ou e-mail, com assinatura eletrônica. Aqui fica o registro de cada envio.">Receitas</Titulo>
      <div className="space-y-3">
        {lista.length === 0 && (
          <Cartao className="text-center text-slate-500">
            Nenhuma receita enviada ainda. Depois da teleconsulta, o envio aparece aqui.
            <Button asChild className="mt-4 h-12 w-full rounded-2xl">
              <Link to={r("/renovar")}>Pedir renovação</Link>
            </Button>
          </Cartao>
        )}
        {lista.map((rx) => (
          <Cartao key={rx.id}>
            <div className="flex items-start gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900">Receita enviada em {dataCurta(rx.enviadaEm)}</p>
                {rx.plataforma && <p className="text-sm text-slate-500">Emitida pela {ROTULO_PLATAFORMA[rx.plataforma]}</p>}
                {rx.observacao && <p className="mt-0.5 text-sm text-slate-500">{rx.observacao}</p>}
              </div>
              <Selo cor="verde">Enviada</Selo>
            </div>
            {rx.pdf ? (
              <BotaoPdf receita={rx} className="mt-4 h-11 w-full rounded-xl" />
            ) : (
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                <Mail className="h-4 w-4 shrink-0" /> Procure a mensagem da plataforma de receita digital no seu WhatsApp ou e-mail.
              </p>
            )}
          </Cartao>
        ))}
      </div>
    </div>
  );
};

export default Receitas;
