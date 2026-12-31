import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft, CalendarCheck, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { reservaValida, useEstado } from "../dados";
import { acoes } from "../acoes";
import { cn } from "@/lib/utils";
import { r } from "../base";
import { Cartao, Opcao, Passos } from "../ui";
import { lerRascunho, limparRascunho, useGuardarRascunho } from "./rascunho";
import { PlantaoEnviado, TelaComprovante, TelaPagamento } from "./Plantao";

const INICIO = ["Hoje", "1 a 3 dias", "4 a 7 dias", "Mais de 7 dias"];

type Rascunho = {
  passo: number;
  pergunta: number;
  motivo: "sem_tratamento" | "quadro_novo" | null;
  sintomas: string;
  inicioSint: string | null;
  febre: boolean | null;
  temperatura: string;
  alergias: string;
  alarme: boolean | null;
};

/**
 * Consulta nova (tipo "consulta"), R$ 39, para quem ainda não tem tratamento
 * ou apresenta um quadro novo (Dr. Roberto, 22/12/2026). Antibiótico entra
 * aqui, nunca como renovação. Pergunta queixa, início, febre e alergias; a
 * prescrição depende do médico.
 */
const NovaConsulta = () => {
  const e = useEstado();
  const nav = useNavigate();
  const p = e.pacientes.find((x) => x.id === e.pacienteLogadoId)!;
  // Volta de onde parou, se a página fechou enquanto a pessoa pagava no banco.
  const [salvo] = useState(() => lerRascunho<Rascunho>("consulta", p.id));
  const [passo, setPasso] = useState(salvo.passo ?? 0);
  const [pergunta, setPergunta] = useState(salvo.pergunta ?? 0);
  const [motivo, setMotivo] = useState<"sem_tratamento" | "quadro_novo" | null>(salvo.motivo ?? null);
  const [sintomas, setSintomas] = useState(salvo.sintomas ?? "");
  const [inicioSint, setInicioSint] = useState<string | null>(salvo.inicioSint ?? null);
  const [febre, setFebre] = useState<boolean | null>(salvo.febre ?? null);
  const [temperatura, setTemperatura] = useState(salvo.temperatura ?? "");
  const [alergias, setAlergias] = useState(salvo.alergias ?? p.alergias);
  const [alarme, setAlarme] = useState<boolean | null>(salvo.alarme ?? null);
  const [enviado, setEnviado] = useState<{ consultaId: string; whatsapp: string } | null>(null);
  // Cada tela nova abre no topo, com o título à vista.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [passo, pergunta, enviado]);

  const aberto = e.pedidos.find((x) => x.pacienteId === p.id && (x.status === "agendado" || reservaValida(x)));
  useGuardarRascunho("consulta", p.id, { passo, pergunta, motivo, sintomas, inicioSint, febre, temperatura, alergias, alarme }, (passo > 0 || pergunta > 0) && !aberto && !enviado);
  if (aberto && !enviado) {
    return (
      <Cartao className="mt-4 text-center">
        <CalendarCheck className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">{aberto.comprovante && aberto.status === "aguardando_pagamento" ? "Recebemos o seu comprovante" : "Você já tem uma consulta reservada ou marcada"}</h1>
        <p className="mt-2 text-slate-500">Conte ao médico nessa consulta, ou cancele e peça outra.</p>
        <Button className="mt-5 h-[48px] w-full rounded-2xl" onClick={() => nav(r(`/consultas/${aberto.consultaId}`))}>
          Ver minha consulta
        </Button>
      </Cartao>
    );
  }

  if (enviado) return <PlantaoEnviado consultaId={enviado.consultaId} whatsapp={enviado.whatsapp} telefone={p.whatsapp} />;

  // Uma pergunta por tela.
  const respondidas = [!!motivo, sintomas.trim().length >= 5, !!inicioSint, febre !== null, alergias.trim().length > 0];
  const queixaOk = respondidas.every(Boolean);
  const q = Math.min(pergunta, respondidas.length - 1);
  // Ninguém chega ao pagamento com pergunta em aberto ou sinal de alarme.
  const etapa = !queixaOk ? 0 : passo > 1 && alarme !== false ? 1 : passo;
  const podeAvancar = etapa === 0 ? respondidas[q] : alarme === false;
  const avancar = () => {
    if (etapa === 0 && q < respondidas.length - 1) return setPergunta(q + 1);
    if (etapa === 0 && !queixaOk) return setPergunta(respondidas.indexOf(false));
    setPasso(etapa + 1);
  };
  const voltar = () => {
    if (etapa === 0) return setPergunta(q - 1);
    if (etapa === 1) setPergunta(respondidas.length - 1);
    setPasso(etapa - 1);
  };
  const titulos = ["Por que você quer a consulta?", "Sinais de alarme", "Pagamento da consulta", "Envie o comprovante"];

  const enviar = (comprovante: File) =>
    acoes.pedirPlantao({
      pacienteId: p.id,
      tipo: "consulta",
      medicamentoIds: [],
      triagem: { motivo: motivo ?? "quadro_novo", sintomas: sintomas.trim(), inicioSintomas: inicioSint ?? "", febre: !!febre, temperatura: temperatura.trim(), alergias: alergias.trim(), sinaisAlarme: false, observacao: "" },
      comprovante,
    });

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        {etapa === 0 && q === 0 ? (
          <Link to={r()} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Início
          </Link>
        ) : (
          <button onClick={voltar} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
        )}
        <span className="text-xs font-semibold text-slate-400">{etapa === 0 ? `Pergunta ${q + 1} de ${respondidas.length}` : `Etapa ${etapa + 1} de 4`}</span>
      </div>
      <Passos total={4} atual={etapa} />
      <h1 className="mb-3 mt-5 titulo text-[1.7em] text-slate-900">{titulos[etapa]}</h1>
      {etapa === 0 && q === 0 && <p className="mb-4 text-[0.95em] text-slate-500">Consulta nova, para quem ainda não tem tratamento ou apresenta um quadro novo, como uma infecção. O médico avalia e decide o tratamento.</p>}

      <motion.div key={`${etapa}-${q}`} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="mt-4 space-y-3">
        {etapa === 0 && (
          <>
            {q === 0 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">O que descreve melhor?</p>
              <div className="mt-3 grid gap-2">
                <Opcao ativo={motivo === "sem_tratamento"} onClick={() => setMotivo("sem_tratamento")}>
                  Ainda não tenho tratamento e quero começar
                </Opcao>
                <Opcao ativo={motivo === "quadro_novo"} onClick={() => setMotivo("quadro_novo")}>
                  Tenho um quadro novo (ex.: infecção, dor, sintoma que começou agora)
                </Opcao>
              </div>
            </Cartao>
            )}
            {q === 1 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Conte o que você sente ou o que quer tratar</p>
              <Textarea className="mt-2 rounded-xl text-base" placeholder="Ex.: pressão alta sem tratamento, dor de garganta, ardência ao urinar" value={sintomas} onChange={(ev) => setSintomas(ev.target.value)} />
            </Cartao>
            )}
            {q === 2 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Quando começou?</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {INICIO.map((x) => (
                  <Opcao key={x} ativo={inicioSint === x} onClick={() => setInicioSint(x)}>
                    {x}
                  </Opcao>
                ))}
              </div>
            </Cartao>
            )}
            {q === 3 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Teve febre?</p>
              <div className="mt-3 grid gap-2">
                <Opcao ativo={febre === false} onClick={() => setFebre(false)} className="min-h-14 text-center text-lg">
                  Não
                </Opcao>
                <Opcao ativo={febre === true} onClick={() => setFebre(true)} className="min-h-14 text-center text-lg">
                  Sim
                </Opcao>
              </div>
              {febre && <Input className="mt-3 h-12 rounded-xl" inputMode="decimal" placeholder="Temperatura mais alta, se mediu (ex.: 38,5)" value={temperatura} onChange={(ev) => setTemperatura(ev.target.value)} />}
            </Cartao>
            )}
            {q === 4 && (
            <Cartao>
              <p className="text-lg font-semibold text-slate-900">Alergia a algum remédio?</p>
              <Input className="mt-2 h-12 rounded-xl" placeholder="Se não tiver, escreva “nenhuma”" value={alergias} onChange={(ev) => setAlergias(ev.target.value)} />
            </Cartao>
            )}
          </>
        )}

        {etapa === 1 && (
          <Cartao>
            <p className="text-lg font-semibold text-slate-900">Está com falta de ar, dor no peito, confusão, desmaio, manchas roxas na pele ou febre acima de 39 °C que não baixa?</p>
            <div className="mt-3 grid gap-2">
              <Opcao ativo={alarme === false} onClick={() => setAlarme(false)} className="min-h-14 text-center text-lg">
                Não
              </Opcao>
              <Opcao ativo={alarme === true} onClick={() => setAlarme(true)} className="min-h-14 text-center text-lg">
                Sim
              </Opcao>
            </div>
            {alarme && (
              <div className="mt-3 flex gap-2 rounded-2xl bg-red-50 p-3 text-sm text-red-800">
                <Siren className="h-5 w-5 shrink-0" />
                <span>
                  Isso precisa de atendimento presencial agora. Ligue para o <strong>SAMU (192)</strong> ou vá ao pronto-socorro mais próximo. A teleconsulta não é indicada nesse caso.
                </span>
              </div>
            )}
          </Cartao>
        )}

        {etapa === 2 && <TelaPagamento nome={p.nome} tipo="consulta" resumo={sintomas.trim()} onPago={() => setPasso(3)} />}

        {etapa === 3 && <TelaComprovante nome={p.nome} tipo="consulta" enviar={enviar} onEnviado={(consultaId, whatsapp) => {
              limparRascunho("consulta", p.id);
              setEnviado({ consultaId, whatsapp });
            }} />}
      </motion.div>

      {etapa < 2 && (
        <>
          {/* Respondeu: o botão fica à vista, acima do menu, sem precisar rolar. */}
          <div className={cn("mt-4 rounded-2xl", podeAvancar && "sticky bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-10 bg-white")}>
          <Button className="h-[54px] w-full rounded-2xl text-base font-semibold shadow-lg shadow-emerald-600/20" disabled={!podeAvancar} onClick={avancar}>
            {etapa === 1 ? "Ir para o pagamento" : "Continuar"} <ArrowRight className="h-4 w-4" />
          </Button>
          </div>
          {etapa === 1 && <p className="mt-2 px-1 text-center text-xs text-slate-400">O médico decide o tratamento durante a consulta. A consulta não garante receita.</p>}
        </>
      )}
    </div>
  );
};

export default NovaConsulta;
