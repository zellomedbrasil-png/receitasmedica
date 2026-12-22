import { ArrowRight, Check, FileText, MessageCircle, RotateCcw } from "lucide-react";
import capa from "@/assets/capa-ebook.webp";
import { CtaButton, Eyebrow, LpFooter, LpHeader, Reveal } from "@/components/lp/LpShell";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { COMPRAR_EBOOK, PRECO_EBOOK, PRECO_EBOOK_TEXTO } from "@/lib/ebook";
import { RESPONSAVEL_TECNICO } from "@/lib/receitas";
import { useSeo } from "@/lib/seo";

/*
 * Página de venda do e-book (produto de baixo valor).
 *
 * Não voltam: contador, "pode sair do ar", preço riscado, depoimentos, nota,
 * número de usuários, "especialista" e economia prometida em valor.
 */

const capitulos = [
  { titulo: "A anatomia da receita médica", texto: "Como o jeito de escrever a receita influencia o que você paga." },
  { titulo: "Direitos pouco conhecidos", texto: "Benefícios previstos em lei e como pedir cada um." },
  { titulo: "Farmácia Popular", texto: "O que o programa oferece de graça e o que levar para retirar." },
  { titulo: "PBMs e descontos de laboratório", texto: "Como funcionam os programas de desconto e como se cadastrar." },
  { titulo: "Estratégias de balcão", texto: "O que perguntar para comparar referência, genérico e similar." },
  { titulo: "Riscos reais", texto: "Sinais de remédio falso e cuidados ao comprar pela internet." },
  { titulo: "Plano de ação", texto: "Um checklist para imprimir e levar à farmácia." },
];

const paraQuem = [
  "Você compra remédio de uso contínuo todo mês.",
  "Você cuida dos remédios de pai, mãe ou outro familiar.",
  "Você nunca sabe se o desconto do balcão é bom de verdade.",
];

const passos = [
  { Icon: MessageCircle, titulo: "Peça pelo WhatsApp", texto: "O botão abre a conversa com a mensagem pronta." },
  { Icon: Check, titulo: "Faça o pagamento", texto: `São ${PRECO_EBOOK_TEXTO}, uma única vez, sem mensalidade.` },
  { Icon: FileText, titulo: "Receba o PDF", texto: "Enviamos pelo WhatsApp depois da confirmação do pagamento." },
];

const faqs = [
  {
    q: "Como recebo o e-book?",
    a: "Em PDF, pelo WhatsApp, depois da confirmação do pagamento. Ele abre no celular, no tablet e no computador.",
  },
  {
    q: "Posso desistir da compra?",
    a: "Sim. Você tem 7 dias, contados do recebimento, para desistir e receber de volta o valor pago. Basta pedir pelo WhatsApp.",
  },
  {
    q: "Preciso entender de saúde para ler?",
    a: "Não. O guia usa linguagem simples e termina com um checklist.",
  },
  {
    q: "O e-book garante que vou economizar?",
    a: "Não. O resultado depende do seu remédio, da farmácia e das regras de cada programa, que podem mudar.",
  },
  {
    q: "O e-book inclui consulta ou receita?",
    a: "Não. Ele é um material informativo e não substitui a avaliação médica. Não troque nem pare um remédio sem falar com o seu médico.",
  },
];

const BotaoComprar = ({ local, className = "" }: { local: string; className?: string }) => (
  <CtaButton href={COMPRAR_EBOOK} local={local} className={`w-full text-base sm:w-auto ${className}`}>
    Quero o e-book por {PRECO_EBOOK_TEXTO}
    <ArrowRight className="h-5 w-5" aria-hidden="true" />
  </CtaButton>
);

const JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "O Código da Farmácia",
    description: "E-book sobre Farmácia Popular, programas de desconto e comparação de preços de remédios.",
    brand: { "@type": "Brand", name: "receitas.site" },
    offers: {
      "@type": "Offer",
      price: PRECO_EBOOK.toFixed(2),
      priceCurrency: "BRL",
      availability: "https://schema.org/InStock",
      url: "https://receitas.site/ebook",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
];

const TITULO_SECAO = "text-balance text-3xl font-extrabold tracking-tighter text-white md:text-4xl";

export default function Ebook() {
  useSeo({
    title: `O Código da Farmácia | E-book por ${PRECO_EBOOK_TEXTO}`,
    description:
      "Guia em PDF para entender a Farmácia Popular, os programas de desconto e a diferença entre genérico, similar e referência.",
    canonical: "https://receitas.site/ebook",
    jsonLdId: "ld-ebook",
    jsonLd: JSON_LD,
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0F1115] font-sans text-white antialiased">
      <LpHeader />
      <main>
        <section className="relative px-5 py-12 md:px-8 md:py-20">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(16,185,129,0.16), transparent)" }}
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.2fr_1fr] md:gap-14">
            <div>
              <Eyebrow>E-book em PDF · 7 capítulos</Eyebrow>
              <h1 className="text-balance text-4xl font-extrabold leading-[1.05] tracking-tighter md:text-5xl">
                Antes de pagar pelo remédio, <span className="text-emerald-500">saiba o que perguntar.</span>
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-white/65">
                O Código da Farmácia explica, em linguagem simples, a Farmácia Popular, os descontos dos laboratórios
                e a diferença entre genérico, similar e referência.
              </p>
              <div className="mt-8">
                <BotaoComprar local="ebook_hero" />
                <p className="mt-3 text-sm text-white/55">Pagamento único. 7 dias para desistir.</p>
              </div>
            </div>
            <img
              src={capa}
              alt="Capa do e-book O Código da Farmácia"
              width={720}
              height={1080}
              className="mx-auto w-56 rounded-2xl border border-white/10 shadow-2xl shadow-black/60 md:w-80"
            />
          </div>
        </section>

        <section className="border-y border-white/[0.06] bg-white/[0.02] px-5 py-14 md:px-8 md:py-20">
          <Reveal className="mx-auto max-w-3xl">
            <h2 className={TITULO_SECAO}>Este guia é para você se:</h2>
            <ul className="mt-8 space-y-4">
              {paraQuem.map((p) => (
                <li key={p} className="flex gap-3 text-lg text-white/75">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section className="px-5 py-14 md:px-8 md:py-20">
          <Reveal className="mx-auto max-w-3xl">
            <h2 className={TITULO_SECAO}>O que você vai encontrar</h2>
            <ol className="mt-8 divide-y divide-white/[0.08]">
              {capitulos.map((c, i) => (
                <li key={c.titulo} className="flex gap-5 py-5">
                  <span className="w-6 shrink-0 text-lg font-extrabold text-emerald-500">{i + 1}</span>
                  <div>
                    <h3 className="font-bold">{c.titulo}</h3>
                    <p className="mt-1 text-white/60">{c.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section
          id="oferta"
          className="border-y border-white/[0.06] bg-white/[0.02] px-5 py-14 md:px-8 md:py-20"
        >
          <Reveal className="mx-auto max-w-3xl">
            <h2 className={TITULO_SECAO}>Como comprar</h2>
            <ol className="mt-8 grid gap-6 sm:grid-cols-3">
              {passos.map(({ Icon, titulo, texto }) => (
                <li key={titulo}>
                  <Icon className="h-6 w-6 text-emerald-500" aria-hidden="true" />
                  <h3 className="mt-3 font-bold">{titulo}</h3>
                  <p className="mt-1 text-white/60">{texto}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 rounded-3xl border border-emerald-500/30 bg-emerald-500/[0.06] p-6 text-center md:p-10">
              <p className="font-semibold text-white/75">O Código da Farmácia, em PDF</p>
              <p className="my-3 text-6xl font-extrabold tracking-tighter">{PRECO_EBOOK_TEXTO}</p>
              <BotaoComprar local="ebook_oferta" />
              <p className="mt-5 flex items-center justify-center gap-2 text-sm text-white/65">
                <RotateCcw className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                Desistiu em até 7 dias? Devolvemos o valor pago.
              </p>
            </div>
          </Reveal>
        </section>

        <section className="px-5 py-14 md:px-8 md:py-20">
          <Reveal className="mx-auto max-w-3xl">
            <h2 className={TITULO_SECAO}>Perguntas frequentes</h2>
            <Accordion type="single" collapsible className="mt-8">
              {faqs.map((f) => (
                <AccordionItem key={f.q} value={f.q} className="border-white/10">
                  <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-base leading-relaxed text-white/65">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="mt-10 text-sm leading-relaxed text-white/55">
              Material informativo publicado pelo receitas.site. Responsável técnico: {RESPONSAVEL_TECNICO}. As regras
              dos programas podem mudar: confirme na farmácia ou no site do Ministério da Saúde.
            </p>
          </Reveal>
        </section>
      </main>
      <LpFooter />
    </div>
  );
}
