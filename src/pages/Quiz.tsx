import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, RotateCcw, Siren, XCircle } from "lucide-react";
import { CtaButton, Eyebrow, LpFooter, LpHeader } from "@/components/lp/LpShell";
import { useSeo } from "@/lib/seo";
import { PERGUNTAS, Respostas, Resultado, avaliar } from "@/lib/elegibilidade";
import { track, waLink } from "@/lib/receitas";

const WA_QUIZ_OK = waLink("Olá! Fiz o teste de elegibilidade no site e quero solicitar a renovação da minha receita.");
const WA_QUIZ_DUVIDA = waLink("Olá! Fiz o teste de elegibilidade no site e quero tirar uma dúvida sobre o meu remédio.");

const TelaResultado = ({ resultado, refazer }: { resultado: Resultado; refazer: () => void }) => {
  let Icone = CheckCircle2;
  let cor = "text-emerald-500";
  let titulo = "";
  let texto: string[] = [];
  let cta: React.ReactNode = null;

  switch (resultado.tipo) {
    case "provavel":
      titulo = "Seu caso parece estar dentro do que avaliamos online.";
      texto = [
        "Pelas suas respostas, seu tratamento parece se encaixar no serviço. A decisão de renovar é sempre do médico, depois da teleconsulta.",
        ...(resultado.ressalva
          ? ["Como o seu remédio não está entre os mais comuns, o médico confirma no início do atendimento se ele pode ser renovado online."]
          : []),
        "Para agilizar, tenha em mãos a receita anterior ou a caixa do remédio.",
      ];
      cta = (
        <div className="flex flex-col gap-3 sm:flex-row">
          <CtaButton href={WA_QUIZ_OK} local="quiz_provavel">
            Solicitar renovação
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </CtaButton>
          <CtaButton href="/#precos" local="quiz_provavel_precos" variant="outline">
            Ver preços
          </CtaButton>
        </div>
      );
      break;
    case "nao_elegivel":
      Icone = XCircle;
      cor = "text-white/40";
      if (resultado.motivo === "controlado") {
        titulo = "Esse tipo de remédio não renovamos online.";
        texto = [
          "Medicamentos de controle especial (receita amarela, azul ou branca em duas vias) não fazem parte do nosso serviço.",
          "Procure o médico que acompanha o seu tratamento para a renovação.",
        ];
      } else if (resultado.motivo === "antibiotico") {
        titulo = "Antibiótico não é renovado online.";
        texto = [
          "Antibiótico é um tratamento por tempo limitado e depende da avaliação do quadro atual. Por isso não faz parte do serviço.",
          "Se você ainda tem sintomas, procure atendimento médico.",
        ];
      } else {
        titulo = "O serviço é para renovar um tratamento que você já faz.";
        texto = [
          "Para começar um remédio novo, é preciso uma consulta completa, que avalia o diagnóstico com calma.",
          "Procure um médico para essa primeira avaliação. Depois, quando o tratamento estiver estabelecido, a renovação pode ser avaliada online.",
        ];
      }
      break;
    case "urgencia":
      Icone = Siren;
      cor = "text-red-400";
      titulo = "Sintoma novo ou piora precisa de atendimento, não só de renovação.";
      texto = [
        "Procure um pronto atendimento ou o médico que acompanha você.",
        "Em caso de emergência, ligue 192 (SAMU).",
      ];
      break;
    case "duvida":
      Icone = HelpCircle;
      cor = "text-amber-400";
      titulo = "Vale tirar a dúvida antes de contratar.";
      texto = [
        "Sem saber o nome ou o tipo do remédio, não dá para dizer se ele entra no serviço.",
        "Mande no WhatsApp o nome do remédio ou uma foto da caixa para conversarmos antes de você contratar.",
      ];
      cta = (
        <CtaButton href={WA_QUIZ_DUVIDA} local="quiz_duvida">
          Tirar dúvida no WhatsApp
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </CtaButton>
      );
      break;
  }

  return (
    <div>
      <Icone className={`h-12 w-12 ${cor}`} aria-hidden="true" />
      <h2 className="mt-5 text-balance text-2xl font-extrabold leading-tight tracking-tighter text-white md:text-3xl">{titulo}</h2>
      <div className="mt-4 space-y-3 text-lg leading-relaxed text-white/55">
        {texto.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
      {cta && <div className="mt-8">{cta}</div>}
      <p className="mt-8 text-sm text-white/40">
        Este teste é só uma orientação inicial e não é uma avaliação médica.
      </p>
      <button
        type="button"
        onClick={refazer}
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-500 hover:underline"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Refazer o teste
      </button>
    </div>
  );
};

export default function Quiz() {
  useSeo({
    title: "Meu remédio pode ser renovado online? Teste em 3 perguntas | receitas.site",
    description:
      "Responda 3 perguntas e veja se o seu remédio de uso contínuo pode ser avaliado para renovação por telemedicina, antes de contratar.",
    canonical: "https://receitas.site/quiz",
    jsonLdId: "ld-quiz",
  });

  const [passo, setPasso] = useState(0);
  const [respostas, setRespostas] = useState<Respostas>({});
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const focoRef = useRef<HTMLElement | null>(null);
  const interagiu = useRef(false);

  // Leva o foco para a pergunta ou o resultado novo (leitores de tela e teclado).
  useEffect(() => {
    if (interagiu.current) focoRef.current?.focus();
  }, [passo, resultado]);

  const pergunta = PERGUNTAS[passo];

  const responder = (valor: string) => {
    interagiu.current = true;
    const novas = { ...respostas, [pergunta.id]: valor };
    setRespostas(novas);
    if (passo === 0) track("quiz_inicio");
    const r = avaliar(novas);
    if (r) {
      setResultado(r);
      track("quiz_resultado", { resultado: r.tipo, motivo: "motivo" in r ? r.motivo : undefined });
    } else {
      setPasso(passo + 1);
    }
  };

  const refazer = () => {
    setRespostas({});
    setResultado(null);
    setPasso(0);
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
          {!resultado && passo === 0 && (
            <div className="mb-10 text-center">
              <Eyebrow>Teste de elegibilidade</Eyebrow>
              <h1 className="text-balance text-4xl font-extrabold leading-[1.05] tracking-tighter text-white md:text-5xl">
                Meu remédio pode ser <span className="text-emerald-500">renovado online?</span>
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/55">
                Responda 3 perguntas rápidas e veja se o seu caso pode ser avaliado pela telemedicina antes de
                contratar.
              </p>
            </div>
          )}

          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.04] p-6 backdrop-blur md:p-10">
            {resultado ? (
              <div ref={(el) => (focoRef.current = el)} tabIndex={-1} className="outline-none">
                <TelaResultado resultado={resultado} refazer={refazer} />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm text-white/40">
                  <span>
                    Pergunta {passo + 1} de {PERGUNTAS.length}
                  </span>
                  {passo > 0 && (
                    <button
                      type="button"
                      onClick={() => setPasso(passo - 1)}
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
                  aria-valuemax={PERGUNTAS.length}
                  aria-valuenow={passo}
                  aria-label="Progresso do teste"
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${(passo / PERGUNTAS.length) * 100}%` }}
                  />
                </div>

                <fieldset className="mt-8">
                  <legend>
                    <h2
                      ref={(el) => (focoRef.current = el)}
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
                        className={`rounded-2xl border px-5 py-4 text-left text-base font-medium text-white/85 transition-colors hover:border-emerald-500/60 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          respostas[pergunta.id] === o.valor
                            ? "border-emerald-500/60 bg-emerald-500/10"
                            : "border-white/10 bg-white/[0.03]"
                        }`}
                      >
                        {o.rotulo}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
          </div>
        </div>
      </main>
      <LpFooter />
    </div>
  );
}
