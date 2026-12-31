import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, CreditCard, Download, HelpCircle, PauseCircle, PlayCircle, Plus, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { telefone, useEstado } from "../dados";
import { acoes } from "../acoes";
import { r } from "../base";
import { Cartao, Titulo } from "../ui";
import { avisarErro } from "../util";

const tentar = (p: Promise<unknown>) => p.catch(avisarErro);

type EventoInstalar = Event & { prompt: () => Promise<void> };

/** Botão "instalar app" quando o navegador oferece (Android/Chrome). No iPhone, mostra o passo a passo. */
const Instalar = () => {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [instalado, setInstalado] = useState(() => typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches);
  const ios = typeof navigator !== "undefined" && /iphone|ipad/i.test(navigator.userAgent);

  useEffect(() => {
    const f = (ev: Event) => {
      ev.preventDefault();
      setEvento(ev as EventoInstalar);
    };
    window.addEventListener("beforeinstallprompt", f);
    window.addEventListener("appinstalled", () => setInstalado(true));
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);

  if (instalado) return null;
  return (
    <Cartao className="border-emerald-200 bg-gradient-to-br from-[#123326] to-[#16191f] text-white">
      <p className="flex items-center gap-2 font-bold">
        <Download className="h-5 w-5" /> Tenha o app na tela do celular
      </p>
      {evento ? (
        <Button className="mt-3 h-[46px] w-full rounded-full" onClick={() => evento.prompt()}>
          Instalar o app
        </Button>
      ) : (
        <p className="mt-2 text-sm text-white/70">
          {ios ? "No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”." : "No menu do navegador, toque em “Instalar app” ou “Adicionar à tela inicial”."}
        </p>
      )}
    </Cartao>
  );
};

const Perfil = () => {
  const e = useEstado();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const [novo, setNovo] = useState({ nome: "", posologia: "", condicao: "" });

  const campo = (rotulo: string, valor: string) => (
    <div className="flex flex-wrap justify-between gap-x-4 py-2.5 text-[0.95em]">
      <span className="text-slate-500">{rotulo}</span>
      <span className="ml-auto min-w-0 break-words text-right font-medium text-slate-900">{valor}</span>
    </div>
  );

  const linha = (para: string, Icone: typeof HelpCircle, texto: string) => (
    <Link to={para} className="flex items-center gap-3 py-3">
      <Icone className="h-5 w-5 text-emerald-600" />
      <span className="flex-1 font-semibold text-slate-800">{texto}</span>
      <ChevronRight className="h-4 w-4 text-slate-300" />
    </Link>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-bold text-white">
          {p.nome
            .split(" ")
            .filter((_, i, a) => i === 0 || i === a.length - 1)
            .map((n) => n[0])
            .join("")}
        </div>
        <div>
          <Titulo sobre="Seu perfil">{p.nome.split(" ")[0]}</Titulo>
        </div>
      </div>

      <Instalar />

      <Cartao className="py-2">
        {linha(r("/assinatura"), CreditCard, "Pagamentos e plano mensal")}
        <div className="border-t border-slate-100" />
        {linha(r("/ajuda"), HelpCircle, "Ajuda e perguntas frequentes")}
      </Cartao>

      <Cartao className="space-y-4">
        <label className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-3 font-semibold text-slate-800">
            <Type className="h-5 w-5 text-emerald-600" /> Letra maior
          </span>
          <Switch checked={e.letraGrande} onCheckedChange={() => acoes.alternarLetraGrande()} />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="text-[0.95em] text-slate-700">Receber lembretes da clínica no WhatsApp</span>
          <Switch checked={p.lembreteWhatsapp} onCheckedChange={(v) => tentar(acoes.atualizarPaciente(p.id, { lembreteWhatsapp: v }))} />
        </label>
      </Cartao>

      <Cartao>
        <p className="mb-1 font-bold text-slate-900">Meus dados</p>
        <div className="divide-y divide-slate-100">
          {campo("Nome", p.nome)}
          {campo("WhatsApp", telefone(p.whatsapp))}
          {p.email && campo("E‑mail", p.email)}
          {campo("Nascimento", new Date(p.nascimento + "T12:00").toLocaleDateString("pt-BR"))}
          {campo("CPF", p.cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4"))}
          {campo("Alergias", p.alergias)}
        </div>
        <p className="mt-2 text-xs text-slate-400">Para corrigir nome, CPF, nascimento ou WhatsApp, fale com a equipe no chat.</p>
      </Cartao>

      <Cartao>
        <p className="font-bold text-slate-900">Remédios de uso contínuo</p>
        <ul className="mt-2 divide-y divide-slate-100">
          {p.medicamentos
            .filter((m) => m.ativo)
            .map((m) => (
              <li key={m.id} className="flex items-center gap-2 py-2.5">
                <div className="flex-1">
                  <p className="font-semibold text-slate-900">{m.nome}</p>
                  <p className="text-sm text-slate-500">
                    {[m.posologia, m.condicao].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button
                  aria-label={`Parei de usar ${m.nome}`}
                  title="Parei de usar"
                  className="min-h-[44px] flex items-center gap-1 rounded-lg p-2 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  onClick={() => tentar(acoes.alterarRemedio(m.id, { ativo: false }))}
                >
                  <PauseCircle className="h-4 w-4" /> Parei
                </button>
              </li>
            ))}
        </ul>
        {p.medicamentos.some((m) => !m.ativo) && (
          <details className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
            <summary className="cursor-pointer text-slate-500">Remédios que parei de usar</summary>
            <ul className="mt-1 divide-y divide-slate-100">
              {p.medicamentos
                .filter((m) => !m.ativo)
                .map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2 text-slate-500">
                    <span>{m.nome}</span>
                    <button className="flex items-center gap-1 text-xs font-medium text-emerald-700" onClick={() => tentar(acoes.alterarRemedio(m.id, { ativo: true }))}>
                      <PlayCircle className="h-4 w-4" /> Voltei a usar
                    </button>
                  </li>
                ))}
            </ul>
          </details>
        )}
        <p className="mt-2 text-xs text-slate-400">O histórico de remédios fica guardado no prontuário. Quem parou de usar marca “Parei”, sem apagar.</p>
        <form
          className="mt-3 space-y-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!novo.nome.trim()) return;
            void tentar(acoes.incluirRemedio(p.id, { nome: novo.nome.trim(), posologia: novo.posologia.trim(), condicao: novo.condicao.trim() }));
            setNovo({ nome: "", posologia: "", condicao: "" });
          }}
        >
          <Input className="h-12 rounded-xl" placeholder="Nome e dose (ex.: Enalapril 10 mg)" value={novo.nome} onChange={(ev) => setNovo({ ...novo, nome: ev.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Input className="h-12 rounded-xl" placeholder="Como toma" value={novo.posologia} onChange={(ev) => setNovo({ ...novo, posologia: ev.target.value })} />
            <Input className="h-12 rounded-xl" placeholder="Para quê" value={novo.condicao} onChange={(ev) => setNovo({ ...novo, condicao: ev.target.value })} />
          </div>
          <Button type="submit" variant="outline" className="h-11 rounded-xl">
            <Plus className="h-4 w-4" /> Adicionar remédio
          </Button>
        </form>
      </Cartao>

      <Cartao>
        <label className="flex items-start gap-3">
          <Switch checked={p.consentimentoTelemedicina} onCheckedChange={(v) => tentar(acoes.atualizarPaciente(p.id, { consentimentoTelemedicina: v }))} />
          <span className="text-sm text-slate-600">
            Autorizo o atendimento por telemedicina e o uso dos meus dados de saúde para este atendimento, conforme a LGPD e a Res. CFM 2.314/2022.
          </span>
        </label>
      </Cartao>

      <Button variant="outline" className="h-[46px] w-full rounded-full" onClick={() => tentar(acoes.sair())}>
        Sair da conta
      </Button>
    </div>
  );
};

export default Perfil;
