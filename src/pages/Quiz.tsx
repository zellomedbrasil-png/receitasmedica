import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  HelpCircle,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Siren,
  Smartphone,
  Stethoscope,
} from "lucide-react";
import { Eyebrow, LpFooter, LpHeader } from "@/components/lp/LpShell";
import { useSeo } from "@/lib/seo";
import {
  PERGUNTAS,
  Respostas,
  Resultado,
  avaliar,
  proximaPergunta,
  sequencia,
} from "@/lib/elegibilidade";
import { LEAD_ENDPOINT, track, waLink } from "@/lib/receitas";

const WA_DUVIDA = waLink("Olá! Fiz o teste no site e quero tirar uma dúvida antes de agendar minha consulta.");

const NOME_REMEDIO: Record<string, string> = {
  pressao: "pressão alta",
  diabetes: "diabetes",
  colesterol: "colesterol",
  tireoide: "tireoide",
};

/* ─── Peças visuais ─────────────────────────────────────────────── */

const PassosAtendimento = () => (
  <ol className="mt-6 space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
    {[
      { Icon: CalendarCheck, t: "Você agenda e paga com segurança, pelo celular." },
      { Icon: Stethoscope, t: "Um médico com CRM ativo faz sua teleconsulta por vídeo." },
      { Icon: Smartphone, t: "Se for indicado, a receita digital ICP-Brasil chega no seu WhatsApp." },
    ].map(({ Icon, t }, i) => (
      <li key={t} className="flex items-start gap-3 text-white/70">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-500">
          {i + 1}
        </span>
        <span className="flex items-start gap-2 pt-0.5">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
          {t}
        </span>
      </li>
    ))}
  </ol>
);

const BotaoAgendar = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-7 py-4 text-base font-bold text-[#0F1115] shadow-[0_8px_32px_rgba(16,185,129,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_40px_rgba(16,185,129,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1115] sm:w-auto"
  >
    <CalendarCheck className="hidden h-5 w-5 sm:block" aria-hidden="true" />
    Agendar minha consulta online
    <ArrowRight className="h-5 w-5" aria-hidden="true" />
  </button>
);

const LinkWhatsApp = ({ local }: { local: string }) => (
  <a
    href={WA_DUVIDA}
    target="_blank"
    rel="noopener noreferrer"
    onClick={() => track("cta_click", { local, pagina: "/quiz" })}
    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white/55 transition-colors hover:text-white"
  >
    <MessageCircle className="h-4 w-4 text-emerald-500" aria-hidden="true" />
    Prefiro tirar uma dúvida no WhatsApp antes
  </a>
);

/* ─── Resultado ─────────────────────────────────────────────────── */

type ConteudoResultado = {
  Icone: typeof CheckCircle2;
  cor: string;
  titulo: ReactNode;
  texto: string[];
  aviso?: string;
  /** Mostra o aviso de emergência (SAMU 192) acima do botão. */
  emergencia?: boolean;
  nota?: string;
};

const conteudo = (r: Resultado, respostas: Respostas): ConteudoResultado => {
  switch (r.tipo) {
    case "renovacao": {
      const nome = NOME_REMEDIO[respostas.tipo ?? ""];
      return {
        Icone: CheckCircle2,
        cor: "text-emerald-500",
        titulo: (
          <>
            Boa notícia: seu tratamento <span className="text-emerald-500">pode ser avaliado online.</span>
          </>
        ),
        texto: [
          nome
            ? `Remédios para ${nome} estão entre os que o nosso médico avalia para renovação pela telemedicina.`
            : "O seu tipo de tratamento está entre os que o nosso médico avalia pela telemedicina.",
          ...(r.ressalva ? ["Na consulta, o médico confirma se o seu remédio pode ser renovado online."] : []),
          "Agende agora e resolva sem fila e sem sair de casa.",
        ],
        nota: "A renovação depende da avaliação do médico na consulta.",
      };
    }
    case "consulta_nova":
      return {
        Icone: Stethoscope,
        cor: "text-emerald-500",
        titulo: (
          <>
            Você pode começar agora, <span className="text-emerald-500">com uma consulta online.</span>
          </>
        ),
        texto: [
          "Converse por vídeo com um médico de CRM ativo, conte o que está sentindo e tire suas dúvidas, sem sair de casa.",
          "Se o tratamento for indicado, a receita digital chega direto no seu WhatsApp.",
        ],
        nota: "A prescrição depende da avaliação do médico na consulta.",
      };
    case "duvida":
      return {
        Icone: HelpCircle,
        cor: "text-emerald-500",
        titulo: (
          <>
            Sem problema: <span className="text-emerald-500">o médico confere isso com você.</span>
          </>
        ),
        texto: [
          "Tenha em mãos a caixa do remédio ou a receita antiga. Na consulta online, o médico identifica o seu remédio e avalia a renovação.",
        ],
        nota: "A renovação depende da avaliação do médico na consulta.",
      };
    case "fora_do_escopo":
      return {
        Icone: ShieldCheck,
        cor: "text-amber-400",
        titulo: (
          <>
            Seu remédio pede um cuidado especial,{" "}
            <span className="text-emerald-500">mas você não fica sem atendimento.</span>
          </>
        ),
        texto:
          r.motivo === "controlado"
            ? [
                "Medicamentos de controle especial não são prescritos no nosso atendimento online.",
                "Na consulta, o médico avalia e pode renovar seus outros remédios de uso contínuo, como os de pressão, diabetes e colesterol, e orienta o próximo passo do seu tratamento.",
              ]
            : [
                "Antibiótico não é renovado no nosso atendimento online, porque depende da avaliação do quadro atual.",
                "Na consulta, o médico avalia seus remédios de uso contínuo e orienta o melhor caminho para o seu caso.",
              ],
        aviso:
          r.motivo === "controlado"
            ? "Importante: nesta consulta não há prescrição de medicamento de controle especial."
            : "Importante: nesta consulta não há prescrição de antibiótico.",
      };
    case "urgencia":
      return {
        Icone: Stethoscope,
        cor: "text-emerald-500",
        titulo: (
          <>
            Sintoma novo merece avaliação médica.{" "}
            <span className="text-emerald-500">Agende sua consulta online.</span>
          </>
        ),
        texto: [
          "Quando algo muda no corpo, o melhor caminho é conversar com um médico. Na consulta online, ele avalia o que você está sentindo, revisa os seus remédios e orienta o próximo passo, sem você sair de casa.",
          "Se for indicado, o médico também ajusta o tratamento e emite a receita digital.",
        ],
        emergencia: true,
        nota: "A prescrição depende da avaliação do médico na consulta.",
      };
  }
};

const Aviso = ({ children }: { children: ReactNode }) => (
  <p className="mt-5 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
    {children}
  </p>
);

const AvisoEmergencia = () => (
  <p className="mt-5 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
    <Siren className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
    <span>
      <strong>Se for emergência</strong> (dor no peito, falta de ar, desmaio, fraqueza ou formigamento de um lado do
      corpo), ligue <strong>192 (SAMU)</strong> ou vá ao pronto atendimento agora.
    </span>
  </p>
);

const TelaResultado = ({
  resultado,
  respostas,
  agendar,
  refazer,
}: {
  resultado: Resultado;
  respostas: Respostas;
  agendar: () => void;
  refazer: () => void;
}) => {
  const { Icone, cor, titulo, texto, aviso, emergencia, nota } = conteudo(resultado, respostas);
  return (
    <div>
      <Icone className={`h-12 w-12 ${cor}`} aria-hidden="true" />
      <h2 className="mt-5 text-balance text-2xl font-extrabold leading-tight tracking-tighter text-white md:text-3xl">
        {titulo}
      </h2>
      <div className="mt-4 space-y-3 text-lg leading-relaxed text-white/60">
        {texto.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
      {aviso && <Aviso>{aviso}</Aviso>}
      {emergencia && <AvisoEmergencia />}

      <PassosAtendimento />
      <div className="mt-8">
        <BotaoAgendar onClick={agendar} />
      </div>
      <LinkWhatsApp local={`quiz_${resultado.tipo}_whatsapp`} />

      {nota && <p className="mt-6 text-xs text-white/40">{nota}</p>}
      <button
        type="button"
        onClick={refazer}
        className="mt-6 flex items-center gap-2 text-sm font-semibold text-emerald-500 hover:underline"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Refazer o teste
      </button>
    </div>
  );
};

/* ─── Cadastro antes do WhatsApp ───────────────────────────────── */

const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

const TelaCadastro = ({
  resultado,
  respostas,
  voltar,
}: {
  resultado: Resultado;
  respostas: Respostas;
  voltar: () => void;
}) => {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Por decisão do Dr. Roberto (20/12/2026), o fechamento é pelo WhatsApp
  // enquanto não houver links de pagamento por produto.
  const motivoConsulta: Record<Resultado["tipo"], string> = {
    renovacao: "renovar minha receita",
    duvida: "renovar minha receita (não sei o nome do remédio)",
    consulta_nova: "começar um tratamento (ainda não tomo o remédio)",
    fora_do_escopo: "avaliar meus remédios (uso remédio controlado ou antibiótico)",
    urgencia: "avaliar um sintoma novo",
  };
  const aviso = resultado.tipo === "fora_do_escopo" ? conteudo(resultado, respostas).aviso : undefined;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const digitos = telefone.replace(/\D/g, "");
    if (nome.trim().length < 3) return setErro("Digite o seu nome completo.");
    if (digitos.length < 10) return setErro("Digite o seu WhatsApp com DDD.");
    setErro("");
    setEnviando(true);
    track("quiz_cadastro", { resultado: resultado.tipo });

    const envio = fetch(LEAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        nome: nome.trim(),
        telefone: digitos,
        resultado: resultado.tipo,
        remedio: respostas.tipo ?? "",
        origem: window.location.href,
      }),
    }).catch(() => undefined);
    // Não segura o paciente mais de 1,5 s se o envio demorar.
    await Promise.race([envio, new Promise((r) => setTimeout(r, 1500))]);
    track("quiz_whatsapp", { resultado: resultado.tipo });
    const remedio = NOME_REMEDIO[respostas.tipo ?? ""];
    const mensagem = [
      `Olá! Fiz o teste no site e quero agendar uma consulta online para ${motivoConsulta[resultado.tipo]}.`,
      remedio ? `Remédio: ${remedio}.` : "",
      `Nome: ${nome.trim()}`,
      `WhatsApp: ${telefone}`,
    ]
      .filter(Boolean)
      .join("\n");
    window.location.href = waLink(mensagem);
  };

  const campo =
    "mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-base font-normal text-white placeholder:text-white/30 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30";

  return (
    <form onSubmit={enviar} noValidate>
      <div className="flex items-center justify-between text-sm text-white/40">
        <span>Último passo</span>
        <button
          type="button"
          onClick={voltar}
          className="inline-flex items-center gap-1 font-semibold text-emerald-500 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar
        </button>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
        <div className="h-full w-[90%] rounded-full bg-emerald-500" />
      </div>

      <h2 className="mt-8 text-balance text-2xl font-extrabold leading-tight tracking-tighter text-white md:text-3xl">
        Para quem é a <span className="text-emerald-500">consulta online?</span>
      </h2>
      <p className="mt-3 text-white/55">
        Usamos o seu WhatsApp para enviar a confirmação do atendimento e, se for indicada, a sua receita digital.
      </p>

      <label className="mt-6 block text-sm font-semibold text-white/80" htmlFor="quiz-nome">
        Nome completo
        <input
          id="quiz-nome"
          type="text"
          autoComplete="name"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Como está no seu documento"
          className={campo}
        />
      </label>
      <label className="mt-4 block text-sm font-semibold text-white/80" htmlFor="quiz-telefone">
        WhatsApp com DDD
        <input
          id="quiz-telefone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={telefone}
          onChange={(e) => setTelefone(mascaraTelefone(e.target.value))}
          placeholder="(85) 99999-9999"
          className={campo}
        />
      </label>

      {aviso && <Aviso>{aviso}</Aviso>}
      {resultado.tipo === "urgencia" && <AvisoEmergencia />}

      {erro && (
        <p className="mt-4 text-sm font-semibold text-red-400" role="alert">
          {erro}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-7 py-4 text-base font-bold text-[#0F1115] shadow-[0_8px_32px_rgba(16,185,129,0.35)] transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-60"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        {enviando ? "Abrindo o WhatsApp..." : "Confirmar agendamento no WhatsApp"}
      </button>
      <p className="mt-3 text-center text-xs text-white/40">
        Nossa equipe confirma o horário e o pagamento com você por lá.
      </p>

      <p className="mt-6 text-xs leading-relaxed text-white/35">
        Ao continuar, você concorda que a equipe do receitas.site entre em contato pelo WhatsApp sobre o seu
        atendimento. Seus dados são tratados conforme a LGPD (Lei 13.709/2018).
      </p>
    </form>
  );
};

/* ─── Página ────────────────────────────────────────────────────── */

type Etapa = "perguntas" | "resultado" | "cadastro";

export default function Quiz() {
  useSeo({
    title: "Renove sua receita sem sair de casa: teste em 3 perguntas | receitas.site",
    description:
      "Responda 3 perguntas, descubra o melhor caminho para o seu caso e agende sua consulta online com médico de CRM ativo.",
    canonical: "https://receitas.site/quiz",
    jsonLdId: "ld-quiz",
  });

  const [respostas, setRespostas] = useState<Respostas>({});
  const [etapa, setEtapa] = useState<Etapa>("perguntas");
  const focoRef = useRef<HTMLElement | null>(null);
  const interagiu = useRef(false);

  const atual = proximaPergunta(respostas);
  const resultado = avaliar(respostas);
  const seq = sequencia(respostas);
  const indice = atual ? seq.indexOf(atual) : seq.length;

  // Leva o foco para a pergunta ou tela nova (leitores de tela e teclado).
  useEffect(() => {
    if (interagiu.current) {
      focoRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [atual, etapa]);

  const responder = (valor: string) => {
    if (!atual) return;
    interagiu.current = true;
    if (atual === "uso") track("quiz_inicio");
    // Mudar a primeira resposta muda o caminho: limpa o que vem depois.
    const novas: Respostas = atual === "uso" ? { uso: valor } : { ...respostas, [atual]: valor };
    setRespostas(novas);
    const r = avaliar(novas);
    if (r) {
      setEtapa("resultado");
      track("quiz_resultado", { resultado: r.tipo, motivo: "motivo" in r ? r.motivo : undefined });
    }
  };

  const voltarPergunta = () => {
    interagiu.current = true;
    const anterior = seq[indice - 1];
    if (!anterior) return;
    const novas = { ...respostas };
    seq.slice(indice - 1).forEach((id) => delete novas[id]);
    setRespostas(novas);
    setEtapa("perguntas");
  };

  const refazer = () => {
    interagiu.current = true;
    setRespostas({});
    setEtapa("perguntas");
  };

  const agendar = () => {
    interagiu.current = true;
    track("quiz_agendar", { resultado: resultado?.tipo });
    setEtapa("cadastro");
  };

  const pergunta = atual ? PERGUNTAS[atual] : null;
  const refFoco = (el: HTMLElement | null) => {
    focoRef.current = el;
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#0F1115] font-sans text-white antialiased">
      <LpHeader />
      <main className="relative flex-1 px-5 py-14 md:py-20">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse 90% 55% at 50% 0%, rgba(16,185,129,0.14), transparent)" }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-2xl">
          {etapa === "perguntas" && indice === 0 && (
            <div className="mb-10 text-center">
              <Eyebrow>Teste rápido · menos de 1 minuto</Eyebrow>
              <h1 className="text-balance text-4xl font-extrabold leading-[1.05] tracking-tighter text-white md:text-5xl">
                Renove sua receita <span className="text-emerald-500">sem sair de casa.</span>
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/55">
                Responda 3 perguntas e descubra o melhor caminho para o seu caso. No final, você já agenda sua
                consulta online com um médico de CRM ativo.
              </p>
            </div>
          )}

          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.04] p-6 backdrop-blur md:p-10">
            {etapa === "cadastro" && resultado ? (
              <div ref={refFoco} tabIndex={-1} className="outline-none">
                <TelaCadastro resultado={resultado} respostas={respostas} voltar={() => setEtapa("resultado")} />
              </div>
            ) : etapa === "resultado" && resultado ? (
              <div ref={refFoco} tabIndex={-1} className="outline-none">
                <TelaResultado resultado={resultado} respostas={respostas} agendar={agendar} refazer={refazer} />
              </div>
            ) : (
              pergunta && (
                <>
                  <div className="flex items-center justify-between text-sm text-white/40">
                    <span>
                      Pergunta {indice + 1} de {seq.length}
                    </span>
                    {indice > 0 && (
                      <button
                        type="button"
                        onClick={voltarPergunta}
                        className="inline-flex items-center gap-1 font-semibold text-emerald-500 hover:underline"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Voltar
                      </button>
                    )}
                  </div>
                  <div
                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={seq.length}
                    aria-valuenow={indice}
                    aria-label="Progresso do teste"
                  >
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.max(8, (indice / seq.length) * 100)}%` }}
                    />
                  </div>

                  <fieldset className="mt-8">
                    <legend>
                      <h2
                        ref={refFoco}
                        tabIndex={-1}
                        className="text-balance text-xl font-extrabold leading-snug tracking-tight text-white outline-none md:text-2xl"
                      >
                        {pergunta.texto}
                      </h2>
                    </legend>
                    {pergunta.dica && <p className="mt-2 text-white/45">{pergunta.dica}</p>}
                    <div className="mt-6 grid gap-3">
                      {pergunta.opcoes.map((o) => (
                        <button
                          key={o.valor}
                          type="button"
                          onClick={() => responder(o.valor)}
                          className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-left text-base font-medium text-white/85 transition-colors hover:border-emerald-500/60 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          {o.rotulo}
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-white/20 transition-colors group-hover:text-emerald-500"
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              )
            )}
          </div>

          {etapa === "perguntas" && (
            <div className="mt-8 flex flex-wrap justify-center gap-3" aria-label="Selos do atendimento">
              {[
                { Icon: BadgeCheck, label: "Médico com CRM ativo" },
                { Icon: ShieldCheck, label: "Receita digital ICP-Brasil, se indicada" },
                { Icon: Smartphone, label: "Pelo celular, sem fila" },
              ].map(({ Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/55"
                >
                  <Icon className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>
          )}
        </div>
      </main>
      <LpFooter />
    </div>
  );
}
