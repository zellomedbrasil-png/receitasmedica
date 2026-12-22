import { useState } from "react";
import { CheckCircle2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLANO, acoes, consultasDoPlanoNoMes, dataCurta, reais, useEstado } from "../dados";
import { Cartao, Selo, Titulo } from "../ui";
import { r } from "../base";

const Assinatura = () => {
  const e = useEstado();
  const pid = e.pacienteLogadoId!;
  const a = e.assinaturas.find((x) => x.pacienteId === pid);
  const [trocando, setTrocando] = useState(false);
  const [final, setFinal] = useState("");
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const ativa = a?.status === "ativa";

  return (
    <div className="space-y-4">
      <Titulo voltar={r("/perfil")} sub="Veja e altere o seu plano, o cartão e os pagamentos.">Assinatura</Titulo>

      <Cartao className={ativa ? "border-emerald-200" : ""}>
        <div className="flex items-center justify-between">
          <p className="font-semibold text-slate-900">{PLANO.nome}</p>
          {ativa ? <Selo cor="verde">Ativo</Selo> : a?.status === "cancelada" ? <Selo cor="vermelho">Cancelado</Selo> : <Selo>Sem plano</Selo>}
        </div>
        <p className="mt-1 text-2xl font-bold text-slate-900">
          {reais(PLANO.valor)}
          <span className="text-sm font-normal text-slate-500">/mês</span>
        </p>
        <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
          {[
            PLANO.renovacoesIncluidas.charAt(0).toUpperCase() + PLANO.renovacoesIncluidas.slice(1),
            "Teleconsulta pelo Google Meet",
            "Receitas guardadas no app",
            "Assistente e equipe pelo chat",
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> {t}
            </li>
          ))}
        </ul>
        {ativa ? (
          <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            <p>Ativo desde {a?.desde && dataCurta(a.desde)}</p>
            <p>Próxima cobrança: {a?.proximaCobranca && dataCurta(a.proximaCobranca)}</p>
            <p>
              Teleconsulta deste mês: {consultasDoPlanoNoMes(e, pid) >= PLANO.consultasPorMes ? "já usada" : "disponível"}
            </p>
          </div>
        ) : (
          <Button className="mt-4 h-11 w-full" onClick={() => acoes.assinarPlano(pid)}>
            {a?.status === "cancelada" ? "Reativar plano" : "Assinar plano"}
          </Button>
        )}
      </Cartao>

      {ativa && (
        <Cartao>
          <p className="font-semibold text-slate-900">Forma de pagamento</p>
          <div className="mt-2 flex items-center gap-3 text-sm text-slate-600">
            <CreditCard className="h-5 w-5 text-slate-400" /> Cartão final {a?.cartaoFinal}
          </div>
          {trocando ? (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(ev) => {
                ev.preventDefault();
                if (final.length === 4) acoes.trocarCartao(pid, final);
                setTrocando(false);
                setFinal("");
              }}
            >
              <Input placeholder="Últimos 4 dígitos (demonstração)" maxLength={4} inputMode="numeric" value={final} onChange={(ev) => setFinal(ev.target.value.replace(/\D/g, ""))} />
              <Button type="submit">Salvar</Button>
            </form>
          ) : (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setTrocando(true)}>
              Trocar cartão
            </Button>
          )}
        </Cartao>
      )}

      <Cartao>
        <p className="font-semibold text-slate-900">Pagamentos</p>
        {a?.pagamentos.length ? (
          <ul className="mt-2 divide-y divide-slate-100">
            {a.pagamentos.map((pg) => (
              <li key={pg.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-slate-600">{dataCurta(pg.em)}</span>
                <span className="text-slate-900">{reais(pg.valor)}</span>
                <span className="text-xs text-slate-400">{pg.metodo === "pix" ? "Pix" : "Cartão"}</span>
                <Selo cor={pg.status === "pago" ? "verde" : "amarelo"}>{pg.status === "pago" ? "Pago" : "Pendente"}</Selo>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">Nenhum pagamento ainda.</p>
        )}
      </Cartao>

      {ativa &&
        (confirmarCancelar ? (
          <Cartao className="border-red-200 bg-red-50">
            <p className="text-sm text-red-800">O plano fica ativo até o fim do mês já pago e não renova mais. Confirmar?</p>
            <div className="mt-3 flex gap-2">
              <Button variant="destructive" size="sm" onClick={() => (acoes.cancelarPlano(pid), setConfirmarCancelar(false))}>
                Cancelar plano
              </Button>
              <Button variant="outline" size="sm" onClick={() => setConfirmarCancelar(false)}>
                Voltar
              </Button>
            </div>
          </Cartao>
        ) : (
          <button className="block w-full text-center text-xs text-slate-400 underline" onClick={() => setConfirmarCancelar(true)}>
            Cancelar assinatura
          </button>
        ))}
    </div>
  );
};

export default Assinatura;
