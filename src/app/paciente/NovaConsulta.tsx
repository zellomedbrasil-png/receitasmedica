import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CalendarCheck, Clock, Loader2, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PLANO, quandoLongo, reais, reservaValida, useEstado } from "../dados";
import { acoes } from "../acoes";
import { r } from "../base";
import { Cartao, Opcao, Passos } from "../ui";
import { avisarErro } from "../util";
import SeletorHorario from "./SeletorHorario";
import { Pagar } from "./Consultas";

const INICIO = ["Hoje", "1 a 3 dias", "4 a 7 dias", "Mais de 7 dias"];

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
  const [passo, setPasso] = useState(0);
  const [motivo, setMotivo] = useState<"sem_tratamento" | "quadro_novo" | null>(null);
  const [sintomas, setSintomas] = useState("");
  const [inicioSint, setInicioSint] = useState<string | null>(null);
  const [febre, setFebre] = useState<boolean | null>(null);
  const [temperatura, setTemperatura] = useState("");
  const [alergias, setAlergias] = useState(p.alergias);
  const [alarme, setAlarme] = useState<boolean | null>(null);
  const [inicio, setInicio] = useState<string | null>(null);
  const [consultaId, setConsultaId] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const aberto = e.pedidos.find((x) => x.pacienteId === p.id && (x.status === "agendado" || reservaValida(x)));
  if (aberto && !consultaId) {
    return (
      <Cartao className="mt-4 text-center">
        <CalendarCheck className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Você já tem uma consulta reservada ou marcada</h1>
        <p className="mt-2 text-slate-500">Conte ao médico nessa consulta, ou cancele e peça outra.</p>
        <Button className="mt-5 h-12 w-full rounded-2xl" onClick={() => nav(r(`/consultas/${aberto.consultaId}`))}>
          Ver minha consulta
        </Button>
      </Cartao>
    );
  }

  if (consultaId) {
    const c = e.consultas.find((x) => x.id === consultaId);
    const ped = e.pedidos.find((x) => x.id === c?.pedidoId);
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
        <Cartao className="mt-4 text-center">
          <Clock className="mx-auto h-14 w-14 text-amber-500" />
          <h1 className="mt-3 text-[1.4em] font-bold text-slate-900">Horário reservado!</h1>
          {c && <p className="mt-1 text-lg font-semibold first-letter:uppercase text-emerald-700">{quandoLongo(c.inicio)}</p>}
          <p className="mt-3 text-[0.95em] text-slate-600">
            Falta só o pagamento de <strong>{reais(PLANO.avulsa)}</strong>. Combine com a clínica pelo WhatsApp em até 2 horas. Se piorar antes da consulta, procure atendimento presencial ou ligue 192.
          </p>
        </Cartao>
        {ped && c && <Pagar pedido={ped} inicio={c.inicio} nome={p.nome} />}
        <Button variant="outline" className="h-12 w-full rounded-2xl" onClick={() => nav(r(`/consultas/${consultaId}`))}>
          Ver minha reserva
        </Button>
      </motion.div>
    );
  }

  const queixaOk = !!motivo && sintomas.trim().length >= 5 && !!inicioSint && febre !== null && alergias.trim().length > 0;
  const podeAvancar = [queixaOk, alarme === false, !!inicio && !ocupado][passo];
  const titulos = ["Por que você quer a consulta?", "Sinais de alarme", "Escolha o horário"];

  const confirmar = async () => {
    if (!inicio) return;
    setOcupado(true);
    try {
      const id = await acoes.reservar({
        pacienteId: p.id,
        tipo: "consulta",
        medicamentoIds: [],
        triagem: { motivo: motivo ?? "quadro_novo", sintomas: sintomas.trim(), inicioSintomas: inicioSint ?? "", febre: !!febre, temperatura: temperatura.trim(), alergias: alergias.trim(), sinaisAlarme: false, observacao: "" },
        inicio,
      });
      setConsultaId(id);
    } catch (err) {
      avisarErro(err);
      setInicio(null);
      setPasso(2);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        {passo === 0 ? (
          <Link to={r()} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Início
          </Link>
        ) : (
          <button onClick={() => setPasso(passo - 1)} className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
        )}
        <span className="text-xs font-semibold text-slate-400">Etapa {passo + 1} de 3</span>
      </div>
      <Passos total={3} atual={passo} />
      <h1 className="mb-1 text-[1.6em] font-bold leading-tight tracking-tight text-slate-900">{titulos[passo]}</h1>
      {passo === 0 && <p className="mb-4 text-[0.95em] text-slate-500">Consulta nova, para quem ainda não tem tratamento ou apresenta um quadro novo, como uma infecção. O médico avalia e decide o tratamento.</p>}

      <motion.div key={passo} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="mt-4 space-y-3">
        {passo === 0 && (
          <>
            <Cartao>
              <p className="font-semibold text-slate-900">O que descreve melhor?</p>
              <div className="mt-3 grid gap-2">
                <Opcao ativo={motivo === "sem_tratamento"} onClick={() => setMotivo("sem_tratamento")}>
                  Ainda não tenho tratamento e quero começar
                </Opcao>
                <Opcao ativo={motivo === "quadro_novo"} onClick={() => setMotivo("quadro_novo")}>
                  Tenho um quadro novo (ex.: infecção, dor, sintoma que começou agora)
                </Opcao>
              </div>
            </Cartao>
            <Cartao>
              <p className="font-semibold text-slate-900">Conte o que você sente ou o que quer tratar</p>
              <Textarea className="mt-2 rounded-xl text-base" placeholder="Ex.: pressão alta sem tratamento, dor de garganta, ardência ao urinar" value={sintomas} onChange={(ev) => setSintomas(ev.target.value)} />
            </Cartao>
            <Cartao>
              <p className="font-semibold text-slate-900">Quando começou?</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {INICIO.map((x) => (
                  <Opcao key={x} ativo={inicioSint === x} onClick={() => setInicioSint(x)}>
                    {x}
                  </Opcao>
                ))}
              </div>
            </Cartao>
            <Cartao>
              <p className="font-semibold text-slate-900">Teve febre?</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Opcao ativo={febre === false} onClick={() => setFebre(false)}>
                  Não
                </Opcao>
                <Opcao ativo={febre === true} onClick={() => setFebre(true)}>
                  Sim
                </Opcao>
              </div>
              {febre && <Input className="mt-3 h-12 rounded-xl" inputMode="decimal" placeholder="Temperatura mais alta, se mediu (ex.: 38,5)" value={temperatura} onChange={(ev) => setTemperatura(ev.target.value)} />}
            </Cartao>
            <Cartao>
              <p className="font-semibold text-slate-900">Alergia a algum remédio?</p>
              <Input className="mt-2 h-12 rounded-xl" placeholder="Se não tiver, escreva “nenhuma”" value={alergias} onChange={(ev) => setAlergias(ev.target.value)} />
            </Cartao>
          </>
        )}

        {passo === 1 && (
          <Cartao>
            <p className="font-semibold text-slate-900">Está com falta de ar, dor no peito, confusão, desmaio, manchas roxas na pele ou febre acima de 39 °C que não baixa?</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Opcao ativo={alarme === false} onClick={() => setAlarme(false)}>
                Não
              </Opcao>
              <Opcao ativo={alarme === true} onClick={() => setAlarme(true)}>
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

        {passo === 2 && (
          <Cartao>
            <SeletorHorario valor={inicio} onChange={setInicio} />
          </Cartao>
        )}

        {passo === 2 && inicio && (
          <>
            <Cartao>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Consulta nova por vídeo</p>
              <p className="mt-1 text-lg font-bold first-letter:uppercase text-slate-900">{quandoLongo(inicio)}</p>
              <p className="text-sm text-slate-500">Horário de Brasília · link do Google Meet enviado no seu WhatsApp</p>
              <p className="mt-3 text-sm text-slate-700">{sintomas.trim()}</p>
            </Cartao>
            <Cartao>
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">Consulta avulsa</p>
                <p className="text-xl font-bold text-slate-900">{reais(PLANO.avulsa)}</p>
              </div>
              <p className="mt-2 text-sm text-slate-500">Depois de reservar, você combina o pagamento com a clínica pelo WhatsApp. O horário fica guardado por 2 horas.</p>
            </Cartao>
            <p className="px-1 text-xs text-slate-400">O médico decide o tratamento durante a consulta. A consulta não garante receita.</p>
          </>
        )}
      </motion.div>

      <div className="sticky bottom-20 mt-6 bg-gradient-to-t from-slate-50 via-slate-50 pt-3">
        <Button className="h-14 w-full rounded-2xl text-base font-semibold shadow-lg shadow-emerald-600/20" disabled={!podeAvancar} onClick={() => (passo < 2 ? setPasso(passo + 1) : void confirmar())}>
          {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
          {passo < 2 ? "Continuar" : inicio ? "Reservar horário" : "Escolha um horário acima"}
        </Button>
      </div>
    </div>
  );
};

export default NovaConsulta;
