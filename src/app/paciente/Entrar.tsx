import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarCheck, FileCheck2, MessageCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { acoes, soDigitos, telefone } from "../dados";
import { r } from "../base";
import { Logo, Rodape } from "../ui";
import Cadastro from "./Cadastro";

const BENEFICIOS = [
  { icone: FileCheck2, texto: "Suas receitas sempre à mão, com QR Code para a farmácia" },
  { icone: CalendarCheck, texto: "Teleconsulta pelo Google Meet no horário que você escolhe" },
  { icone: MessageCircle, texto: "Assistente e equipe no chat, sem fila de telefone" },
];

const mascara = (v: string) => {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
};

const Entrar = () => {
  const [etapa, setEtapa] = useState<"telefone" | "codigo" | "cadastro">("telefone");
  const [tel, setTel] = useState("");
  const [codigo, setCodigo] = useState("");

  if (etapa === "cadastro") return <Cadastro whatsapp={soDigitos(tel)} voltar={() => setEtapa("telefone")} />;

  const confirmar = () => {
    const id = acoes.buscarPorWhatsapp(tel);
    if (id) acoes.entrar(id);
    else setEtapa("cadastro");
  };

  return (
    <div className="flex min-h-[calc(100dvh-24px)] flex-col bg-[radial-gradient(120%_60%_at_50%_0%,#d1fae5_0%,#f8fafc_60%)]">
      <div className="mx-auto w-full max-w-md flex-1 px-6 pt-12">
        <Logo />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="mt-10 text-[2em] font-bold leading-[1.1] tracking-tight text-slate-900">Sua receita de uso contínuo, sem sair de casa.</h1>
          <ul className="mt-6 space-y-3">
            {BENEFICIOS.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-start gap-3 text-[0.95em] text-slate-600">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-emerald-600 shadow-sm">
                  <Icone className="h-4 w-4" />
                </span>
                <span className="pt-1">{texto}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="mt-8 rounded-3xl bg-white p-5 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)]">
          {etapa === "telefone" ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (soDigitos(tel).length >= 10) setEtapa("codigo");
              }}
            >
              <label className="block text-[0.95em] font-semibold text-slate-800" htmlFor="tel">
                Entre ou crie sua conta com o WhatsApp
              </label>
              <Input id="tel" inputMode="tel" autoComplete="tel" placeholder="(85) 9 0000-0000" value={tel} onChange={(e) => setTel(mascara(e.target.value))} className="h-14 rounded-2xl text-lg" />
              <Button type="submit" className="h-14 w-full rounded-2xl text-base font-semibold" disabled={soDigitos(tel).length < 10}>
                Receber código no WhatsApp
              </Button>
              <button type="button" className="w-full text-center text-xs text-slate-400 underline" onClick={() => (setTel("(85) 9 0000-0000"), setEtapa("codigo"))}>
                Demonstração: entrar com a paciente de exemplo
              </button>
            </form>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                confirmar();
              }}
            >
              <label className="block text-[0.95em] font-semibold text-slate-800" htmlFor="cod">
                Digite o código enviado para {telefone(tel)}
              </label>
              <Input id="cod" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(soDigitos(e.target.value))} className="h-14 rounded-2xl text-center text-2xl tracking-[0.5em]" />
              <Button type="submit" className="h-14 w-full rounded-2xl text-base font-semibold">
                Continuar
              </Button>
              <div className="flex justify-between text-xs text-slate-400">
                <button type="button" className="underline" onClick={() => setEtapa("telefone")}>
                  Trocar número
                </button>
                <span>Na demonstração, qualquer código vale.</span>
              </div>
            </form>
          )}
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600" /> Seus dados de saúde protegidos conforme a LGPD
        </p>
        <Link to={r("/equipe")} className="mt-6 block text-center text-xs text-slate-400 underline">
          Acesso da equipe médica
        </Link>
      </div>
      <Rodape />
    </div>
  );
};

export default Entrar;
