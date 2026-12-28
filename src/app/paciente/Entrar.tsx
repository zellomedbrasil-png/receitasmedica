import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarCheck, FileCheck2, Loader2, MessageCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LOGIN_CANAL, acoes } from "../acoes";
import { soDigitos, telefone, useEstado } from "../dados";
import { r } from "../base";
import { Logo, Rodape } from "../ui";
import { avisarErro, mascaraTelefone } from "../util";
import Cadastro from "./Cadastro";

const BENEFICIOS = [
  { icone: CalendarCheck, texto: "Teleconsulta de renovação ou consulta nova no horário que você escolhe, de segunda a sexta" },
  { icone: FileCheck2, texto: "Receita digital enviada no seu WhatsApp ou e-mail, com cópia aqui no app" },
  { icone: MessageCircle, texto: "Assistente e equipe no chat, sem fila de telefone" },
];

const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/**
 * Entrada do paciente com código de uso único.
 * Lançamento: código por e-mail (Supabase Auth). Com VITE_LOGIN_CANAL=whatsapp,
 * a mesma tela pede o WhatsApp e o código chega por lá (precisa de Twilio no Supabase).
 */
const Entrar = () => {
  const e = useEstado();
  const porEmail = LOGIN_CANAL === "email";
  const [etapa, setEtapa] = useState<"destino" | "codigo">("destino");
  const [destino, setDestino] = useState("");
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);

  if (e.sessaoSemCadastro) return <Cadastro email={e.sessaoSemCadastro.email ?? ""} whatsapp={e.sessaoSemCadastro.whatsapp ?? ""} voltar={() => void acoes.sair()} />;

  const destinoOk = porEmail ? emailValido(destino) : soDigitos(destino).length >= 10;
  const mostrar = porEmail ? destino.trim() : telefone(destino);

  const pedirCodigo = async (alvo = destino) => {
    setOcupado(true);
    try {
      await acoes.enviarCodigo(alvo);
      setEtapa("codigo");
    } catch (err) {
      avisarErro(err);
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = async (cod = codigo) => {
    setOcupado(true);
    try {
      await acoes.confirmarCodigo(destino, cod);
    } catch (err) {
      avisarErro(err);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-24px)] flex-col bg-[radial-gradient(120%_55%_at_50%_0%,rgba(16,185,129,0.16)_0%,#0F1115_65%)]">
      <div className="mx-auto w-full max-w-md flex-1 px-6 pt-12">
        <Logo />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="mt-10 text-[2.1em] font-extrabold leading-[1.08] tracking-tight text-slate-900">
            Sua receita de uso contínuo, <span className="text-emerald-500">sem sair de casa.</span>
          </h1>
          <ul className="mt-6 space-y-3">
            {BENEFICIOS.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-start gap-3 text-[0.95em] text-slate-600">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                  <Icone className="h-4 w-4" />
                </span>
                <span className="pt-1">{texto}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5">
          {etapa === "destino" ? (
            <form
              className="space-y-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                if (destinoOk) void pedirCodigo();
              }}
            >
              <label className="block text-[0.95em] font-semibold text-slate-800" htmlFor="destino">
                {porEmail ? "Entre ou crie sua conta com o seu e-mail" : "Entre ou crie sua conta com o WhatsApp"}
              </label>
              {porEmail ? (
                <Input
                  id="destino"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="seuemail@exemplo.com"
                  value={destino}
                  onChange={(ev) => setDestino(ev.target.value)}
                  className="h-14 rounded-2xl text-lg"
                />
              ) : (
                <Input
                  id="destino"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(85) 9 0000-0000"
                  value={destino}
                  onChange={(ev) => setDestino(mascaraTelefone(ev.target.value))}
                  className="h-14 rounded-2xl text-lg"
                />
              )}
              <Button type="submit" className="h-14 w-full rounded-2xl text-base font-semibold" disabled={!destinoOk || ocupado}>
                {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
                {porEmail ? "Receber código por e-mail" : "Receber código no WhatsApp"}
              </Button>
              {e.modo === "demo" && (
                <button
                  type="button"
                  className="w-full text-center text-xs text-slate-400 underline"
                  onClick={() => {
                    const exemplo = porEmail ? "maria.exemplo@email.com" : "(85) 9 0000-0000";
                    setDestino(exemplo);
                    void pedirCodigo(exemplo);
                  }}
                >
                  Demonstração: entrar com a paciente de exemplo
                </button>
              )}
            </form>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                if (codigo.length === 6) void confirmar();
              }}
            >
              <label className="block text-[0.95em] font-semibold text-slate-800" htmlFor="cod">
                Digite o código de 6 números enviado para {mostrar}
              </label>
              <Input
                id="cod"
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={codigo}
                onChange={(ev) => {
                  // Com os 6 números, entra sozinho (sem precisar achar o botão).
                  const v = soDigitos(ev.target.value).slice(0, 6);
                  setCodigo(v);
                  if (v.length === 6 && !ocupado) void confirmar(v);
                }}
                className="h-14 rounded-2xl text-center text-2xl tracking-[0.5em]"
              />
              <Button type="submit" className="h-14 w-full rounded-2xl text-base font-semibold" disabled={codigo.length !== 6 || ocupado}>
                {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
                Continuar
              </Button>
              <div className="flex justify-between gap-3 text-xs text-slate-400">
                <button type="button" className="underline" onClick={() => (setEtapa("destino"), setCodigo(""))}>
                  {porEmail ? "Trocar e-mail" : "Trocar número"}
                </button>
                {e.modo === "demo" ? (
                  <span>Na demonstração, qualquer código de 6 números vale.</span>
                ) : (
                  <button type="button" className="underline" disabled={ocupado} onClick={() => void pedirCodigo()}>
                    Reenviar código
                  </button>
                )}
              </div>
              {porEmail && e.modo === "banco" && <p className="text-xs text-slate-400">Não chegou? Olhe a caixa de spam ou de promoções.</p>}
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
