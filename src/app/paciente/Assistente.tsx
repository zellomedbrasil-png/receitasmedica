import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bot, Send, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { AcaoChat, PREFIXO_ALERTA, ehAlerta, useEstado } from "../dados";
import { acoes } from "../acoes";
import { avisarErro } from "../util";
import { ROTULO_ACAO, responder } from "../assistente";

const Assistente = () => {
  const e = useEstado();
  const nav = useNavigate();
  const pid = e.pacienteLogadoId!;
  const msgs = e.mensagens.filter((m) => m.pacienteId === pid && !ehAlerta(m));
  const [texto, setTexto] = useState("");
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length]);

  const enviar = async (t: string) => {
    if (!t.trim()) return;
    setTexto("");
    try {
      await acoes.enviarMensagem(pid, "paciente", t.trim());
      const r = responder(t);
      await new Promise((ok) => setTimeout(ok, 400));
      await acoes.enviarMensagem(pid, "assistente", r.texto, r.acoes);
      if (r.alerta) {
        const p = e.pacientes.find((x) => x.id === pid);
        await acoes.enviarMensagem(pid, "assistente", `${PREFIXO_ALERTA} No assistente, ${p?.nome ?? "o paciente"} escreveu: “${t.trim()}”. Fale com o paciente agora pelo WhatsApp ${p?.whatsapp ?? ""}.`);
      }
    } catch (err) {
      avisarErro(err);
    }
  };

  const clicarAcao = (a: AcaoChat) => {
    if (a === "humano") {
      void acoes
        .enviarMensagem(pid, "paciente", "Quero falar com a equipe.")
        .then(() => acoes.enviarMensagem(pid, "assistente", "Certo, a equipe já foi avisada e responde aqui de segunda a sexta, das 10h às 20h."))
        .catch(avisarErro);
      return;
    }
    nav(ROTULO_ACAO[a].rota);
  };

  return (
    <div className="flex h-[calc(100dvh-250px)] min-h-[360px] flex-col">
      <div className="mb-3 flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold tracking-tight text-slate-900">Assistente receitas.site</p>
          <p className="text-xs text-slate-500">Responde na hora · a equipe entra quando precisa</p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto rounded-[22px] bg-white/[0.03] p-4 ring-1 ring-white/[0.08]">
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex flex-col", m.de === "paciente" ? "items-end" : "items-start")}>
            {m.de === "equipe" && (
              <span className="mb-1 flex items-center gap-1 text-xs font-medium text-sky-700">
                <UserRound className="h-3 w-3" /> Equipe
              </span>
            )}
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed",
                m.de === "paciente"
                  ? "rounded-br-sm bg-emerald-600 text-white"
                  : m.de === "equipe"
                    ? "rounded-bl-sm bg-sky-50 text-slate-800"
                    : "rounded-bl-sm bg-slate-100 text-slate-800",
              )}
            >
              {m.texto}
            </div>
            {m.acoes && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.acoes.map((a) => (
                  <button
                    key={a}
                    onClick={() => clicarAcao(a)}
                    className="rounded-full border border-emerald-200 min-h-[44px] px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                  >
                    {ROTULO_ACAO[a].rotulo}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={fim} />
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          void enviar(texto);
        }}
      >
        <Input placeholder="Escreva sua mensagem" value={texto} onChange={(ev) => setTexto(ev.target.value)} className="h-11" />
        <Button type="submit" size="icon" className="h-11 w-11 shrink-0 rounded-full" aria-label="Enviar">
          <Send className="h-4 w-4" />
        </Button>
      </form>
      <p className="mt-2 text-center text-xs text-slate-400">O assistente não dá orientação médica. Em emergência, ligue 192.</p>
    </div>
  );
};

export default Assistente;
