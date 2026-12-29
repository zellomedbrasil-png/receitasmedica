import DadosEmpresa from "@/components/DadosEmpresa";
import { PRECO_DEPOIS, comprarEbook, entregaEbook, fimDaOferta, precoEbook } from "@/lib/ebook";
import { useSeo } from "@/lib/seo";
import { useCallback, useEffect, useState } from "react";
import ebookHeroVideo from "@/assets/ebook-hero.mp4";
import ebookCover3D from "@/assets/capa-ebook-3d.png";
import paginaSumario from "@/assets/ebook-pagina-sumario.webp";
import paginaComparacao from "@/assets/ebook-pagina-comparacao.webp";
import paginaFicha from "@/assets/ebook-pagina-ficha.webp";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, Clock, Landmark, Lock, Pill, Scale, ShieldCheck, Stethoscope } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/* ─── Helpers ───────────────────────────────────────────────────────────── */
const SR = ({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.55, delay, ease: [0.25, 0.1, 0.25, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

/* ─── Contador da oferta desta pessoa (src/lib/ebook.ts) ───────────────── */
function CountdownTimer({ fim, aoTerminar }: { fim: number; aoTerminar: () => void }) {
  const restantes = useCallback(() => Math.max(0, Math.ceil((fim - Date.now()) / 1000)), [fim]);
  const [rem, setRem] = useState(restantes);

  useEffect(() => {
    const id = setInterval(() => {
      const r = restantes();
      setRem(r);
      if (r === 0) aoTerminar();
    }, 1000);
    return () => clearInterval(id);
  }, [restantes, aoTerminar]);

  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(rem / 3600);
  const m = Math.floor((rem % 3600) / 60);
  const s = rem % 60;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-1.5">
        <Clock className="w-5 h-5 shrink-0" style={{ color: "hsl(var(--emerald))" }} />
        <p className="text-base font-semibold" style={{ color: "hsl(var(--emerald))" }}>
          Sua oferta termina em
        </p>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-2">
        {[{ l: "horas", v: pad(h) }, { l: "min", v: pad(m) }, { l: "seg", v: pad(s) }].map((u, i) => (
          <div key={u.l} className="flex items-center gap-2">
            {i > 0 && (
              <span className="text-xl font-bold pb-4" style={{ color: "rgba(255,255,255,0.2)" }}>:</span>
            )}
            <div className="flex flex-col items-center">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
              >
                <span className="text-3xl font-bold tabular-nums" style={{ color: "white" }}>
                  {u.v}
                </span>
              </div>
              <span className="text-base mt-1.5 font-medium" style={{ color: "rgba(255,255,255,0.75)" }}>
                {u.l}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Textos ────────────────────────────────────────────────────────────────
   Feitos para quem tem 60 anos ou mais: frases curtas, uma ideia por vez, e só
   o que o PDF vendido entrega (edição de 2026, 27 páginas). */
const aprende = [
  {
    Icon: Pill,
    title: "Retirar remédio de graça",
    desc: "O que a Farmácia Popular cobre e quais documentos levar.",
  },
  {
    Icon: Landmark,
    title: "Pedir remédio caro pelo SUS",
    desc: "Onde ir, que papéis juntar e como acompanhar o pedido.",
  },
  {
    Icon: Scale,
    title: "Comparar preços do jeito certo",
    desc: "Um desconto de 40% pode sair mais caro que o preço sem cadastro.",
  },
  {
    Icon: ShieldCheck,
    title: "Comprar sem cair em golpe",
    desc: "Três coisas para conferir antes de pagar pela internet.",
  },
];

const paginas = [
  { src: paginaSumario, alt: "Página do sumário do guia, com os sete capítulos" },
  { src: paginaComparacao, alt: "Página do guia que compara o preço de 60 comprimidos em duas lojas" },
  { src: paginaFicha, alt: "Página do guia com a ficha de cotação para preencher" },
];

const perguntas = (entrega: string) => [
  {
    q: "Como recebo o guia?",
    a: `${entrega} É um PDF. Abre no celular, no tablet e no computador.`,
  },
  {
    q: "Serve para o meu remédio?",
    a: "O guia ensina a conferir qualquer remédio com receita. O que sai de graça ou com desconto depende do remédio e das regras de cada programa.",
  },
  {
    q: "E se eu não gostar?",
    a: "Você tem 7 dias para pedir o dinheiro de volta.",
  },
  {
    q: "Inclui consulta ou receita médica?",
    a: "Não. É um guia para ler. Nunca mude a dose nem pare um remédio por conta própria.",
  },
];

const TEXTO = "rgba(255,255,255,0.82)";
const VERDE = "hsl(var(--emerald))";
const BOTAO =
  "flex items-center justify-center gap-3 w-full rounded-2xl px-6 py-5 text-xl font-extrabold text-center leading-tight transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl active:scale-[0.98]";
const estiloBotao = {
  background: VERDE,
  color: "#04130D",
  boxShadow: "0 0 50px hsl(var(--emerald)/0.4), 0 4px 24px rgba(0,0,0,0.4)",
};

const Verde = ({ children }: { children: React.ReactNode }) => (
  <span
    className="bg-clip-text text-transparent"
    style={{ backgroundImage: "linear-gradient(90deg, hsl(var(--emerald)), #34D399)" }}
  >
    {children}
  </span>
);

/* ─── Page ──────────────────────────────────────────────────────────────── */
const Ebook = () => {
  const [fim] = useState(() => fimDaOferta());
  const [oferta, setOferta] = useState(() => Date.now() < fim);
  const encerrarOferta = useCallback(() => setOferta(false), []);
  const preco = precoEbook(oferta);
  const faqs = perguntas(entregaEbook(oferta).resposta);
  useSeo({
    title: `O Código da Farmácia | E-book por R$ ${preco}`,
    description: `Guia em PDF, passo a passo, para conferir se o seu remédio sai de graça ou mais barato. Por R$ ${preco}.`,
    canonical: "https://receitas.site/ebook",
    jsonLdId: "ld-ebook",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: "O Código da Farmácia",
        description: "Guia em PDF para conferir se o remédio sai de graça ou mais barato.",
        brand: { "@type": "Brand", name: "receitas.site" },
        offers: {
          "@type": "Offer",
          price: preco.toFixed(2),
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
    ],
  });

  return (
    <div className="min-h-screen font-sans scroll-smooth" style={{ background: "#0F1115", color: "#F0F2F5" }}>
      {/* ── 1. FAIXA ─────────────────────────────────────────────────────── */}
      {oferta && (
        <p
          className="py-3 px-4 text-center text-base font-semibold"
          style={{ background: "hsl(var(--emerald)/0.14)", borderBottom: "1px solid hsl(var(--emerald)/0.25)", color: "#FFD98A" }}
        >
          Oferta de 24 horas: R$ {preco}
        </p>
      )}

      {/* ── 2. ABERTURA ──────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-16 lg:pt-24 lg:pb-24 overflow-hidden">
        <div
          className="absolute w-[900px] h-[900px] top-[-200px] left-1/2 -translate-x-1/2 pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(var(--emerald)/0.10) 0%, transparent 65%)" }}
        />
        <div className="max-w-5xl mx-auto px-6 relative z-10 grid md:grid-cols-2 gap-14 items-center">
          <div>
            <SR>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] mb-6 text-white">
                Você pode estar pagando por um remédio que <Verde>sai de graça.</Verde>
              </h1>
            </SR>
            <SR delay={0.08}>
              <p className="text-xl leading-relaxed mb-8" style={{ color: TEXTO }}>
                Este guia mostra, passo a passo, como conferir antes de pagar.
              </p>
            </SR>
            <SR delay={0.16}>
              <a href="#oferta" className={BOTAO} style={estiloBotao}>
                Quero o guia por R$ {preco}
                <ArrowRight className="w-6 h-6 shrink-0" />
              </a>
              <p className="mt-4 text-center text-lg" style={{ color: TEXTO }}>
                Garantia de 7 dias
              </p>
            </SR>
          </div>

          <SR delay={0.18} className="flex items-center justify-center">
            <div className="relative">
              <div
                className="absolute inset-0 rounded-3xl blur-3xl scale-125 pointer-events-none"
                style={{ background: "hsl(var(--emerald)/0.18)" }}
              />
              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="relative"
                style={{ filter: "drop-shadow(0 30px 60px rgba(16,185,129,0.25)) drop-shadow(0 8px 24px rgba(0,0,0,0.7))" }}
              >
                <video
                  src={ebookHeroVideo}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-60 md:w-72 rounded-2xl object-cover"
                  style={{ border: "1px solid rgba(255,255,255,0.12)" }}
                />
              </motion.div>
            </div>
          </SR>
        </div>
      </section>

      {/* ── 3. O QUE APRENDE ─────────────────────────────────────────────── */}
      <section className="py-16" style={{ background: "#14181F", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="max-w-5xl mx-auto px-6">
          <SR>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-10 text-white">
              Com o guia, <Verde>você aprende a:</Verde>
            </h2>
          </SR>
          <div className="grid md:grid-cols-2 gap-5">
            {aprende.map(({ Icon, title, desc }, i) => (
              <SR key={title} delay={(i % 2) * 0.09}>
                <div
                  className="flex items-start gap-5 rounded-3xl p-6 md:p-8 h-full transition-all duration-300 hover:-translate-y-1"
                  style={{ background: "linear-gradient(145deg, #1a2535, #0F1520)", border: "1px solid rgba(255,255,255,0.10)" }}
                >
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: "hsl(var(--emerald)/0.15)", border: "1px solid hsl(var(--emerald)/0.35)" }}
                  >
                    <Icon className="w-7 h-7" style={{ color: VERDE }} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-1.5 text-white">{title}</h3>
                    <p className="text-lg leading-relaxed" style={{ color: TEXTO }}>{desc}</p>
                  </div>
                </div>
              </SR>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. POR DENTRO ────────────────────────────────────────────────── */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-6">
          <SR>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3 text-white">Veja por dentro</h2>
            <p className="text-lg leading-relaxed mb-8" style={{ color: TEXTO }}>
              27 páginas, com 7 perguntas para levar à consulta e 2 fichas para preencher.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              {paginas.map((p, i) => (
                <img
                  key={p.src}
                  src={p.src}
                  alt={p.alt}
                  width={600}
                  height={960}
                  loading="lazy"
                  className={`h-auto rounded-2xl transition-transform duration-300 hover:-translate-y-1 ${
                    i === 1 ? "col-span-2 md:col-span-1 order-first md:order-none w-full" : "w-full"
                  }`}
                  style={{ border: "1px solid rgba(255,255,255,0.10)", boxShadow: "0 24px 60px rgba(0,0,0,0.5)" }}
                />
              ))}
            </div>
          </SR>
        </div>
      </section>

      {/* ── 5. OFERTA ────────────────────────────────────────────────────── */}
      <section id="oferta" className="py-16 md:py-24 relative overflow-hidden" style={{ background: "#070A0D" }}>
        <div
          className="absolute w-[900px] h-[900px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(var(--emerald)/0.10) 0%, transparent 60%)" }}
        />
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <SR className="text-center mb-10">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-white">
              Confira antes de <Verde>pagar o próximo remédio</Verde>
            </h2>
          </SR>

          <div className="grid md:grid-cols-2 gap-10 lg:gap-16 items-center">
            <SR delay={0.08} className="flex items-center justify-center">
              <motion.img
                animate={{ y: [0, -14, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                src={ebookCover3D}
                alt="Capa do guia O Código da Farmácia"
                className="w-56 md:w-80 lg:w-[22rem] object-contain select-none"
                style={{ filter: "drop-shadow(0 50px 90px rgba(4,30,20,0.98)) drop-shadow(0 8px 32px rgba(16,185,129,0.18))" }}
                draggable={false}
              />
            </SR>

            <div className="flex flex-col gap-5">
              <SR delay={0.14}>
                <div
                  className="rounded-3xl p-6 md:p-10 text-center"
                  style={{ background: "linear-gradient(145deg, #12201c, #0c1114)", border: "1px solid rgba(255,255,255,0.14)" }}
                >
                  <p className="text-7xl font-extrabold tracking-tight whitespace-nowrap" style={{ color: VERDE }}>
                    R$ {preco}
                  </p>
                  {oferta && (
                    <>
                      <p className="mt-2 mb-6 text-lg" style={{ color: TEXTO }}>
                        por 24 horas. Depois, R$ {PRECO_DEPOIS}.
                      </p>
                      <CountdownTimer fim={fim} aoTerminar={encerrarOferta} />
                      <div
                        className="flex items-start gap-3 rounded-2xl px-4 py-4 mt-6 text-left"
                        style={{ background: "rgba(255,80,80,0.10)", border: "1px solid rgba(255,80,80,0.30)" }}
                      >
                        <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" style={{ color: "#FF9A9A" }} />
                        <p className="text-lg leading-relaxed" style={{ color: "#FFC2C2" }}>
                          <strong>Não sei até quando este material ficará disponível.</strong> O preço vai subir para R$ {PRECO_DEPOIS}.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </SR>

              <SR delay={0.2}>
                <a href={comprarEbook(oferta)} target="_blank" rel="noopener noreferrer" className={BOTAO} style={estiloBotao}>
                  Comprar o guia por R$ {preco}
                  <ArrowRight className="w-6 h-6 shrink-0" />
                </a>
                <p className="mt-4 flex items-center justify-center gap-2 text-lg" style={{ color: TEXTO }}>
                  <Lock className="w-5 h-5 shrink-0" style={{ color: VERDE }} />
                  Pix ou cartão
                </p>
                <p className="mt-2 text-center text-lg" style={{ color: TEXTO }}>
                  <strong className="text-white">Garantia de 7 dias.</strong> Não gostou, devolvemos seu dinheiro.
                </p>
              </SR>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. QUEM FEZ ──────────────────────────────────────────────────── */}
      <section className="py-14" style={{ background: "#14181F" }}>
        <SR className="max-w-3xl mx-auto px-6 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center shrink-0"
            style={{ background: "hsl(var(--emerald)/0.12)", border: "1px solid hsl(var(--emerald)/0.25)" }}
          >
            <Stethoscope className="w-10 h-10" style={{ color: VERDE }} strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight mb-2 text-white">Feito pela equipe do receitas.site</h2>
            <p className="text-lg leading-relaxed" style={{ color: TEXTO }}>
              Fundador: Dr. Roberto Arcanjo, médico, CRM-CE 26.155.
            </p>
          </div>
        </SR>
      </section>

      {/* ── 7. DÚVIDAS ───────────────────────────────────────────────────── */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-6">
          <SR>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-6 text-white">Dúvidas</h2>
            <Accordion type="single" collapsible>
              {faqs.map(({ q, a }) => (
                <AccordionItem key={q} value={q} style={{ borderColor: "rgba(255,255,255,0.15)" }}>
                  <AccordionTrigger className="text-left text-xl font-semibold hover:no-underline py-6 gap-4 text-white [&>svg]:h-6 [&>svg]:w-6">
                    {q}
                  </AccordionTrigger>
                  <AccordionContent className="text-lg leading-relaxed pb-6" style={{ color: TEXTO }}>
                    {a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="mt-10 text-center text-lg" style={{ color: TEXTO }}>
              Precisa renovar uma receita?{" "}
              <a href="https://receitas.site" className="font-semibold underline underline-offset-4" style={{ color: VERDE }}>
                Conheça o receitas.site
              </a>
            </p>
          </SR>
        </div>
      </section>

      {/* ── 10. FOOTER ───────────────────────────────────────────────────── */}
      <footer className="py-12 px-6" style={{ background: "#070A0D", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="max-w-3xl mx-auto">

          {/* Top row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-8">
            <div>
              <p className="font-semibold text-sm tracking-tight" style={{ color: "rgba(255,255,255,0.85)" }}>receitas.site</p>
              <p className="text-sm mt-0.5" style={{ color: "rgba(255,255,255,0.65)" }}>O Código da Farmácia · Publicação oficial</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {[
                ["Termos de Uso", "/termos"],
                ["Privacidade", "/privacidade"],
                ["Reembolso", "/reembolso"],
                ["Contato", "#"],
              ].map(([l, href]) => (
                <a
                  key={l}
                  href={href}
                  className="text-base hover:opacity-60 transition-opacity"
                  style={{ color: "rgba(255,255,255,0.65)" }}
                >
                  {l}
                </a>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }} className="mb-8" />

          {/* Payment + security */}
          <div className="flex flex-wrap items-center gap-2 mb-8">
            {["Visa", "Mastercard", "Pix"].map((p) => (
              <span
                key={p}
                className="text-sm px-2.5 py-1 rounded-md"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.65)" }}
              >
                {p}
              </span>
            ))}
            <span
              className="flex items-center gap-1 text-sm px-2.5 py-1 rounded-md"
              style={{ background: "hsl(var(--emerald)/0.08)", border: "1px solid hsl(var(--emerald)/0.18)", color: "hsl(var(--emerald))" }}
            >
              <Lock className="w-2.5 h-2.5" /> Ambiente seguro · SSL
            </span>
            <span className="text-sm ml-auto" style={{ color: "rgba(255,255,255,0.65)" }}>
              © 2026 receitas.site
            </span>
          </div>

          <DadosEmpresa className="mb-6 space-y-1 text-sm leading-relaxed text-white/70" />

          {/* Disclaimer jurídico */}
          <p
            className="leading-relaxed"
            style={{ color: "rgba(255,255,255,0.65)", fontSize: "14px" }}
          >
            <strong style={{ color: "rgba(255,255,255,0.65)", fontWeight: 600 }}>Aviso Legal:</strong> Este material tem finalidade exclusivamente informativa e educativa, nos termos do art. 5º, XIV da Constituição Federal. Não constitui prescrição médica, orientação terapêutica individualizada nem promessa de resultado financeiro. As informações sobre programas governamentais e benefícios de laboratórios são públicas e baseadas em regulamentações vigentes do Ministério da Saúde e da Anvisa. O acesso aos programas citados está sujeito a critérios clínicos e disponibilidade por município. <strong style={{ color: "rgba(255,255,255,0.65)", fontWeight: 600 }}>Nunca interrompa um tratamento ou substitua medicamentos sem avaliação do seu médico.</strong> Em caso de dúvida, consulte um profissional de saúde habilitado. O produto é protegido pela Lei nº 9.610/1998 (Lei de Direitos Autorais). Proibida reprodução total ou parcial sem autorização expressa. Compra sujeita ao Código de Defesa do Consumidor (Lei nº 8.078/1990) — direito de arrependimento em até 7 dias corridos.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Ebook;
