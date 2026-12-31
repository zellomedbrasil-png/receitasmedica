import { useId } from "react";
import { Archive, FileLock2, HeartPulse, QrCode, Recycle, ShieldPlus, type LucideIcon } from "lucide-react";

/**
 * Capas das publicações na linguagem do site oficial: grafite, luz esmeralda e ícone de
 * traço fino. Desenhadas em SVG, sem banco de imagens e sem foto de paciente.
 * Quadro de 400 x 400; o título fica por cima, na parte de baixo.
 */
export type Capa = "pressao" | "guardar" | "receita" | "descarte" | "antibiotico" | "controlado";

/** Ícone e posição da luz. */
const CAPAS: Record<Capa, [LucideIcon, number, number]> = {
  pressao: [HeartPulse, 300, 60],
  controlado: [FileLock2, 90, 50],
  guardar: [Archive, 330, 170],
  receita: [QrCode, 200, 20],
  antibiotico: [ShieldPlus, 70, 170],
  descarte: [Recycle, 320, 90],
};

export const ImagemCapa = ({ capa, className, mini = false }: { capa: Capa; className?: string; /** Miniatura: só o ícone, no centro. */ mini?: boolean }) => {
  const id = useId();
  const [Icone, x, y] = CAPAS[capa];
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" preserveAspectRatio="xMidYMin slice">
      <defs>
        <radialGradient id={`${id}l`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r="330">
          <stop offset="0" stopColor="#10B981" stopOpacity=".42" />
          <stop offset=".55" stopColor="#10B981" stopOpacity=".1" />
          <stop offset="1" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}p`} width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill="#fff" opacity=".09" />
        </pattern>
      </defs>
      <rect width="400" height="400" fill="#0B1311" />
      <rect width="400" height="400" fill={`url(#${id}p)`} />
      <rect width="400" height="400" fill={`url(#${id}l)`} />
      {mini ? (
        <Icone x="110" y="110" width="180" height="180" strokeWidth={1.4} color="#34D399" />
      ) : (
        <>
          <Icone x="196" y="86" width="260" height="260" strokeWidth={0.4} color="rgba(255,255,255,.13)" transform="rotate(-12 326 216)" />
          <rect x="28" y="28" width="92" height="92" rx="26" fill="rgba(16,185,129,.14)" stroke="rgba(52,211,153,.4)" strokeWidth="1.5" />
          <Icone x="51" y="51" width="46" height="46" strokeWidth={1.6} color="#34D399" />
        </>
      )}
    </svg>
  );
};
