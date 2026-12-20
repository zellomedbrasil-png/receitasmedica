import {
  ArrowRight,
  BadgeCheck,
  Car,
  Check,
  ClipboardList,
  FileSignature,
  HeartPulse,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Users,
  CalendarClock,
  Sparkles,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CtaButton, Eyebrow, LpFooter, LpHeader, Reveal } from "@/components/lp/LpShell";
import { useSeo } from "@/lib/seo";
import VslPlayer from "@/components/landing/VslPlayer";
import {
  PRECO_ASSINATURA,
  PRECO_AVULSA,
  REEMBOLSO_URL,
  WA_ASSINATURA,
  WA_AVULSA,
  WA_RENOVAR,
} from "@/lib/receitas";

/*
 * LP nova para teste A/B contra a home atual (/).
 * Texto: "copy Landing page nova" do consultor (17/12/2026), palavra por palavra,
 * exceto onde a regra do site exige outra forma (ver comentários "AJUSTE").
 */

const passos = [
  {
    n: "01",
    Icon: ClipboardList,
    titulo: "Informe seus dados e envie sua receita anterior",
    texto:
      "Preencha o formulário e compartilhe as informações necessárias para que o médico conheça seu histórico de tratamento.",
  },
  {
    n: "02",
    Icon: Stethoscope,
    titulo: "Passe pela avaliação médica",
    texto:
      "Um profissional com CRM ativo analisa sua solicitação e realiza uma teleconsulta para avaliar a continuidade do tratamento.",
  },
  {
    n: "03",
    Icon: FileSignature,
    titulo: "Receba sua receita digital",
    texto:
      "Se o médico considerar a renovação adequada, você recebe o documento digital assinado, com QR Code para verificação de autenticidade.",
  },
];

const beneficios = [
  {
    Icon: Car,
    titulo: "Atendimento sem deslocamento",
    texto:
      "Faça sua solicitação de onde estiver, sem precisar enfrentar trânsito ou perder tempo no caminho até um consultório.",
  },
  {
    Icon: Stethoscope,
    titulo: "Avaliação médica de verdade",
    texto:
      "Sua solicitação é analisada individualmente por um médico habilitado. A emissão depende da avaliação profissional.",
  },
  {
    Icon: ShieldCheck,
    titulo: "Documento digital seguro",
    texto:
      "Receba sua receita com assinatura digital ICP-Brasil e QR Code para verificação de autenticidade.",
  },
  {
    Icon: Smartphone,
    titulo: "Praticidade na hora de apresentar",
    texto:
      "Tenha seu documento disponível no celular para apresentar na farmácia, observadas as regras aplicáveis ao medicamento prescrito.",
  },
];

const publicos = [
  {
    Icon: HeartPulse,
    titulo: "Quem precisa controlar uma condição crônica",
    texto:
      "Pessoas com tratamentos estabelecidos para hipertensão, diabetes, colesterol e outras condições elegíveis.",
  },
  {
    Icon: CalendarClock,
    titulo: "Quem possui uma rotina cheia",
    texto:
      "Profissionais e pessoas que têm dificuldade para encaixar deslocamentos e atendimentos presenciais na agenda.",
  },
  {
    Icon: Sparkles,
    titulo: "Quem busca mais comodidade para cuidar da saúde",
    texto:
      "Pessoas que valorizam a facilidade de resolver etapas administrativas e médicas pelo celular, sem abrir mão da avaliação profissional.",
  },
  {
    Icon: Users,
    titulo: "Quem cuida de familiares",
    texto:
      "Familiares e cuidadores que procuram facilitar o acesso à avaliação médica para a continuidade de tratamentos já estabelecidos.",
  },
];

const seguranca = [
  { Icon: BadgeCheck, texto: "Médicos com registro profissional ativo." },
  { Icon: FileSignature, texto: "Assinatura digital ICP-Brasil." },
  { Icon: Lock, texto: "Proteção de dados conforme a LGPD." },
  // AJUSTE: o original dizia "Atendimento seguindo as normas aplicáveis do CFM".
  { Icon: ShieldCheck, texto: "Atendimento conforme a Res. CFM 2.314/2022." },
  { Icon: QrCode, texto: "QR Code para verificação da autenticidade do documento." },
];

const faqs: { q: string; a: string }[] = [
  {
    q: "A receita digital é aceita nas farmácias?",
    a: "As receitas digitais podem ser utilizadas conforme as regras aplicáveis a cada tipo de medicamento, desde que atendam aos requisitos legais e técnicos.",
  },
  {
    q: "Quanto tempo demora o atendimento?",
    a: "O prazo depende da análise da solicitação e da disponibilidade do atendimento médico. A plataforma informará as condições antes da contratação.",
  },
  {
    q: "Qualquer medicamento pode ser renovado?",
    a: "Não. O serviço possui critérios de elegibilidade e não contempla determinadas categorias de medicamentos e situações clínicas.",
  },
  {
    q: "Vou receber a receita automaticamente após o pagamento?",
    a: "Não. O pagamento dá acesso ao atendimento. A emissão depende da avaliação e da decisão do médico responsável.",
  },
  {
    q: "O atendimento substitui minhas consultas regulares?",
    a: "Não. O serviço é voltado à avaliação de solicitações de renovação e não substitui o acompanhamento médico regular.",
  },
  {
    q: "E se o médico não puder renovar minha receita?",
    a: "Consulte as condições de reembolso aplicáveis à contratação.",
  },
];

const Secao = ({
  id,
  children,
}: {
  id?: string;
  children: React.ReactNode;
}) => (
  <section id={id} className="border-t border-white/[0.08] px-5 py-20 md:px-8 md:py-24">
    <div className="mx-auto max-w-5xl">{children}</div>
  </section>
);

const Titulo = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tighter text-white md:text-4xl">
    {children}
  </h2>
);

const Cartao = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div
    className={`rounded-3xl border border-white/[0.08] bg-white/[0.04] p-7 transition-colors hover:border-emerald-500/30 ${className}`}
  >
    {children}
  </div>
);

const IconeBox = ({ Icon }: { Icon: React.ComponentType<{ className?: string }> }) => (
  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">
    <Icon className="h-5 w-5 text-emerald-500" aria-hidden="true" />
  </span>
);

const Seta = () => <ArrowRight className="h-4 w-4" aria-hidden="true" />;

/** video=true gera a variante /v3-video, com a VSL no hero. */
export default function LandingV3({ video = false }: { video?: boolean }) {
  useSeo({
    title: "Renove sua receita sem sair de casa | receitas.site",
    description:
      "Solicite a renovação da sua receita de uso contínuo pelo celular, passe por avaliação com médico de CRM ativo e receba a receita digital ICP-Brasil, se a emissão for indicada.",
    canonical: "https://receitas.site/",
    noindex: true,
    jsonLdId: video ? "ld-v3-video" : "ld-v3",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0F1115] font-sans text-white antialiased">
      <LpHeader
        cta={
          <CtaButton href={WA_RENOVAR} local="header" className="hidden rounded-xl px-5 py-2.5 sm:inline-flex">
            Solicitar renovação
            <Seta />
          </CtaButton>
        }
      />

      <main>
        {/* 1. Hero */}
        <section className="relative overflow-hidden px-5 pb-28 pt-20 text-center md:px-8">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(ellipse 90% 55% at 50% 0%, rgba(16,185,129,0.14), transparent)" }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-1/2 top-48 h-[280px] w-[700px] -translate-x-1/2 rounded-full bg-emerald-500/[0.07] opacity-60 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-4xl">
            <Reveal>
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/[0.12] px-4 py-2 text-xs font-bold text-emerald-500">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Atendimento online · Médico com CRM ativo
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="mb-6 text-balance text-4xl font-extrabold leading-[1.05] tracking-tighter text-white sm:text-5xl md:text-6xl">
                Sua receita está vencendo?{" "}
                <br className="hidden sm:block" />
                <span className="text-emerald-500">Resolva isso sem sair de casa.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-white/55 md:text-lg">
                Continue seu tratamento com mais praticidade. Solicite a renovação da sua receita médica
                pelo celular, passe por uma avaliação com um médico e receba sua receita digital
                diretamente no WhatsApp, caso a emissão seja indicada.
              </p>
            </Reveal>
            {video && (
              <Reveal delay={0.18}>
                <div className="mx-auto mb-12 max-w-3xl">
                  <VslPlayer src="/vsl/vsl-receitas.mp4" poster="/vsl/vsl-receitas-poster.webp" />
                </div>
              </Reveal>
            )}
            <Reveal delay={0.22}>
              <CtaButton href={WA_RENOVAR} local="hero" className="w-full sm:w-auto">
                Solicitar renovação de receita
                <Seta />
              </CtaButton>
            </Reveal>
            <Reveal delay={0.28}>
              <div className="mt-12 flex flex-wrap justify-center gap-3" aria-label="Selos do serviço">
                {[
                  { Icon: Smartphone, label: "Atendimento online" },
                  { Icon: BadgeCheck, label: "Médico com CRM ativo" },
                  { Icon: ShieldCheck, label: "Receita digital com assinatura ICP-Brasil" },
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
            </Reveal>
          </div>
        </section>

        {/* 2. Identificação */}
        <Secao>
          <Reveal className="mx-auto max-w-3xl">
            <Eyebrow>Tratamento contínuo</Eyebrow>
            <Titulo>
              Quem faz tratamento contínuo não deveria ter que começar tudo de novo a cada renovação.
            </Titulo>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-white/55">
              <p>
                Você já conhece seu medicamento. Sabe os horários, acompanha seu tratamento e mantém
                uma rotina de cuidados.
              </p>
              <p>
                Mas, quando a receita vence, começa novamente o processo: procurar atendimento,
                encontrar um horário disponível, sair de casa e reorganizar seus compromissos.
              </p>
              <p>
                E tudo isso pode ser especialmente complicado quando você precisa manter o tratamento
                em dia.
              </p>
              <p>
                A Receitas oferece uma alternativa: um atendimento médico online para avaliar a
                possibilidade de renovação da sua receita, sem a necessidade de deslocamento.
              </p>
              <p className="font-semibold text-white">
                Mais praticidade para uma necessidade que já faz parte da sua vida.
              </p>
            </div>
            <div className="mt-8">
              <CtaButton href={WA_RENOVAR} local="identificacao" variant="outline">
                Solicitar renovação de receita
                <Seta />
              </CtaButton>
            </div>
          </Reveal>
        </Secao>

        {/* 3. Solução */}
        <Secao id="como-funciona">
          <Reveal>
            <Eyebrow>Como funciona</Eyebrow>
            <Titulo>Sua solicitação começa pelo celular. A avaliação é feita por um médico.</Titulo>
            <p className="mt-4 max-w-3xl text-lg text-white/55">
              Com a Receitas, você não precisa enfrentar o processo tradicional para solicitar uma
              renovação de receita de uso contínuo.
            </p>
            <p className="mt-2 text-lg text-white/55">Todo o atendimento acontece online, em três etapas:</p>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3" role="list">
            {passos.map(({ n, Icon, titulo, texto }, i) => (
              <Reveal key={n} delay={i * 0.08}>
                <div className="h-full" role="listitem">
                  <Cartao className="h-full">
                    <div className="flex items-center justify-between">
                      <span className="text-4xl font-extrabold tracking-tighter text-emerald-500/80">{n}</span>
                      <IconeBox Icon={Icon} />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-white">{titulo}</h3>
                    <p className="mt-2 leading-relaxed text-white/55">{texto}</p>
                  </Cartao>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <p className="text-white/55">Tudo pelo celular, sem deslocamentos desnecessários.</p>
            <CtaButton href={WA_RENOVAR} local="solucao" className="mt-6">
              Quero solicitar minha receita
              <Seta />
            </CtaButton>
          </Reveal>
        </Secao>

        {/* 4. Benefícios */}
        <Secao>
          <Reveal>
            <Eyebrow>Benefícios</Eyebrow>
            <Titulo>Mais facilidade para cuidar de algo que não pode ficar esquecido.</Titulo>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {beneficios.map(({ Icon, titulo, texto }, i) => (
              <Reveal key={titulo} delay={(i % 2) * 0.08}>
                <Cartao className="flex h-full gap-4">
                  <IconeBox Icon={Icon} />
                  <div>
                    <h3 className="text-lg font-bold text-white">{titulo}</h3>
                    <p className="mt-1 leading-relaxed text-white/55">{texto}</p>
                  </div>
                </Cartao>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <CtaButton href={WA_RENOVAR} local="beneficios" variant="outline">
              Solicitar renovação de receita
              <Seta />
            </CtaButton>
          </Reveal>
        </Secao>

        {/* 5. Para quem é */}
        <Secao>
          <Reveal>
            <Eyebrow>Para quem é</Eyebrow>
            <Titulo>Uma alternativa para quem já possui um tratamento estabelecido.</Titulo>
            <p className="mt-4 max-w-3xl text-lg text-white/55">
              A Receitas foi pensada para pessoas que precisam de acompanhamento e utilizam medicamentos
              de uso contínuo.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {publicos.map(({ Icon, titulo, texto }, i) => (
              <Reveal key={titulo} delay={(i % 2) * 0.08}>
                <Cartao className="h-full">
                  <IconeBox Icon={Icon} />
                  <h3 className="mt-4 text-lg font-bold text-white">{titulo}</h3>
                  <p className="mt-1 leading-relaxed text-white/55">{texto}</p>
                </Cartao>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <CtaButton href={WA_RENOVAR} local="para_quem">
              Solicitar renovação de receita
              <Seta />
            </CtaButton>
          </Reveal>
        </Secao>

        {/* 6. Transparência */}
        <Secao>
          <Reveal className="mx-auto max-w-3xl rounded-3xl border border-emerald-500/20 bg-emerald-500/[0.06] p-8 md:p-12">
            <Eyebrow>Transparência</Eyebrow>
            <Titulo>Nem toda receita pode ser renovada online. E isso é importante.</Titulo>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-white/60">
              <p>Nosso compromisso é oferecer um atendimento responsável.</p>
              <p>
                O serviço é destinado à avaliação de solicitações de renovação de tratamentos
                contínuos já estabelecidos.
              </p>
              <p>
                Existem medicamentos e situações que exigem outros tipos de atendimento e não são
                contemplados pela plataforma.
              </p>
              <p>
                Antes de contratar, consulte os critérios de elegibilidade e as condições de
                atendimento.
              </p>
            </div>
            <div className="mt-8">
              <CtaButton href="/quiz" local="transparencia_quiz" variant="outline">
                Ver se meu remédio pode ser avaliado online
                <Seta />
              </CtaButton>
            </div>
          </Reveal>
        </Secao>

        {/* 7. Planos */}
        <Secao id="planos">
          <Reveal className="text-center">
            <Eyebrow>Planos</Eyebrow>
            <Titulo>Escolha a opção que faz mais sentido para sua rotina.</Titulo>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <Reveal>
              <div className="flex h-full flex-col rounded-3xl border border-white/[0.08] bg-white/[0.04] p-8">
                <p className="text-xs font-bold uppercase tracking-widest text-white/40">Consulta avulsa</p>
                <p className="mt-3 text-5xl font-extrabold tracking-tighter text-white">{PRECO_AVULSA}</p>
                <p className="mt-3 text-white/55">Para quem precisa solicitar uma renovação pontual.</p>
                <ul className="mt-6 flex-1 space-y-3 text-white/70">
                  {[
                    "Uma teleconsulta com médico CRM ativo.",
                    "Avaliação individual.",
                    "Receita digital, se indicada pelo médico.",
                    "Assinatura digital ICP-Brasil.",
                    "Envio pelo WhatsApp ou e-mail.",
                    "Suporte pós-consulta pelo WhatsApp.",
                  ].map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <CtaButton href={WA_AVULSA} local="plano_avulsa" variant="outline" className="mt-8">
                  Contratar consulta avulsa
                </CtaButton>
                <p className="mt-3 text-center text-xs text-white/40">Pagamento único. Sem compromisso mensal.</p>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="relative flex h-full flex-col rounded-3xl border-[1.5px] border-emerald-500/50 bg-emerald-500/[0.06] p-8 shadow-[0_0_60px_rgba(16,185,129,0.12)]">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-500">Assinatura mensal</p>
                <p className="mt-3 text-5xl font-extrabold tracking-tighter text-white">
                  {PRECO_ASSINATURA}
                  <span className="text-lg font-semibold tracking-normal text-white/40">/mês</span>
                </p>
                <p className="mt-3 text-white/55">
                  Para quem deseja mais praticidade na gestão das renovações do tratamento contínuo.
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-white/70">
                  {[
                    "Solicitações de renovação incluídas, sujeitas à avaliação médica.",
                    "Alertas de vencimento de receitas.",
                    "Informações sobre interações e medicamentos.",
                    "Suporte prioritário pelo WhatsApp.",
                    "Conteúdo informativo exclusivo.",
                  ].map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <CtaButton href={WA_ASSINATURA} local="plano_assinatura" className="mt-8">
                  Quero assinar por R$ 29/mês
                  <Seta />
                </CtaButton>
                <p className="mt-3 text-center text-xs text-white/40">
                  Cancele quando quiser, conforme as condições da assinatura.
                </p>
              </div>
            </Reveal>
          </div>
        </Secao>

        {/* 8. Segurança */}
        <Secao id="seguranca">
          <Reveal>
            <Eyebrow>Segurança</Eyebrow>
            <Titulo>Sua saúde exige responsabilidade. Seus dados também.</Titulo>
            <div className="mt-6 max-w-3xl space-y-3 text-lg leading-relaxed text-white/55">
              <p>A praticidade do atendimento digital precisa caminhar junto com a segurança.</p>
              <p>
                Na Receitas, o atendimento é realizado por médicos habilitados e segue as diretrizes
                aplicáveis à telemedicina.
              </p>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
            {seguranca.map(({ Icon, texto }, i) => (
              <Reveal key={texto} delay={(i % 3) * 0.06}>
                <div role="listitem" className="flex h-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4 text-white/70">
                  <Icon className="h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                  <span>{texto}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <CtaButton href={WA_RENOVAR} local="seguranca" variant="outline">
              Solicitar renovação de receita
              <Seta />
            </CtaButton>
          </Reveal>
        </Secao>

        {/* 9. FAQ */}
        <Secao id="faq">
          <Reveal>
            <Eyebrow>Dúvidas</Eyebrow>
            <Titulo>Perguntas frequentes</Titulo>
          </Reveal>
          <Reveal>
            <Accordion type="single" collapsible className="mt-10 space-y-3">
              {faqs.map((f, i) => (
                <AccordionItem
                  key={f.q}
                  value={`faq-${i}`}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-6"
                >
                  <AccordionTrigger className="text-left text-base font-semibold text-white hover:no-underline">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-base leading-relaxed text-white/55">
                    {f.a}
                    {i === faqs.length - 1 &&
                      (REEMBOLSO_URL ? (
                        <>
                          {" "}
                          <a href={REEMBOLSO_URL} className="text-emerald-500 underline">
                            Ver política de reembolso
                          </a>
                          .
                        </>
                      ) : (
                        " [PENDENTE: link da política de reembolso]"
                      ))}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </Secao>

        {/* 10. CTA final */}
        <section className="relative overflow-hidden border-t border-white/[0.08] px-5 py-24 text-center md:px-8">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(ellipse 70% 60% at 50% 100%, rgba(16,185,129,0.16), transparent)" }}
            aria-hidden="true"
          />
          <Reveal className="relative mx-auto max-w-3xl">
            <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tighter text-white md:text-5xl">
              Não deixe a renovação da sua receita virar{" "}
              <span className="text-emerald-500">mais uma preocupação na sua rotina.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/55">
              Solicite seu atendimento online, passe por uma avaliação médica e descubra se sua
              receita pode ser renovada digitalmente.
            </p>
            <CtaButton href={WA_RENOVAR} local="cta_final" className="mt-10">
              Solicitar minha renovação
              <Seta />
            </CtaButton>
            <p className="mt-8 text-sm text-white/40">
              Receitas: mais praticidade para cuidar da continuidade do seu tratamento.
            </p>
          </Reveal>
        </section>
      </main>

      <LpFooter />

      {/* Botão fixo no celular */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 sm:hidden"
        style={{ background: "linear-gradient(to top, rgba(15,17,21,0.98) 70%, transparent)" }}
      >
        <CtaButton href={WA_RENOVAR} local="fixo_mobile" className="w-full">
          Solicitar renovação de receita
          <Seta />
        </CtaButton>
      </div>
      <div className="h-20 sm:hidden" aria-hidden="true" />
    </div>
  );
}
