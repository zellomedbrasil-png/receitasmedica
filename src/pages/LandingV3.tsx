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
import { CtaButton, LpFooter, LpHeader } from "@/components/lp/LpShell";
import { useSeo } from "@/lib/seo";
import {
  PRECO_ASSINATURA,
  PRECO_AVULSA,
  REEMBOLSO_URL,
  WA_ASSINATURA,
  WA_AVULSA,
  WA_RENOVAR,
  track,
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
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) => (
  <section id={id} className={`px-5 py-16 md:py-20 ${className}`}>
    <div className="mx-auto max-w-5xl">{children}</div>
  </section>
);

const Titulo = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-balance text-2xl font-bold leading-tight text-slate-900 md:text-4xl">
    {children}
  </h2>
);

export default function LandingV3() {
  useSeo({
    title: "Renove sua receita sem sair de casa | receitas.site",
    description:
      "Solicite a renovação da sua receita de uso contínuo pelo celular, passe por avaliação com médico de CRM ativo e receba a receita digital ICP-Brasil, se a emissão for indicada.",
    canonical: "https://receitas.site/",
    noindex: true,
    jsonLdId: "ld-v3",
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
    <div className="min-h-screen bg-white font-sans text-slate-800 antialiased">
      <LpHeader
        cta={
          <CtaButton href={WA_RENOVAR} local="header" className="hidden px-4 py-2 text-sm sm:inline-flex">
            Solicitar renovação
          </CtaButton>
        }
      />

      <main>
        {/* 1. Hero */}
        <section className="bg-gradient-to-b from-emerald-50 to-white px-5 pb-16 pt-14 md:pb-24 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-balance text-3xl font-bold leading-tight text-slate-900 md:text-5xl">
              Sua receita está vencendo? Resolva isso sem sair de casa.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
              Continue seu tratamento com mais praticidade. Solicite a renovação da sua receita médica
              pelo celular, passe por uma avaliação com um médico e receba sua receita digital
              diretamente no WhatsApp, caso a emissão seja indicada.
            </p>
            <div className="mt-8">
              <CtaButton href={WA_RENOVAR} local="hero" className="w-full sm:w-auto">
                Solicitar renovação de receita
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </CtaButton>
            </div>
            <p className="mt-5 text-sm text-slate-500">
              Atendimento online · Médico com CRM ativo · Receita digital com assinatura ICP-Brasil.
            </p>
          </div>
        </section>

        {/* 2. Identificação */}
        <Secao>
          <div className="mx-auto max-w-3xl">
            <Titulo>
              Quem faz tratamento contínuo não deveria ter que começar tudo de novo a cada renovação.
            </Titulo>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-slate-600">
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
              <p className="font-semibold text-slate-900">
                Mais praticidade para uma necessidade que já faz parte da sua vida.
              </p>
            </div>
            <div className="mt-8">
              <CtaButton href={WA_RENOVAR} local="identificacao" variant="outline">
                Solicitar renovação de receita
              </CtaButton>
            </div>
          </div>
        </Secao>

        {/* 3. Solução */}
        <Secao id="como-funciona" className="bg-slate-50">
          <Titulo>Sua solicitação começa pelo celular. A avaliação é feita por um médico.</Titulo>
          <p className="mt-4 max-w-3xl text-lg text-slate-600">
            Com a Receitas, você não precisa enfrentar o processo tradicional para solicitar uma
            renovação de receita de uso contínuo.
          </p>
          <p className="mt-2 text-lg text-slate-600">Todo o atendimento acontece online, em três etapas:</p>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {passos.map(({ n, Icon, titulo, texto }) => (
              <li key={n} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="text-3xl font-bold text-emerald-600">{n}.</span>
                  <Icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{titulo}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{texto}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-center text-slate-600">Tudo pelo celular, sem deslocamentos desnecessários.</p>
          <div className="mt-6 text-center">
            <CtaButton href={WA_RENOVAR} local="solucao">
              Quero solicitar minha receita
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </CtaButton>
          </div>
        </Secao>

        {/* 4. Benefícios */}
        <Secao>
          <Titulo>Mais facilidade para cuidar de algo que não pode ficar esquecido.</Titulo>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {beneficios.map(({ Icon, titulo, texto }) => (
              <div key={titulo} className="flex gap-4 rounded-2xl border border-slate-200 p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                  <Icon className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{titulo}</h3>
                  <p className="mt-1 leading-relaxed text-slate-600">{texto}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <CtaButton href={WA_RENOVAR} local="beneficios" variant="outline">
              Solicitar renovação de receita
            </CtaButton>
          </div>
        </Secao>

        {/* 5. Para quem é */}
        <Secao className="bg-slate-50">
          <Titulo>Uma alternativa para quem já possui um tratamento estabelecido.</Titulo>
          <p className="mt-4 max-w-3xl text-lg text-slate-600">
            A Receitas foi pensada para pessoas que precisam de acompanhamento e utilizam medicamentos
            de uso contínuo.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {publicos.map(({ Icon, titulo, texto }) => (
              <div key={titulo} className="rounded-2xl border border-slate-200 bg-white p-6">
                <Icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-semibold text-slate-900">{titulo}</h3>
                <p className="mt-1 leading-relaxed text-slate-600">{texto}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <CtaButton href={WA_RENOVAR} local="para_quem">
              Solicitar renovação de receita
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </CtaButton>
          </div>
        </Secao>

        {/* 6. Transparência */}
        <Secao>
          <div className="mx-auto max-w-3xl rounded-3xl border-2 border-emerald-100 bg-emerald-50/50 p-8 md:p-10">
            <Titulo>Nem toda receita pode ser renovada online. E isso é importante.</Titulo>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-slate-700">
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
              </CtaButton>
            </div>
          </div>
        </Secao>

        {/* 7. Planos */}
        <Secao id="planos" className="bg-slate-50">
          <Titulo>Escolha a opção que faz mais sentido para sua rotina.</Titulo>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col rounded-3xl border border-slate-200 bg-white p-8">
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Consulta avulsa</p>
              <p className="mt-2 text-4xl font-bold text-slate-900">{PRECO_AVULSA}</p>
              <p className="mt-2 text-slate-600">Para quem precisa solicitar uma renovação pontual.</p>
              <ul className="mt-6 flex-1 space-y-3">
                {[
                  "Uma teleconsulta com médico CRM ativo.",
                  "Avaliação individual.",
                  "Receita digital, se indicada pelo médico.",
                  "Assinatura digital ICP-Brasil.",
                  "Envio pelo WhatsApp ou e-mail.",
                  "Suporte pós-consulta pelo WhatsApp.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <CtaButton href={WA_AVULSA} local="plano_avulsa" variant="outline" className="mt-8">
                Contratar consulta avulsa
              </CtaButton>
              <p className="mt-3 text-center text-sm text-slate-500">Pagamento único. Sem compromisso mensal.</p>
            </div>

            <div className="flex flex-col rounded-3xl border-2 border-emerald-600 bg-white p-8 shadow-lg">
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assinatura mensal</p>
              <p className="mt-2 text-4xl font-bold text-slate-900">
                {PRECO_ASSINATURA}
                <span className="text-lg font-medium text-slate-500">/mês</span>
              </p>
              <p className="mt-2 text-slate-600">
                Para quem deseja mais praticidade na gestão das renovações do tratamento contínuo.
              </p>
              <ul className="mt-6 flex-1 space-y-3">
                {[
                  "Solicitações de renovação incluídas, sujeitas à avaliação médica.",
                  "Alertas de vencimento de receitas.",
                  "Informações sobre interações e medicamentos.",
                  "Suporte prioritário pelo WhatsApp.",
                  "Conteúdo informativo exclusivo.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <CtaButton href={WA_ASSINATURA} local="plano_assinatura" className="mt-8">
                Quero assinar por R$ 29/mês
              </CtaButton>
              <p className="mt-3 text-center text-sm text-slate-500">
                Cancele quando quiser, conforme as condições da assinatura.
              </p>
            </div>
          </div>
        </Secao>

        {/* 8. Segurança */}
        <Secao>
          <Titulo>Sua saúde exige responsabilidade. Seus dados também.</Titulo>
          <div className="mt-6 max-w-3xl space-y-3 text-lg leading-relaxed text-slate-600">
            <p>A praticidade do atendimento digital precisa caminhar junto com a segurança.</p>
            <p>
              Na Receitas, o atendimento é realizado por médicos habilitados e segue as diretrizes
              aplicáveis à telemedicina.
            </p>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {seguranca.map(({ Icon, texto }) => (
              <li key={texto} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                <Icon className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{texto}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <CtaButton href={WA_RENOVAR} local="seguranca" variant="outline">
              Solicitar renovação de receita
            </CtaButton>
          </div>
        </Secao>

        {/* 9. FAQ */}
        <Secao id="faq" className="bg-slate-50">
          <Titulo>Perguntas frequentes</Titulo>
          <Accordion type="single" collapsible className="mt-8 rounded-2xl border border-slate-200 bg-white px-6">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`}>
                <AccordionTrigger className="text-left text-base font-semibold text-slate-900">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed text-slate-600">
                  {f.a}
                  {i === faqs.length - 1 &&
                    (REEMBOLSO_URL ? (
                      <>
                        {" "}
                        <a href={REEMBOLSO_URL} className="text-emerald-700 underline">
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
        </Secao>

        {/* 10. CTA final */}
        <section className="bg-emerald-700 px-5 py-16 text-center text-white md:py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-balance text-2xl font-bold leading-tight md:text-4xl">
              Não deixe a renovação da sua receita virar mais uma preocupação na sua rotina.
            </h2>
            <p className="mt-5 text-lg text-emerald-50">
              Solicite seu atendimento online, passe por uma avaliação médica e descubra se sua
              receita pode ser renovada digitalmente.
            </p>
            <a
              href={WA_RENOVAR}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("cta_click", { local: "cta_final", pagina: window.location.pathname })}
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-4 text-base font-semibold text-emerald-800 shadow-md hover:bg-emerald-50"
            >
              Solicitar minha renovação
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </a>
            <p className="mt-6 text-sm text-emerald-100">
              Receitas: mais praticidade para cuidar da continuidade do seu tratamento.
            </p>
          </div>
        </section>
      </main>

      <LpFooter />

      {/* Botão fixo no celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:hidden">
        <CtaButton href={WA_RENOVAR} local="fixo_mobile" className="w-full py-3">
          Solicitar renovação de receita
        </CtaButton>
      </div>
      <div className="h-16 sm:hidden" aria-hidden="true" />
    </div>
  );
}
