import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, CreditCard, Download, HelpCircle, Plus, Trash2, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { acoes, telefone, useEstado } from "../dados";
import { r } from "../base";
import { Cartao, Titulo } from "../ui";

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
    <Cartao className="bg-gradient-to-br from-slate-900 to-slate-800 text-white">
      <p className="flex items-center gap-2 font-bold">
        <Download className="h-5 w-5" /> Tenha o app na tela do celular
      </p>
      {evento ? (
        <Button className="mt-3 h-12 w-full rounded-xl bg-white text-slate-900 hover:bg-slate-100" onClick={() => evento.prompt()}>
          Instalar o app
        </Button>
      ) : (
        <p className="mt-2 text-sm text-slate-300">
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
    <div className="flex justify-between gap-4 py-2.5 text-[0.95em]">
      <span className="text-slate-500">{rotulo}</span>
      <span className="text-right font-medium text-slate-900">{valor}</span>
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
        <div className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-bold text-white">
          {p.nome
            .split(" ")
            .filter((_, i, a) => i === 0 || i === a.length - 1)
            .map((n) => n[0])
            .join("")}
        </div>
        <div>
          <Titulo>{p.nome.split(" ")[0]}</Titulo>
        </div>
      </div>

      <Instalar />

      <Cartao className="py-2">
        {linha(r("/assinatura"), CreditCard, "Assinatura e pagamentos")}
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
          <span className="text-[0.95em] text-slate-700">Me avisar no WhatsApp 15 dias antes de a receita vencer</span>
          <Switch checked={p.lembreteWhatsapp} onCheckedChange={(v) => acoes.atualizarPaciente({ ...p, lembreteWhatsapp: v })} />
        </label>
      </Cartao>

      <Cartao>
        <p className="mb-1 font-bold text-slate-900">Meus dados</p>
        <div className="divide-y divide-slate-100">
          {campo("Nome", p.nome)}
          {campo("WhatsApp", telefone(p.whatsapp))}
          {p.email && campo("E-mail", p.email)}
          {campo("Nascimento", new Date(p.nascimento + "T12:00").toLocaleDateString("pt-BR"))}
          {campo("CPF", p.cpf)}
          {campo("Alergias", p.alergias)}
        </div>
        <p className="mt-2 text-xs text-slate-400">Para corrigir nome ou CPF, fale com a equipe no chat.</p>
      </Cartao>

      <Cartao>
        <p className="font-bold text-slate-900">Remédios de uso contínuo</p>
        <ul className="mt-2 divide-y divide-slate-100">
          {p.medicamentos.map((m) => (
            <li key={m.id} className="flex items-center gap-2 py-2.5">
              <div className="flex-1">
                <p className="font-semibold text-slate-900">{m.nome}</p>
                <p className="text-sm text-slate-500">
                  {m.posologia} · {m.condicao}
                </p>
              </div>
              <button
                aria-label={`Remover ${m.nome}`}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-100 hover:text-red-500"
                onClick={() => acoes.atualizarPaciente({ ...p, medicamentos: p.medicamentos.filter((x) => x.id !== m.id) })}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 space-y-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!novo.nome.trim()) return;
            acoes.atualizarPaciente({ ...p, medicamentos: [...p.medicamentos, { id: `m_${Date.now()}`, ...novo }] });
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
          <Switch checked={p.consentimentoTelemedicina} onCheckedChange={(v) => acoes.atualizarPaciente({ ...p, consentimentoTelemedicina: v })} />
          <span className="text-sm text-slate-600">Autorizo o atendimento por telemedicina e o uso dos meus dados de saúde para este atendimento, conforme a LGPD e a Res. CFM 2.314/2022.</span>
        </label>
      </Cartao>

      <Button variant="outline" className="h-12 w-full rounded-2xl" onClick={() => acoes.sair()}>
        Sair da conta
      </Button>
    </div>
  );
};

export default Perfil;
