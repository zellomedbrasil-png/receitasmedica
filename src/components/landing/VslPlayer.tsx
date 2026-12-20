import { useRef, useState } from "react";
import { Play } from "lucide-react";

type Props = {
  src: string;
  poster: string;
  /** Texto curto sobre o botão de play, ex.: "Assista: 3 min" */
  label?: string;
  accent?: string;
};

/**
 * Player da VSL em "fachada": até o clique só carrega o poster (~25 KB).
 * O vídeo (preload="none") só é baixado quando a pessoa aperta play,
 * e como o play vem de um clique, o som já sai ligado.
 */
export default function VslPlayer({
  src,
  poster,
  label = "Assista ao vídeo",
  accent = "hsl(160,84%,39%)",
}: Props) {
  const [started, setStarted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const start = () => {
    setStarted(true);
    // espera o <video> montar e dá play dentro do mesmo gesto do usuário
    requestAnimationFrame(() => {
      videoRef.current?.play().catch(() => {
        /* se o navegador recusar, os controles nativos ficam visíveis */
      });
    });
  };

  return (
    <div
      className="relative w-full aspect-video rounded-2xl overflow-hidden"
      style={{
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: "0 30px 80px -20px rgba(0,0,0,0.6), 0 0 0 1px rgba(16,185,129,0.08)",
        background: "#09111F",
      }}
    >
      {started ? (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          controls
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full"
        >
          Seu navegador não reproduz vídeo.
        </video>
      ) : (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 w-full h-full"
          aria-label={`${label} (com som)`}
        >
          <img
            src={poster}
            alt=""
            width={1280}
            height={720}
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <span className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/15" />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <span
              className="flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full transition-transform duration-300 group-hover:scale-110"
              style={{ background: accent, boxShadow: `0 0 0 10px rgba(16,185,129,0.20)` }}
            >
              <Play className="w-7 h-7 md:w-8 md:h-8 ml-1" fill="#0F1115" color="#0F1115" aria-hidden="true" />
            </span>
            <span
              className="px-3 py-1 rounded-full text-xs md:text-sm font-semibold"
              style={{ background: "rgba(9,17,31,0.75)", color: "white" }}
            >
              {label}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
