import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { acoes } from "../acoes";
import { soDigitos } from "../dados";
import { Logo, Marca, Opcao, Passos } from "../ui";
import { linkLegal, r } from "../base";
import { avisarErro, mascaraTelefone } from "../util";

const mascaraCpf = (v: string) =>
  soDigitos(v)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const Campo = ({ rotulo, children }: { rotulo: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 block text-[0.9em] font-semibold text-slate-700">{rotulo}</span>
    {children}
  </label>
);

/** Cadastro depois do primeiro código. O WhatsApp é obrigatório: é por ele que chegam o contato da equipe e o link da consulta. */
const Cadastro = ({ email, whatsapp, voltar }: { email: string; whatsapp: string; voltar: () => void }) => {
  const nav = useNavigate();
  const [passo, setPasso] = useState(0);
  const [d, setD] = useState({ nome: "", cpf: "", nascimento: "", email, whatsapp: whatsapp ? mascaraTelefone(whatsapp) : "", alergias: "" });
  const [ocupado, setOcupado] = useState(false);
  const [aceite, setAceite] = useState({ tele: false, lgpd: false });

  const dadosOk = d.nome.trim().split(/\s+/).length >= 2 && soDigitos(d.cpf).length === 11 && !!d.nascimento && soDigitos(d.whatsapp).length === 11;
  const input = "h-12 rounded-xl text-base";

  return (
    <div className="min-h-[calc(100dvh-24px)] bg-slate-50">
      <div className="mx-auto max-w-md px-6 pb-10 pt-8">
        <div className="mb-6 flex items-center justify-between">
          <button onClick={passo === 0 ? voltar : () => setPasso(passo - 1)} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
          <Logo pequeno />
        </div>
        <Passos total={2} atual={passo} />

        {passo === 0 && (
          <div className="space-y-4">
            <h1 className="text-[1.6em] font-bold leading-tight text-slate-900">Vamos criar a sua conta</h1>
            <p className="text-[0.95em] text-slate-500">
              {email ? `Entrou com ${email}. ` : ""}Nome, CPF e nascimento vão na receita, por isso precisam estar iguais ao documento.
            </p>
            <Campo rotulo="Nome completo">
              <Input className={input} autoComplete="name" value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} />
            </Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="CPF">
                <Input className={input} inputMode="numeric" value={d.cpf} onChange={(e) => setD({ ...d, cpf: mascaraCpf(e.target.value) })} />
              </Campo>
              <Campo rotulo="Nascimento">
                <Input className={input} type="date" value={d.nascimento} onChange={(e) => setD({ ...d, nascimento: e.target.value })} />
              </Campo>
            </div>
            <Campo rotulo="WhatsApp com DDD">
              <Input
                className={input}
                inputMode="tel"
                autoComplete="tel"
                placeholder="(85) 9 0000-0000"
                value={d.whatsapp}
                disabled={!!whatsapp}
                onChange={(e) => setD({ ...d, whatsapp: mascaraTelefone(e.target.value) })}
              />
              <span className="mt-1 block text-xs text-slate-400">Obrigatório. É por ele que a equipe fala com você e envia o link da teleconsulta.</span>
            </Campo>
            {!email && (
              <Campo rotulo="E-mail (opcional)">
                <Input className={input} type="email" autoComplete="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} />
              </Campo>
            )}
            <Campo rotulo="Alergia a algum remédio?">
              <Input className={input} placeholder="Se não tiver, escreva “nenhuma”" value={d.alergias} onChange={(e) => setD({ ...d, alergias: e.target.value })} />
            </Campo>
            <Button className="h-14 w-full rounded-2xl text-base font-semibold" disabled={!dadosOk} onClick={() => setPasso(1)}>
              Continuar
            </Button>
          </div>
        )}

        {passo === 1 && (
          <div className="space-y-4">
            <h1 className="text-[1.6em] font-bold leading-tight text-slate-900">Antes de começar</h1>
            <div className="space-y-3 rounded-2xl bg-white p-4 text-[0.95em] leading-relaxed text-slate-600">
              <p>O atendimento é feito por teleconsulta com médico, conforme a Res. CFM 2.314/2022. A renovação é decidida pelo médico depois de avaliar você.</p>
              <p>Não renovamos remédios de receita azul ou amarela. A receita depende da avaliação do médico. Atendimento de segunda a sexta, das 10h às 20h. Em emergência, ligue 192.</p>
            </div>
            <Opcao ativo={aceite.tele} onClick={() => setAceite({ ...aceite, tele: !aceite.tele })} className="flex w-full items-start gap-3">
              <Marca ativo={aceite.tele} />
              <span>Concordo em ser atendido(a) por telemedicina.</span>
            </Opcao>
            <Opcao ativo={aceite.lgpd} onClick={() => setAceite({ ...aceite, lgpd: !aceite.lgpd })} className="flex w-full items-start gap-3">
              <Marca ativo={aceite.lgpd} />
              <span>Autorizo o uso dos meus dados de saúde para este atendimento, conforme a LGPD, os Termos de uso e a Política de privacidade.</span>
            </Opcao>
            <p className="px-1 text-sm text-slate-500">
              Leia os{" "}
              <a href={linkLegal("termos")} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">
                Termos de uso
              </a>
              , a{" "}
              <a href={linkLegal("privacidade")} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">
                Política de privacidade
              </a>{" "}
              e a{" "}
              <a href={linkLegal("reembolso")} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">
                Política de reembolso
              </a>
              .
            </p>
            <Button
              className="h-14 w-full rounded-2xl text-base font-semibold"
              disabled={!aceite.tele || !aceite.lgpd || ocupado}
              onClick={async () => {
                setOcupado(true);
                try {
                  await acoes.criarConta({
                    nome: d.nome.trim().replace(/\s+/g, " "),
                    cpf: d.cpf,
                    nascimento: d.nascimento,
                    email: d.email.trim(),
                    alergias: d.alergias.trim() || "Nenhuma informada",
                    whatsapp: soDigitos(d.whatsapp),
                    medicamentos: [],
                  });
                  // Vai direto para o pedido: os remédios entram lá, numa tela só.
                  nav(r("/renovar"));
                } catch (err) {
                  avisarErro(err);
                } finally {
                  setOcupado(false);
                }
              }}
            >
              {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
              Criar minha conta
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cadastro;
