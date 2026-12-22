import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, Crown, ShieldCheck, type LucideIcon } from "lucide-react";

/*
 * Bloco de planos usado em todas as versões da home (/, /sem-video, /v3, /v3-video).
 * Só cuida do visual: cada página passa o próprio texto, palavra por palavra.
 */

type Icone = LucideIcon;

type Cta = { texto: ReactNode; href: string; onClick?: () => void };

export type Plano = {
  nome: string;
  /** Parte inteira do preço, ex.: "39". */
  valor: string;
  /** Centavos (",00") ou período ("/mês"). */
  sufixo: string;
  descricao?: string;
  /** Selo pequeno abaixo do preço, ex.: "Equivalente a menos de R$ 1 por dia". */
  destaquePreco?: ReactNode;
  itens: { texto: string; Icon?: Icone }[];
  /** Sem cta, o plano aparece como "Em breve", sem botão de contratar. */
  cta?: Cta;
  rodape: ReactNode;
  /** Selo no canto do cartão comum, ex.: "Pagamento único". */
  etiqueta?: string;
};

const Revela = ({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 28 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 0.7, delay, ease: [0.25, 0.1, 0.25, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

const Preco = ({ valor, sufixo, destaque }: { valor: string; sufixo: string; destaque?: boolean }) => {
  const periodo = sufixo.startsWith("/");
  return (
    <div className="flex items-start gap-1.5" aria-hidden="true">
      <span className={`mt-3 text-xl font-semibold ${destaque ? "text-emerald-200/70" : "text-white/45"}`}>R$</span>
      <span
        className={`text-[88px] font-extrabold leading-[0.9] tracking-[-0.06em] tabular-nums ${
          destaque
            ? "bg-gradient-to-b from-white via-white to-emerald-200 bg-clip-text text-transparent"
            : "text-white"
        }`}
      >
        {valor}
      </span>
      <span
        className={`text-xl font-semibold ${periodo ? "self-end mb-2" : "mt-3"} ${
          destaque ? "text-emerald-200/70" : "text-white/45"
        }`}
      >
        {sufixo}
      </span>
    </div>
  );
};

const Itens = ({ itens, destaque }: { itens: Plano["itens"]; destaque?: boolean }) => (
  <ul className="flex-1 divide-y divide-white/[0.06]" role="list">
    {itens.map(({ texto, Icon }) => {
      const I = Icon ?? Check;
      return (
        <li key={texto} className="flex items-start gap-3.5 py-3.5 text-[15px] leading-snug first:pt-0 last:pb-0">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              destaque
                ? "bg-gradient-to-br from-emerald-400/25 to-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/30"
                : "bg-white/[0.06] text-white/70 ring-1 ring-white/10"
            }`}
            aria-hidden="true"
          >
            <I className="h-3.5 w-3.5" strokeWidth={Icon ? 2 : 3} />
          </span>
          <span className={`pt-1 ${destaque ? "text-white/90" : "text-white/70"}`}>{texto}</span>
        </li>
      );
    })}
  </ul>
);

const Botao = ({ cta, destaque }: { cta: Cta; destaque?: boolean }) => {
  const externo = cta.href.startsWith("http");
  return (
    <a
      href={cta.href}
      {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={cta.onClick}
      className={`group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-[18px] text-[15px] font-bold transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1115] ${
        destaque
          ? "bg-gradient-to-r from-emerald-300 via-emerald-400 to-emerald-500 text-[#04241A] shadow-[0_14px_40px_-10px_rgba(16,185,129,0.75)] hover:shadow-[0_18px_50px_-8px_rgba(16,185,129,0.9)]"
          : "border border-white/15 bg-white/[0.06] text-white hover:border-white/30 hover:bg-white/[0.1]"
      }`}
    >
      {destaque && (
        <span
          className="planos-brilho pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent"
          aria-hidden="true"
        />
      )}
      <span className="relative">{cta.texto}</span>
      <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </a>
  );
};

export const PlanosPremium = ({
  avulsa,
  assinatura,
  seloRecomendado = assinatura.cta ? "Recomendado" : "Em breve",
  garantia,
}: {
  avulsa: Plano & { cta: Cta };
  assinatura: Plano;
  seloRecomendado?: string;
  /** Faixa opcional abaixo dos cartões (ex.: reembolso). */
  garantia?: ReactNode;
}) => (
  <div className="relative">
    <style>{`
      @keyframes planos-giro { to { transform: rotate(360deg); } }
      @keyframes planos-brilho { 0%, 70% { transform: translateX(0) skewX(-12deg); } 100% { transform: translateX(450%) skewX(-12deg); } }
      .planos-borda { animation: planos-giro 7s linear infinite; }
      .planos-brilho { animation: planos-brilho 4.5s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .planos-borda, .planos-brilho { animation: none; } }
    `}</style>

    {/* Luz de fundo atrás da assinatura */}
    <div
      className="pointer-events-none absolute -top-24 right-0 h-[520px] w-[620px] max-w-full rounded-full bg-emerald-500/[0.13] blur-[120px] md:right-[-6%]"
      aria-hidden="true"
    />

    <div className="relative mx-auto grid max-w-[1000px] items-stretch gap-8 md:grid-cols-[1fr_1.08fr] md:gap-6 lg:gap-8">
      {/* Avulsa */}
      <Revela delay={0.05} className={`h-full md:order-1 md:py-6 ${assinatura.cta ? "order-2" : "order-1"}`}>
        <article
          className="relative flex h-full flex-col rounded-[30px] border border-white/[0.08] bg-gradient-to-b from-white/[0.055] to-white/[0.015] p-8 backdrop-blur-sm transition-colors duration-300 hover:border-white/[0.16] md:p-10"
          aria-label={`Plano ${avulsa.nome}: R$ ${avulsa.valor}${avulsa.sufixo}`}
        >
          <div className="flex min-h-[28px] items-center justify-between gap-3">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.16em] text-white/75">{avulsa.nome}</h3>
            {avulsa.etiqueta && (
              <span className="rounded-full border border-white/10 bg-white/[0.05] shrink-0 whitespace-nowrap px-3 py-1 text-[11px] font-semibold text-white/55">
                {avulsa.etiqueta}
              </span>
            )}
          </div>
          <div className="mt-8">
            <Preco valor={avulsa.valor} sufixo={avulsa.sufixo} />
          </div>
          {avulsa.descricao && <p className="mt-5 text-[15px] leading-relaxed text-white/55">{avulsa.descricao}</p>}
          <div className="my-8 h-px bg-gradient-to-r from-white/15 via-white/[0.06] to-transparent" aria-hidden="true" />
          <Itens itens={avulsa.itens} />
          <div className="mt-10">
            <Botao cta={avulsa.cta} destaque={!assinatura.cta} />
            <p className="mt-4 text-center text-xs text-white/35">{avulsa.rodape}</p>
          </div>
        </article>
      </Revela>

      {/* Assinatura */}
      <Revela delay={0.15} className={`h-full md:order-2 ${assinatura.cta ? "order-1" : "order-2 mt-4 md:mt-0"}`}>
        <div className="relative h-full rounded-[32px] p-[1.5px] shadow-[0_40px_100px_-30px_rgba(16,185,129,0.55)]">
          {/* Borda com luz girando */}
          <div className="absolute inset-0 overflow-hidden rounded-[32px]" aria-hidden="true">
            <div className="planos-borda absolute left-1/2 top-1/2 aspect-square w-[300%] md:w-[190%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,rgba(16,185,129,0.15),rgba(110,231,183,0.95),rgba(16,185,129,0.15)_35%,rgba(16,185,129,0.15)_65%,rgba(52,211,153,0.8),rgba(16,185,129,0.15))]" />
          </div>

          <div className="absolute -top-4 left-1/2 z-20 -translate-x-1/2">
            <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-emerald-300 to-emerald-500 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#04241A] shadow-[0_8px_24px_rgba(16,185,129,0.55)] ring-4 ring-[#0F1115]">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              {seloRecomendado}
            </div>
          </div>

          <article
            className="relative flex h-full flex-col overflow-hidden rounded-[30.5px] bg-[#0B1311] p-8 pt-10 md:p-11 md:pt-12"
            aria-label={`Plano ${assinatura.nome}: R$ ${assinatura.valor}${assinatura.sufixo}`}
          >
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_55%_at_85%_0%,rgba(16,185,129,0.22),transparent_65%),radial-gradient(60%_40%_at_0%_100%,rgba(16,185,129,0.08),transparent_70%)]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_bottom,black,transparent_55%)]"
              aria-hidden="true"
            />

            <div className="relative flex h-full flex-col">
              <div className="flex min-h-[28px] items-center">
                <h3 className="text-[13px] font-bold uppercase tracking-[0.16em] text-emerald-300">{assinatura.nome}</h3>
              </div>
              <div className="mt-8">
                <Preco valor={assinatura.valor} sufixo={assinatura.sufixo} destaque />
              </div>
              {assinatura.destaquePreco && (
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" aria-hidden="true" />
                    {assinatura.destaquePreco}
                  </span>
                </div>
              )}
              {assinatura.descricao && (
                <p className="mt-5 text-[15px] leading-relaxed text-white/60">{assinatura.descricao}</p>
              )}
              <div className="my-8 h-px bg-gradient-to-r from-emerald-400/50 via-emerald-400/15 to-transparent" aria-hidden="true" />
              <Itens itens={assinatura.itens} destaque />
              <div className="mt-10">
                {assinatura.cta ? (
                  <Botao cta={assinatura.cta} destaque />
                ) : (
                  <p className="rounded-2xl border border-dashed border-emerald-400/30 py-[18px] text-center text-[15px] font-bold text-emerald-200/80">
                    Em breve
                  </p>
                )}
                <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-white/50">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  {assinatura.rodape}
                </p>
              </div>
            </div>
          </article>
        </div>
      </Revela>
    </div>

    {garantia && (
      <Revela delay={0.25}>
        <div
          className="relative mx-auto mt-12 flex max-w-[1000px] flex-col items-center gap-4 overflow-hidden rounded-3xl border border-emerald-400/15 bg-gradient-to-r from-emerald-500/[0.09] via-white/[0.03] to-emerald-500/[0.05] px-6 py-6 text-center sm:flex-row sm:px-8 sm:text-left"
          role="note"
        >
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/25 to-emerald-500/5 ring-1 ring-emerald-400/30"
            aria-hidden="true"
          >
            <ShieldCheck className="h-6 w-6 text-emerald-300" />
          </span>
          <div className="text-[15px] leading-relaxed text-white/65">{garantia}</div>
        </div>
      </Revela>
    )}
  </div>
);

export default PlanosPremium;
