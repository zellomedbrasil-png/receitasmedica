import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, CreditCard, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { acoes, useEstado } from "../dados";
import { Cartao, Titulo } from "../ui";

const Perfil = () => {
  const e = useEstado();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  const [novo, setNovo] = useState({ nome: "", posologia: "", condicao: "" });

  const campo = (rotulo: string, valor: string) => (
    <div className="flex justify-between py-2 text-sm">
      <span className="text-slate-500">{rotulo}</span>
      <span className="text-right text-slate-900">{valor}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <Titulo>Perfil</Titulo>

      <Cartao>
        <div className="divide-y divide-slate-100">
          {campo("Nome", p.nome)}
          {campo("WhatsApp", p.whatsapp)}
          {campo("E-mail", p.email)}
          {campo("Nascimento", new Date(p.nascimento + "T12:00").toLocaleDateString("pt-BR"))}
          {campo("CPF", p.cpf)}
          {campo("Alergias", p.alergias)}
        </div>
      </Cartao>

      <Link to="/app/assinatura">
        <Cartao className="flex items-center gap-3">
          <CreditCard className="h-5 w-5 text-emerald-600" />
          <span className="flex-1 text-sm font-semibold text-slate-900">Minha assinatura</span>
          <ChevronRight className="h-4 w-4 text-slate-300" />
        </Cartao>
      </Link>

      <Cartao>
        <p className="font-semibold text-slate-900">Remédios de uso contínuo</p>
        <ul className="mt-2 divide-y divide-slate-100">
          {p.medicamentos.map((m) => (
            <li key={m.id} className="flex items-center gap-2 py-2">
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">{m.nome}</p>
                <p className="text-xs text-slate-500">
                  {m.posologia} · {m.condicao}
                </p>
              </div>
              <button
                aria-label={`Remover ${m.nome}`}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-100 hover:text-red-500"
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
          <Input placeholder="Nome e dose (ex.: Enalapril 10 mg)" value={novo.nome} onChange={(ev) => setNovo({ ...novo, nome: ev.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder="Como toma" value={novo.posologia} onChange={(ev) => setNovo({ ...novo, posologia: ev.target.value })} />
            <Input placeholder="Para quê" value={novo.condicao} onChange={(ev) => setNovo({ ...novo, condicao: ev.target.value })} />
          </div>
          <Button type="submit" variant="outline" size="sm">
            <Plus className="h-4 w-4" /> Adicionar remédio
          </Button>
        </form>
      </Cartao>

      <Cartao>
        <label className="flex items-start gap-3">
          <Switch checked={p.consentimentoTelemedicina} onCheckedChange={(v) => acoes.atualizarPaciente({ ...p, consentimentoTelemedicina: v })} />
          <span className="text-sm text-slate-600">
            Autorizo o atendimento por telemedicina e o uso dos meus dados de saúde para este atendimento, conforme a LGPD e a Res. CFM 2.314/2022.
          </span>
        </label>
      </Cartao>

      <Button variant="outline" className="w-full" onClick={() => acoes.sair()}>
        Sair
      </Button>
    </div>
  );
};

export default Perfil;
