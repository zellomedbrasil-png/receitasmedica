import { ReactNode } from "react";

/**
 * Capas das publicações, desenhadas em SVG (sem banco de imagens, sem direitos de terceiros
 * e sem foto de paciente). Quadro de 400 x 400; o título fica por cima, na parte de baixo.
 */
export type Capa = "pressao" | "guardar" | "receita" | "descarte" | "antibiotico" | "controlado";

const FUNDOS: Record<Capa, [string, string]> = {
  pressao: ["#0f766e", "#052e2b"],
  guardar: ["#b45309", "#3b1604"],
  receita: ["#047857", "#02281d"],
  descarte: ["#4d7c0f", "#192904"],
  antibiotico: ["#0369a1", "#04243a"],
  controlado: ["#6d28d9", "#210a4d"],
};

const Comprimido = ({ x, y, giro, cor, corte = "#fff" }: { x: number; y: number; giro: number; cor: string; corte?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro})`}>
    <rect x="-32" y="-14" width="64" height="28" rx="14" fill={corte} />
    <path d="M-18 -14H0V14H-18A14 14 0 0 1 -18 -14Z" fill={cor} />
    <rect x="-20" y="-8" width="40" height="5" rx="2.5" fill="#fff" opacity=".4" />
  </g>
);

const QR = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="#0F1115">
    {[[0, 0], [40, 0], [0, 40]].map(([a, b]) => (
      <g key={`${a}-${b}`}>
        <path fillRule="evenodd" d={`M${a} ${b}h22v22h-22zM${a + 4} ${b + 4}v14h14v-14z`} />
        <rect x={a + 8} y={b + 8} width="6" height="6" />
      </g>
    ))}
    {[[27, 2], [27, 14], [30, 27], [4, 28], [14, 28], [42, 28], [54, 30], [40, 42], [52, 42], [46, 52], [56, 56], [28, 44], [28, 56]].map(([a, b]) => (
      <rect key={`${a}.${b}`} x={a} y={b} width="6" height="6" />
    ))}
  </g>
);

const DESENHOS: Record<Capa, ReactNode> = {
  pressao: (
    <>
      <path d="M262 142c44 0 40 78 0 78h-22" fill="none" stroke="#99f6e4" strokeWidth="9" strokeLinecap="round" />
      <rect x="88" y="72" width="164" height="158" rx="26" fill="#f0fdfa" />
      <rect x="106" y="90" width="128" height="86" rx="14" fill="#134e4a" />
      <path d="M118 134h24l9-24 15 46 11-30 6 8h39" fill="none" stroke="#5eead4" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="170" cy="203" r="15" fill="#14b8a6" />
      <rect x="112" y="197" width="30" height="12" rx="6" fill="#99f6e4" />
      <rect x="198" y="197" width="30" height="12" rx="6" fill="#99f6e4" />
      <path d="M322 118c-10-18-36-10-32 12 3 17 32 34 32 34s29-17 32-34c4-22-22-30-32-12z" fill="#fb7185" />
    </>
  ),
  guardar: (
    <>
      <circle cx="326" cy="70" r="30" fill="#fcd34d" />
      <path d="M326 22v-12M326 130v-12M374 70h12M266 70h12M360 36l8-8M284 112l8-8M360 104l8 8M284 28l8 8" stroke="#fcd34d" strokeWidth="7" strokeLinecap="round" />
      <rect x="70" y="58" width="190" height="180" rx="16" fill="#fef3c7" />
      <rect x="84" y="72" width="162" height="70" rx="8" fill="#92400e" />
      <rect x="84" y="154" width="162" height="70" rx="8" fill="#92400e" />
      <rect x="98" y="96" width="34" height="46" rx="5" fill="#fff" />
      <rect x="98" y="110" width="34" height="14" fill="#10b981" />
      <rect x="142" y="106" width="42" height="36" rx="5" fill="#fde68a" />
      <path d="M163 114v20M153 124h20" stroke="#b45309" strokeWidth="6" strokeLinecap="round" />
      <rect x="196" y="92" width="30" height="50" rx="8" fill="#fb923c" />
      <rect x="193" y="86" width="36" height="12" rx="4" fill="#fff" />
      <rect x="104" y="184" width="76" height="40" rx="6" fill="#fff" />
      <rect x="104" y="196" width="76" height="12" fill="#38bdf8" />
      <Comprimido x={212} y={209} giro={0} cor="#f59e0b" />
    </>
  ),
  receita: (
    <>
      <rect x="126" y="38" width="148" height="252" rx="26" fill="#0F1115" stroke="#6ee7b7" strokeWidth="5" />
      <rect x="140" y="60" width="120" height="210" rx="12" fill="#ecfdf5" />
      <rect x="152" y="76" width="64" height="9" rx="4.5" fill="#047857" />
      <rect x="152" y="94" width="96" height="6" rx="3" fill="#a7f3d0" />
      <rect x="152" y="107" width="80" height="6" rx="3" fill="#a7f3d0" />
      <QR x={169} y={130} />
      <circle cx="286" cy="86" r="36" fill="#10b981" stroke="#02281d" strokeWidth="6" />
      <path d="m270 87 12 12 21-24" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  descarte: (
    <>
      <Comprimido x={142} y={54} giro={-28} cor="#fb7185" />
      <Comprimido x={226} y={42} giro={24} cor="#facc15" />
      <Comprimido x={272} y={84} giro={-50} cor="#38bdf8" />
      <path d="M112 118h176l-14 130a16 16 0 0 1-16 14H142a16 16 0 0 1-16-14z" fill="#ecfccb" />
      <rect x="98" y="102" width="204" height="24" rx="12" fill="#a3e635" />
      <g fill="none" stroke="#4d7c0f" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
        <path d="M200 156v66M167 189h66" />
      </g>
    </>
  ),
  antibiotico: (
    <>
      <g fill="#7dd3fc" opacity=".55">
        <path d="M66 86a18 18 0 1 1 .1 0zM64 40v14M64 94v14M34 68h12M84 68h14M42 46l8 8M80 84l8 8" stroke="#7dd3fc" strokeWidth="6" strokeLinecap="round" />
        <path d="M338 196a15 15 0 1 1 .1 0zM338 152v12M338 202v12M312 181h10M354 181h12" stroke="#7dd3fc" strokeWidth="6" strokeLinecap="round" />
      </g>
      <path d="M200 38l92 32v62c0 62-40 100-92 122-52-22-92-60-92-122V70z" fill="#e0f2fe" />
      <path d="M200 58l74 26v48c0 50-31 81-74 100z" fill="#bae6fd" />
      <Comprimido x={200} y={142} giro={-38} cor="#0284c7" corte="#f97316" />
    </>
  ),
  controlado: (
    <>
      <rect x="92" y="48" width="164" height="204" rx="16" fill="#c7d2fe" transform="rotate(-7 174 150)" />
      <rect x="128" y="50" width="164" height="204" rx="16" fill="#fff" />
      <rect x="128" y="50" width="164" height="38" rx="16" fill="#8b5cf6" />
      <rect x="128" y="72" width="164" height="16" fill="#8b5cf6" />
      <g fill="#ddd6fe">
        <rect x="146" y="106" width="110" height="9" rx="4.5" />
        <rect x="146" y="126" width="128" height="9" rx="4.5" />
        <rect x="146" y="146" width="88" height="9" rx="4.5" />
      </g>
      <path d="M148 222c14-26 22 14 34-4s14 6 28-4" fill="none" stroke="#6d28d9" strokeWidth="6" strokeLinecap="round" />
      <rect x="250" y="186" width="82" height="66" rx="14" fill="#facc15" stroke="#210a4d" strokeWidth="6" />
      <path d="M270 186v-16a21 21 0 0 1 42 0v16" fill="none" stroke="#facc15" strokeWidth="11" />
      <circle cx="291" cy="216" r="8" fill="#210a4d" />
    </>
  ),
};

export const ImagemCapa = ({ capa, className }: { capa: Capa; className?: string }) => {
  const [de, ate] = FUNDOS[capa];
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" preserveAspectRatio="xMidYMin slice">
      <defs>
        <linearGradient id={`fundo-${capa}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={de} />
          <stop offset="1" stopColor={ate} />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#fundo-${capa})`} />
      <circle cx="200" cy="150" r="140" fill="#fff" opacity=".07" />
      <g transform="translate(30 4) scale(.85)">{DESENHOS[capa]}</g>
    </svg>
  );
};
