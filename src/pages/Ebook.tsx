import DadosEmpresa from "@/components/DadosEmpresa";
import { PRECO_DEPOIS, comprarEbook, entregaEbook, fimDaOferta, precoEbook } from "@/lib/ebook";
import { useCallback, useEffect, useRef, useState } from "react";
import ebookHeroVideo from "@/assets/ebook-hero.mp4";
import ebookCover3D from "@/assets/capa-ebook-3d.png";
import capReceita from "@/assets/ebook-cap-receita.webp";
import capSus from "@/assets/ebook-cap-sus.webp";
import capFarmaciaPopular from "@/assets/ebook-cap-farmacia-popular.webp";
import capDescontos from "@/assets/ebook-cap-descontos.webp";
import capComparar from "@/assets/ebook-cap-comparar.webp";
import capSeguranca from "@/assets/ebook-cap-seguranca.webp";
import capPlano from "@/assets/ebook-cap-plano.webp";
import paginaSumario from "@/assets/ebook-pagina-sumario.webp";
import paginaComparacao from "@/assets/ebook-pagina-comparacao.webp";
import paginaFicha from "@/assets/ebook-pagina-ficha.webp";
import { motion } from "framer-motion";
import {
  Eye,
  BadgeCheck,
  AlertTriangle,
  BookOpen,
  ShieldCheck,
  CreditCard,
  Lock,
  Smartphone,
  FileText,
  ArrowRight,
  Stethoscope,
  GraduationCap,
  Award,
  Clock,
} from "lucide-react";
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

function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          const dur = 1400;
          const t0 = performance.now();
          const step = (now: number) => {
            const p = Math.min((now - t0) / dur, 1);
            setDisplay(Math.floor(p * value));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [value]);
  return (
    <div ref={ref} className="text-4xl md:text-5xl font-semibold tracking-tight" style={{ color: "hsl(var(--emerald))" }}>
      {prefix}{display.toLocaleString("pt-BR")}{suffix}
    </div>
  );
}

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
        <p className="text-lg font-semibold" style={{ color: "hsl(var(--emerald))" }}>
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
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
              >
                <span className="text-3xl sm:text-4xl font-bold tabular-nums" style={{ color: "white" }}>
                  {u.v}
                </span>
              </div>
              <span className="text-base mt-1.5 font-medium" style={{ color: "rgba(255,255,255,0.80)" }}>
                {u.l}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Data ──────────────────────────────────────────────────────────────── */
const numeros = [
  { valor: 27, rotulo: "páginas" },
  { valor: 7, rotulo: "capítulos" },
  { valor: 7, rotulo: "perguntas para levar à consulta" },
  { valor: 2, rotulo: "fichas para preencher" },
];

/** Capítulos e fotos conforme o PDF vendido (edição de 2026, 27 páginas). */
const chapters = [
  { img: capReceita, title: "Entenda a receita", desc: "O que conferir na caixa." },
  { img: capSus, title: "Como pedir pelo SUS", desc: "Onde ir e quais papéis levar." },
  { img: capFarmaciaPopular, title: "Farmácia Popular", desc: "O que sai de graça e como retirar." },
  { img: capDescontos, title: "Descontos de laboratório", desc: "Quando vale a pena se cadastrar." },
  { img: capComparar, title: "Compare o preço final", desc: "A conta certa, com frete e tudo." },
  { img: capSeguranca, title: "Compra e uso seguro", desc: "Como não cair em loja falsa." },
  { img: capPlano, title: "Seu plano de ação", desc: "A lista para usar antes de pagar." },
];

const paginas = [
  { src: paginaSumario, alt: "Página do sumário do e-book, com os sete capítulos" },
  { src: paginaComparacao, alt: "Página do e-book que compara o preço de 60 comprimidos em duas lojas" },
  { src: paginaFicha, alt: "Página do e-book com a ficha de cotação para preencher" },
];

const perguntas = (entrega: string) => [
  {
    q: "O conteúdo vem de fontes oficiais?",
    a: "Sim. O guia traz links do Ministério da Saúde, da Anvisa e de outros canais oficiais.",
  },
  {
    q: "Serve para o meu remédio?",
    a: "O guia ensina a conferir. O que sai de graça ou com desconto depende do remédio, da receita e das regras de cada programa.",
  },
  {
    q: "É difícil de entender?",
    a: "Não. A linguagem é simples, com exemplos e uma lista para usar na próxima compra.",
  },
  {
    q: "Como recebo o e-book?",
    a: `${entrega} É um PDF. Abre no celular, no tablet e no computador.`,
  },
  {
    q: "E se eu não gostar?",
    a: "Você tem 7 dias para pedir o dinheiro de volta. Devolvemos 100% do valor pago pelo e-book.",
  },
  {
    q: "O que é o receitas.site?",
    a: "Uma plataforma de telemedicina para renovar receitas. Este e-book é uma publicação dela e não inclui consulta.",
  },
];

/* Botão principal: letra branca sobre verde mais escuro, para ler de longe. */
const BOTAO =
  "flex items-center justify-center gap-3 w-full rounded-2xl px-5 py-5 text-xl font-bold leading-tight text-center text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl active:scale-[0.98]";
const estiloBotao = {
  background: "linear-gradient(180deg, #0B9A6D 0%, #047857 100%)",
  border: "1px solid rgba(110,231,183,0.45)",
  boxShadow: "0 0 50px hsl(var(--emerald)/0.45), 0 4px 24px rgba(0,0,0,0.4)",
};

/* Três ilustrações da seção do balcão. */
const Etiquetas = () => (
  <div className="flex flex-col gap-2.5 w-full max-w-[230px]">
    {["Referência", "Similar", "Genérico"].map((nome, i) => (
      <div
        key={nome}
        className="flex items-center justify-between rounded-xl px-4 py-2.5 text-lg font-semibold text-white"
        style={{
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.14)",
          transform: `translateX(${(i - 1) * 10}px)`,
        }}
      >
        {nome}
        {i === 2 ? (
          <span className="rounded-md px-2 text-base font-black" style={{ background: "#FACC15", color: "#111827" }}>G</span>
        ) : (
          <span style={{ color: "rgba(255,255,255,0.80)" }}>R$ ?</span>
        )}
      </div>
    ))}
  </div>
);

const Comparacao = () => (
  <div className="grid grid-cols-2 gap-3 w-full max-w-[270px] text-center">
    <div className="rounded-2xl px-2 py-4" style={{ background: "rgba(255,80,80,0.10)", border: "1px solid rgba(255,80,80,0.30)" }}>
      <p className="text-base" style={{ color: "#FFC2C2" }}>40% de<br />desconto</p>
      <p className="text-3xl font-extrabold mt-1" style={{ color: "#FF9A9A" }}>R$ 60</p>
    </div>
    <div className="rounded-2xl px-2 py-4" style={{ background: "hsl(var(--emerald)/0.14)", border: "1px solid hsl(var(--emerald)/0.45)" }}>
      <p className="text-base" style={{ color: "#A7F3D0" }}>sem<br />cadastro</p>
      <p className="text-3xl font-extrabold mt-1" style={{ color: "#34D399" }}>R$ 54</p>
    </div>
  </div>
);

const DeGraca = () => (
  <div className="relative flex flex-col items-center">
    <div className="absolute inset-0 scale-150 rounded-full blur-3xl" style={{ background: "hsl(var(--emerald)/0.30)" }} />
    <p className="relative text-7xl font-black tracking-tight" style={{ color: "#34D399" }}>R$ 0</p>
    <p className="relative text-lg font-semibold text-white">na Farmácia Popular</p>
  </div>
);

const painPoints = [
  {
    Visual: Etiquetas,
    title: "O mesmo remédio, três opções no balcão",
    desc: "Saiba qual troca é permitida.",
  },
  {
    Visual: Comparacao,
    title: "O “desconto do CPF” pode sair mais caro",
    desc: "Exemplo do guia: compare sempre os dois preços.",
  },
  {
    Visual: DeGraca,
    title: "Tem remédio de graça e ninguém te avisa",
    desc: "Veja se o seu está na lista e o que levar.",
  },
];

/* ─── Page ──────────────────────────────────────────────────────────────── */
import { useSeo } from "@/lib/seo";
const Ebook = () => {
  const [fim] = useState(() => fimDaOferta());
  const [oferta, setOferta] = useState(() => Date.now() < fim);
  const encerrarOferta = useCallback(() => setOferta(false), []);
  const preco = precoEbook(oferta);
  const entrega = entregaEbook(oferta);
  const faqs = perguntas(entrega.resposta);
  useSeo({
    title: `O Código da Farmácia | E-book por R$ ${preco}`,
    description:
      `Guia prático para pagar menos em remédios: programas oficiais, PBMs e descontos legítimos. E-book em PDF por R$ ${preco}.`,
    canonical: "https://receitas.site/ebook",
    jsonLdId: "ld-ebook",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: "O Código da Farmácia",
        description:
          "E-book com guia investigativo para reduzir gastos com medicamentos usando programas oficiais e PBMs.",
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
    <div
      className="min-h-screen font-sans scroll-smooth"
      style={{ background: "#0F1115", color: "#F0F2F5" }}
    >

      {/* ── 1. TRUST BAR ─────────────────────────────────────────────────── */}
      <div
        className="py-3 px-4 text-center text-base flex items-center justify-center gap-2 flex-wrap"
        style={{ background: "hsl(var(--emerald)/0.10)", borderBottom: "1px solid hsl(var(--emerald)/0.20)" }}
      >
        <BadgeCheck className="w-3.5 h-3.5 shrink-0" style={{ color: "hsl(var(--emerald))" }} />
        <span style={{ color: "rgba(255,255,255,0.65)" }}>
          E-book <span className="font-semibold text-white">O Código da Farmácia</span>
        </span>
        <span style={{ color: "rgba(255,255,255,0.25)" }}>·</span>
        <span className="flex items-center gap-1 font-medium" style={{ color: "rgba(255, 200, 100, 0.80)" }}>
          <AlertTriangle className="w-3 h-3 shrink-0" />
          {oferta ? `R$ ${preco} por 24 horas` : "PDF de 27 páginas"}
        </span>
      </div>

      {/* ── 2. HERO ──────────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-14 lg:pt-24 lg:pb-20 overflow-hidden">
        {/* Radial glow bg */}
        <div
          className="absolute w-[900px] h-[900px] top-[-200px] left-1/2 -translate-x-1/2 pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(var(--emerald)/0.10) 0%, transparent 65%)" }}
        />

        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <div className="grid md:grid-cols-2 gap-14 items-center">

            {/* Left copy */}
            <div className="flex flex-col">
              {/* Eyebrow badge */}
              <SR delay={0}>
                <div
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 w-fit"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
                >
                  <Eye className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--emerald))" }} />
                  <span className="text-base font-medium tracking-tight" style={{ color: "rgba(255,255,255,0.85)" }}>
                    Publicação oficial receitas.site
                  </span>
                </div>
              </SR>

              <SR delay={0.08}>
                <h1
                  className="text-4xl sm:text-5xl lg:text-[3.2rem] font-extrabold tracking-tight leading-[1.08] mb-6"
                  style={{ color: "white" }}
                >
                  Você paga mais caro por remédios do que deveria…{" "}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{ backgroundImage: "linear-gradient(90deg, hsl(var(--emerald)), hsl(var(--emerald-glow)))" }}
                  >
                    e o sistema conta com isso.
                  </span>
                </h1>
              </SR>

              <SR delay={0.16}>
                <p className="text-xl leading-relaxed mb-8" style={{ color: "rgba(255,255,255,0.88)" }}>
                  Aprenda a pagar menos e a descobrir o que você pode retirar <strong className="text-white">de graça.</strong>
                </p>
              </SR>

              <SR delay={0.22}>
                <a href="#oferta" className={BOTAO} style={estiloBotao}>
                  <Lock className="w-5 h-5 shrink-0" />
                  Quero Acessar o Código
                  <ArrowRight className="w-6 h-6 shrink-0" />
                </a>
              </SR>

              <SR delay={0.3}>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {[
                    { Icon: ShieldCheck, label: "Compra Segura" },
                    { Icon: Lock, label: "SSL Ativo" },
                    { Icon: BadgeCheck, label: "Garantia 7 Dias" },
                  ].map(({ Icon, label }) => (
                    <div key={label} className="flex items-center gap-2">
                      <Icon className="w-5 h-5" style={{ color: "hsl(var(--emerald))" }} />
                      <span className="text-base font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}>{label}</span>
                    </div>
                  ))}
                </div>
              </SR>
            </div>

            {/* Right — book cover */}
            <SR delay={0.18} className="flex items-center justify-center">
              <div className="relative">
                {/* Ambient glow behind cover */}
                <div
                  className="absolute inset-0 rounded-3xl blur-3xl scale-125 pointer-events-none"
                  style={{ background: "hsl(var(--emerald)/0.20)" }}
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
                    className="w-64 md:w-80 rounded-2xl object-cover"
                    style={{ border: "1px solid rgba(255,255,255,0.10)" }}
                  />
                  {/* Shine overlay */}
                  <div
                    className="absolute inset-0 rounded-2xl pointer-events-none"
                    style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.08) 0%, transparent 50%)" }}
                  />
                </motion.div>
              </div>
            </SR>
          </div>
        </div>
      </section>

      {/* ── 3. NÚMEROS DO GUIA ───────────────────────────────────────────── */}
      <section className="py-10" style={{ background: "#070A0D", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 text-center">
          {numeros.map((n) => (
            <div key={n.rotulo}>
              <AnimatedNumber value={n.valor} />
              <p className="mt-1 text-lg leading-snug" style={{ color: "rgba(255,255,255,0.85)" }}>{n.rotulo}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 4. O BALCÃO ──────────────────────────────────────────────────── */}
      <section className="py-16 md:py-20" style={{ background: "#14181F", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="max-w-6xl mx-auto px-6">
          <SR>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-10 md:mb-14 text-white">
              O balcão da farmácia{" "}
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, hsl(var(--emerald)), hsl(var(--emerald-glow)))" }}>não é transparente.</span>
            </h2>
          </SR>
          <div className="grid md:grid-cols-3 gap-5">
            {painPoints.map(({ Visual, title, desc }, i) => (
              <SR key={title} delay={i * 0.1}>
                <div
                  className="rounded-3xl overflow-hidden h-full flex flex-col transition-all duration-300 hover:-translate-y-1"
                  style={{ background: "linear-gradient(145deg, #1C2030, #14181F)", border: "1px solid rgba(255,255,255,0.10)" }}
                >
                  <div
                    className="h-56 px-6 flex items-center justify-center overflow-hidden"
                    style={{ background: "radial-gradient(circle at 50% 40%, hsl(var(--emerald)/0.16), rgba(7,10,13,0.75) 75%)" }}
                  >
                    <Visual />
                  </div>
                  <div className="p-6 md:p-7">
                    <h3 className="text-2xl font-bold tracking-tight leading-snug mb-2 text-white">{title}</h3>
                    <p className="text-lg leading-relaxed" style={{ color: "rgba(255,255,255,0.80)" }}>{desc}</p>
                  </div>
                </div>
              </SR>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. CAPÍTULOS ─────────────────────────────────────────────────── */}
      <section className="py-16 md:py-20" style={{ background: "#0F1115" }}>
        <div className="max-w-6xl mx-auto px-6">
          <SR>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-10 md:mb-14 text-white">
              O que o receitas.site{" "}
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, hsl(var(--emerald)), hsl(var(--emerald-glow)))" }}>vai revelar para você:</span>
            </h2>
          </SR>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {chapters.map((c, i) => (
              <SR key={c.title} delay={(i % 3) * 0.09}>
                <article
                  className="group relative h-64 sm:h-72 rounded-3xl overflow-hidden flex items-end"
                  style={{ border: "1px solid rgba(255,255,255,0.12)", boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}
                >
                  <img
                    src={c.img}
                    alt=""
                    width={717}
                    height={434}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(7,10,13,0) 25%, rgba(7,10,13,0.88) 66%, #070A0D 100%)" }} />
                  <div className="relative p-6 w-full">
                    <p className="text-base font-bold mb-1" style={{ color: "#34D399" }}>Capítulo {i + 1}</p>
                    <h3 className="text-2xl font-bold tracking-tight text-white">{c.title}</h3>
                    <p className="text-lg mt-1" style={{ color: "rgba(255,255,255,0.88)" }}>{c.desc}</p>
                  </div>
                </article>
              </SR>
            ))}
            <SR delay={0.09} className="lg:col-span-2">
              <article
                className="relative h-64 sm:h-72 rounded-3xl overflow-hidden flex items-end"
                style={{ background: "linear-gradient(135deg, #0B3B2C, #0F1520 70%)", border: "1px solid hsl(var(--emerald)/0.40)" }}
              >
                <img
                  src={paginaFicha}
                  alt=""
                  loading="lazy"
                  className="absolute w-40 sm:w-48 right-6 lg:right-40 top-8 rotate-[8deg] rounded-xl"
                  style={{ boxShadow: "0 24px 60px rgba(0,0,0,0.6)" }}
                />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(7,10,13,0) 25%, rgba(7,10,13,0.86) 72%, #070A0D 100%)" }} />
                <div className="relative p-6">
                  <p className="text-base font-bold mb-1" style={{ color: "#34D399" }}>E mais</p>
                  <h3 className="text-2xl font-bold tracking-tight text-white">Fichas e links oficiais</h3>
                  <p className="text-lg mt-1" style={{ color: "rgba(255,255,255,0.88)" }}>Para anotar preços e a próxima retirada.</p>
                </div>
              </article>
            </SR>
          </div>
        </div>
      </section>

      {/* ── 6. POR DENTRO ────────────────────────────────────────────────── */}
      <section className="pt-16 pb-20 overflow-hidden relative" style={{ background: "#070A0D" }}>
        <div
          className="absolute w-[900px] h-[900px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(var(--emerald)/0.16) 0%, transparent 62%)" }}
        />
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <SR>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-center mb-10 md:mb-14 text-white">
              Veja <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, hsl(var(--emerald)), hsl(var(--emerald-glow)))" }}>por dentro</span>
            </h2>
          </SR>
          <SR>
            <div className="relative mx-auto w-full max-w-[760px] aspect-[4/5] sm:aspect-[7/5]">
              {paginas.map((p, i) => (
                <img
                  key={p.src}
                  src={p.src}
                  alt={p.alt}
                  width={600}
                  height={960}
                  loading="lazy"
                  className={`absolute top-1/2 -translate-y-1/2 h-auto rounded-2xl transition-transform duration-500 ${
                    [
                      "left-0 w-[46%] sm:w-[36%] -rotate-[9deg] hover:rotate-0",
                      "left-1/2 -translate-x-1/2 w-[66%] sm:w-[43%] z-10 hover:scale-[1.03]",
                      "right-0 w-[46%] sm:w-[36%] rotate-[9deg] hover:rotate-0",
                    ][i]
                  }`}
                  style={{ border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0 30px 80px rgba(0,0,0,0.75)" }}
                />
              ))}
            </div>
          </SR>
          <SR className="mt-12 max-w-md mx-auto">
            <a href="#oferta" className={BOTAO} style={estiloBotao}>
              Quero o meu por R$ {preco}
              <ArrowRight className="w-6 h-6 shrink-0" />
            </a>
          </SR>
        </div>
      </section>

      {/* ── 7. AUTORIDADE ────────────────────────────────────────────────── */}
      <section className="py-14 md:py-20" style={{ background: "#14181F", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="max-w-4xl mx-auto px-6">
          <SR>
            <div
              className="rounded-3xl p-8 md:p-12 relative overflow-hidden"
              style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <div
                className="absolute top-0 left-0 w-80 h-80 rounded-full blur-3xl pointer-events-none -translate-y-1/2 -translate-x-1/4"
                style={{ background: "hsl(var(--emerald)/0.07)" }}
              />
              <div className="grid md:grid-cols-[auto_1fr] gap-10 items-start relative z-10">
                {/* Credentials column */}
                <div className="flex flex-col items-center md:items-start gap-4 min-w-[180px]">
                  {/* Avatar */}
                  <div
                    className="w-24 h-24 md:w-32 md:h-32 rounded-3xl flex items-center justify-center"
                    style={{ background: "linear-gradient(145deg, hsl(var(--emerald)/0.2), hsl(var(--emerald)/0.05))", border: "1px solid hsl(var(--emerald)/0.25)" }}
                  >
                    <Stethoscope className="w-10 h-10 md:w-14 md:h-14" style={{ color: "hsl(var(--emerald))" }} strokeWidth={1.5} />
                  </div>
                  {/* Credential badges */}
                  <div className="flex flex-col gap-2 w-full">
                    {[
                      { Icon: GraduationCap, label: "Medicina Baseada em Evidências" },
                      { Icon: Award, label: "Dr. Roberto Arcanjo, médico, CRM-CE 26.155" },
                      { Icon: FileText, label: "receitas.site — Fundador" },
                    ].map(({ Icon, label }) => (
                      <div
                        key={label}
                        className="flex items-center gap-2 px-4 py-3 rounded-xl text-base"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.80)" }}
                      >
                        <Icon className="w-5 h-5 shrink-0" style={{ color: "hsl(var(--emerald))" }} />
                        {label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Text */}
                <div>
                  <p
                    className="text-base font-bold mb-3"
                    style={{ color: "hsl(var(--emerald))" }}
                  >
                    Médico · Fundador do receitas.site
                  </p>
                  <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-4" style={{ color: "white" }}>
                    Fui a fundo no sistema de saúde e descobri o que ninguém te conta.
                  </h2>
                  <p className="text-lg leading-relaxed mb-6" style={{ color: "rgba(255,255,255,0.85)" }}>
                    Muita gente paga por remédio que poderia retirar de graça. Este guia mostra como conferir.
                  </p>
                  <div
                    className="inline-flex items-center gap-2 text-base font-medium px-4 py-2 rounded-full"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(255,255,255,0.80)" }}
                  >
                    <BadgeCheck className="w-4 h-4" style={{ color: "hsl(var(--emerald))" }} />
                    Publicação oficial receitas.site
                  </div>
                </div>
              </div>
            </div>
          </SR>
        </div>
      </section>

      {/* ── CROSS-PROMOTION receitas.site ────────────────────────────────── */}
      <section className="py-10 relative overflow-hidden" style={{ background: "#0E1117" }}>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ boxShadow: "inset 0 0 120px hsl(var(--emerald)/0.04)" }}
        />
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <SR>
            <div
              className="flex flex-col sm:flex-row items-center justify-between gap-6 rounded-2xl px-8 py-7"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: "0 0 60px hsl(var(--emerald)/0.06)",
              }}
            >
              {/* Left zone */}
              <div className="flex items-start gap-4">
                <div
                  className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ background: "hsl(var(--emerald)/0.12)", border: "1px solid hsl(var(--emerald)/0.25)" }}
                >
                  <FileText className="w-5 h-5" style={{ color: "hsl(var(--emerald))" }} />
                </div>
                <div>
                  <p className="text-base font-semibold mb-1" style={{ color: "hsl(var(--emerald))" }}>
                    receitas.site
                  </p>
                  <p className="text-xl font-bold text-white leading-snug">
                    Precisa renovar uma receita médica?
                  </p>
                  <p className="text-lg mt-1" style={{ color: "rgba(255,255,255,0.80)" }}>
                    De segunda a sexta, das 10h às 20h.
                  </p>
                </div>
              </div>

              {/* Right zone — CTA */}
              <a
                href="https://receitas.site"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 inline-flex items-center gap-2 rounded-xl px-6 py-4 text-lg font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                style={{
                  background: "hsl(var(--emerald)/0.15)",
                  border: "1px solid hsl(var(--emerald)/0.4)",
                  color: "hsl(var(--emerald))",
                }}
              >
                Renovar minha Receita
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </SR>
        </div>
      </section>

      {/* ── 8. PITCH FINAL / OFERTA ──────────────────────────────────────── */}
      <section id="oferta" className="py-16 md:py-24 relative overflow-hidden" style={{ background: "#070A0D" }}>
        {/* Big glow bg */}
        <div
          className="absolute w-[900px] h-[900px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(var(--emerald)/0.08) 0%, transparent 60%)" }}
        />

        <div className="max-w-5xl mx-auto px-6 relative z-10">
          {/* Section header — centered above grid */}
          <SR className="text-center mb-10 md:mb-14">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-8"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: "hsl(var(--emerald))" }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: "hsl(var(--emerald))" }} />
              </span>
              <span className="text-base font-medium tracking-tight" style={{ color: "rgba(255,255,255,0.85)" }}>
                {oferta ? "Oferta de 24 horas" : "E-book em PDF"}
              </span>
            </div>

            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-5 leading-tight" style={{ color: "white" }}>
              Quanto vale a sua{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "linear-gradient(90deg, hsl(var(--emerald)), hsl(var(--emerald-glow)))" }}
              >
                tranquilidade financeira?
              </span>
            </h2>
            <p className="text-xl leading-relaxed max-w-2xl mx-auto" style={{ color: "rgba(255,255,255,0.85)" }}>
              Confira antes de pagar o próximo remédio.
            </p>
          </SR>

          {/* 2-column grid: book 3D | price card */}
          <div className="grid md:grid-cols-2 gap-12 lg:gap-16 items-center">

            {/* Left — 3D book mockup */}
            <SR delay={0.08} className="flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                {/* Deep radial glow — matches the teal/emerald bg of the book image */}
                <div
                  className="absolute w-[110%] h-[110%] rounded-full blur-3xl pointer-events-none"
                  style={{
                    background: "radial-gradient(ellipse at 50% 70%, rgba(6,50,35,0.95) 0%, rgba(7,10,13,0.0) 70%)",
                    zIndex: 0,
                  }}
                />
                {/* Outer ambient glow */}
                <div
                  className="absolute w-[85%] h-[85%] rounded-full blur-2xl pointer-events-none"
                  style={{ background: "hsl(var(--emerald)/0.12)", zIndex: 0 }}
                />
                <motion.div
                  animate={{ y: [0, -14, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                  className="relative z-10"
                  style={{
                    filter: "drop-shadow(0 50px 90px rgba(4,30,20,0.98)) drop-shadow(0 8px 32px rgba(16,185,129,0.18))",
                  }}
                >
                  <img
                    src={ebookCover3D}
                    alt="Mockup 3D do E-book: O Código da Farmácia"
                    className="w-72 md:w-80 lg:w-[24rem] object-contain select-none"
                    style={{ mixBlendMode: "normal" }}
                    draggable={false}
                  />
                </motion.div>
              </div>
            </SR>

            {/* Right — price card + CTA */}
            <div className="flex flex-col gap-5">
              {/* Price card */}
              <SR delay={0.14}>
                <div
                  className="rounded-3xl p-6 md:p-10 relative overflow-hidden"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
                >
                  <div
                    className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"
                    style={{ background: "hsl(var(--emerald)/0.18)" }}
                  />
                  <div className="relative z-10">
                    <p className="text-lg font-medium mb-2" style={{ color: "rgba(255,255,255,0.80)" }}>
                      Valor do investimento
                    </p>
                    <div className="flex flex-wrap items-center gap-x-5 mb-3">
                      <span
                        className="text-7xl font-extrabold tracking-tight whitespace-nowrap"
                        style={{ color: "hsl(var(--emerald))" }}
                      >
                        R$ {preco}
                      </span>
                      {oferta && (
                        <span className="text-xl" style={{ color: "rgba(255,255,255,0.85)" }}>
                          por 24 horas
                        </span>
                      )}
                    </div>
                    {oferta && (
                    <div
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-lg font-bold mb-5"
                      style={{ background: "hsl(var(--emerald)/0.15)", color: "hsl(var(--emerald))" }}
                    >
                      R$ {PRECO_DEPOIS} depois
                    </div>
                    )}

                    {oferta && (
                    <div
                      className="flex items-start gap-2.5 rounded-2xl px-4 py-3 mb-6 text-left"
                      style={{ background: "rgba(220, 50, 50, 0.08)", border: "1px solid rgba(220, 50, 50, 0.25)" }}
                    >
                      <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" style={{ color: "#FF9A9A" }} />
                      <p className="text-lg leading-relaxed" style={{ color: "#FFC2C2" }}>
                        <strong style={{ color: "#FFD5D5", fontWeight: 700 }}>Não sei até quando este material ficará disponível.</strong>{" "}
                        O preço vai subir para R$ {PRECO_DEPOIS}.
                      </p>
                    </div>
                    )}

                    {oferta && (
                    <div
                      className="pt-6 mt-2"
                      style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
                    >
                      <CountdownTimer fim={fim} aoTerminar={encerrarOferta} />
                    </div>
                    )}
                  </div>
                </div>
              </SR>

              {/* CTA button */}
              <SR delay={0.20}>
                <a
                  href={comprarEbook(oferta)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={BOTAO}
                  style={estiloBotao}
                >
                  <BookOpen className="w-6 h-6 shrink-0" />
                  Comprar o E-book por R$ {preco}
                  <ArrowRight className="w-6 h-6 shrink-0" />
                </a>
              </SR>

              <SR delay={0.24}>
                <div
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-lg w-full justify-center"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", color: "rgba(255,255,255,0.80)" }}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--emerald))" }} />
                  <span>
                    Garantia Incondicional de{" "}
                    <strong style={{ color: "white", fontWeight: 500 }}>7 Dias.</strong>{" "}
                    Dinheiro de volta sem perguntas.
                  </span>
                </div>

                {/* Payment methods */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  {[
                    { Icon: CreditCard, label: "Cartão de Crédito" },
                    { Icon: Smartphone, label: "Pix" },
                    { Icon: Lock, label: "SSL Seguro" },
                  ].map(({ Icon, label }) => (
                    <div
                      key={label}
                      className="flex items-center gap-2 px-4 py-2 rounded-full text-base"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.80)" }}
                    >
                      <Icon className="w-5 h-5" />
                      {label}
                    </div>
                  ))}
                </div>
              </SR>
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. FAQ ───────────────────────────────────────────────────────── */}
      <section className="py-16 md:py-24" style={{ background: "#0F1115" }}>
        <div className="max-w-3xl mx-auto px-6">
          <SR>
            <div className="mb-6">
                            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight" style={{ color: "white" }}>
                Perguntas frequentes
              </h2>
            </div>
          </SR>

          <SR delay={0.1}>
            <Accordion type="single" collapsible>
              {faqs.map(({ q, a }) => (
                <AccordionItem key={q} value={q} style={{ borderColor: "rgba(255,255,255,0.14)" }}>
                  <AccordionTrigger className="text-left text-xl font-semibold hover:no-underline py-6 gap-4 text-white [&>svg]:h-6 [&>svg]:w-6">
                    {q}
                  </AccordionTrigger>
                  <AccordionContent className="text-lg leading-relaxed pb-6" style={{ color: "rgba(255,255,255,0.85)" }}>
                    {a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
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
