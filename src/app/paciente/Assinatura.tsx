import { CheckCircle2, Sparkles } from "lucide-react";
import { PLANO, ROTULO_METODO, dataCurta, reais, useEstado } from "../dados";
import { Cartao, Selo, Titulo } from "../ui";
import { r } from "../base";

/**
 * Pagamentos do paciente e o plano mensal.
 * Lançamento: só a consulta avulsa. O plano aparece como "em breve", sem
 * contratação, até o pagamento automático entrar (ver pagamentos.ts).
 */
const Assinatura = () => {
  const e = useEstado();
  const pid = e.pacienteLogadoId!;
  const pagamentos = e.pagamentos.filter((x) => x.pacienteId === pid);

  return (
    <div className="space-y-4">
      <Titulo voltar={r("/perfil")} sub="Seus pagamentos de consulta e o plano mensal.">
        Pagamentos
      </Titulo>

      <Cartao>
        <div className="flex items-center justify-between">
          <p className="font-semibold text-slate-900">Consulta avulsa</p>
          <Selo cor="verde">Disponível</Selo>
        </div>
        <p className="mt-1 text-2xl font-bold text-slate-900">{reais(PLANO.avulsa)}</p>
        <p className="mt-2 text-sm text-slate-600">
          Pagamento único, com uma teleconsulta, seja de renovação (com todos os seus remédios contínuos elegíveis) ou consulta nova. O pagamento é combinado com a clínica pelo WhatsApp depois de reservar o horário.
        </p>
      </Cartao>

      <Cartao className="border-dashed">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-slate-900">{PLANO.nome}</p>
          <Selo cor="azul">
            <Sparkles className="mr-1 h-3 w-3" /> Em breve
          </Selo>
        </div>
        <p className="mt-1 text-2xl font-bold text-slate-400">
          {reais(PLANO.valor)}
          <span className="text-sm font-normal">/mês</span>
        </p>
        <ul className="mt-3 space-y-1.5 text-sm text-slate-500">
          {[PLANO.renovacoesIncluidas.charAt(0).toUpperCase() + PLANO.renovacoesIncluidas.slice(1), "Teleconsulta por vídeo", "Assistente e equipe pelo chat"].map((t) => (
            <li key={t} className="flex gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-slate-300" /> {t}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-400">Ainda não dá para contratar. Avisaremos pelo app quando estiver disponível.</p>
      </Cartao>

      <Cartao>
        <p className="font-semibold text-slate-900">Meus pagamentos</p>
        {pagamentos.length ? (
          <ul className="mt-2 divide-y divide-slate-100">
            {pagamentos.map((pg) => (
              <li key={pg.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="text-slate-600">{dataCurta(pg.em)}</span>
                <span className="text-slate-900">{reais(pg.valor)}</span>
                <span className="text-xs text-slate-400">{pg.metodo ? ROTULO_METODO[pg.metodo] : "—"}</span>
                <Selo cor={pg.status === "pago" ? "verde" : pg.status === "pendente" ? "amarelo" : "cinza"}>
                  {pg.status === "pago" ? "Pago" : pg.status === "pendente" ? "Aguardando" : "Cancelado"}
                </Selo>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">Nenhum pagamento ainda.</p>
        )}
      </Cartao>
    </div>
  );
};

export default Assinatura;
