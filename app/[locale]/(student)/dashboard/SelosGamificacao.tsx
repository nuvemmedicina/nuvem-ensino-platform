import {
  Award,
  CalendarCheck,
  ClipboardCheck,
  Flame,
  Layers,
  Lock,
  PlayCircle,
  Sparkles,
  Star,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { MedalhaId } from "@/lib/gamification";

/**
 * Selos ilustrados da gamificação, no estilo colorido do Google Skills:
 * cada família de medalha tem forma e cor próprias, e o nível do aluno vira
 * uma roseta com fita (como a "Liga de Bronze"). Tudo em SVG, sem imagem.
 */

type Forma = "hexagono" | "losango" | "circulo" | "escudo" | "cartao" | "roseta" | "octogono" | "estrela";

const ESTILO: Record<MedalhaId, { forma: Forma; borda: string; fundo: string; icone: string; Icone: LucideIcon }> = {
  ofensiva: { forma: "losango", borda: "#FDE68A", fundo: "#FCD34D", icone: "#EA580C", Icone: Flame },
  assiduidade: { forma: "circulo", borda: "#A7F3D0", fundo: "#34D399", icone: "#047857", Icone: CalendarCheck },
  aulas: { forma: "hexagono", borda: "#93C5FD", fundo: "#4F7CF7", icone: "#1D4ED8", Icone: PlayCircle },
  provas: { forma: "escudo", borda: "#C4B5FD", fundo: "#8B5CF6", icone: "#6D28D9", Icone: ClipboardCheck },
  flashcards: { forma: "cartao", borda: "#FBCFE8", fundo: "#F472B6", icone: "#BE185D", Icone: Layers },
  certificados: { forma: "roseta", borda: "#FDBA74", fundo: "#F97316", icone: "#C2410C", Icone: Award },
  "de-primeira": { forma: "octogono", borda: "#FCA5A5", fundo: "#EF4444", icone: "#B91C1C", Icone: Target },
  "sem-erro": { forma: "estrela", borda: "#99F6E4", fundo: "#14B8A6", icone: "#0F766E", Icone: Sparkles },
};

/** Cor de destaque de cada família (barra de progresso, etiqueta). */
export const corDaMedalha = (id: MedalhaId) => ESTILO[id].fundo;

function poligono(lados: number, r: number, giro = 0, c = 50) {
  return Array.from({ length: lados }, (_, i) => {
    const a = giro + (i * 2 * Math.PI) / lados;
    return `${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

function estrela(pontas: number, rExt: number, rInt: number, c = 50) {
  return Array.from({ length: pontas * 2 }, (_, i) => {
    const r = i % 2 === 0 ? rExt : rInt;
    const a = -Math.PI / 2 + (i * Math.PI) / pontas;
    return `${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

/** Desenha a forma em dois tamanhos: a borda clara por fora e o miolo por dentro. */
function Forma({ forma, cor, escala }: { forma: Forma; cor: string; escala: number }) {
  const s = escala; // 1 = borda externa, ~0.8 = miolo
  const t = `translate(${50 - 50 * s} ${50 - 50 * s}) scale(${s})`;
  switch (forma) {
    case "hexagono":
      return <polygon points={poligono(6, 47, -Math.PI / 2)} fill={cor} transform={t} strokeLinejoin="round" stroke={cor} strokeWidth={4} />;
    case "octogono":
      return <polygon points={poligono(8, 46, Math.PI / 8)} fill={cor} transform={t} strokeLinejoin="round" stroke={cor} strokeWidth={4} />;
    case "losango":
      return <rect x={18} y={18} width={64} height={64} rx={12} fill={cor} transform={`${t} rotate(45 50 50)`} />;
    case "circulo":
      return <circle cx={50} cy={50} r={46} fill={cor} transform={t} />;
    case "cartao":
      return <rect x={8} y={8} width={84} height={84} rx={24} fill={cor} transform={`${t} rotate(-8 50 50)`} />;
    case "escudo":
      return <path d="M50 4 L88 18 V48 C88 72 70 88 50 96 C30 88 12 72 12 48 V18 Z" fill={cor} transform={t} />;
    case "estrela":
      return <polygon points={estrela(8, 48, 38)} fill={cor} transform={t} strokeLinejoin="round" stroke={cor} strokeWidth={3} />;
    case "roseta":
      return (
        <g transform={t}>
          <circle cx={50} cy={50} r={38} fill={cor} />
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i * 2 * Math.PI) / 14;
            return <circle key={i} cx={50 + 38 * Math.cos(a)} cy={50 + 38 * Math.sin(a)} r={10} fill={cor} />;
          })}
        </g>
      );
  }
}

/**
 * Confetes girando devagar em volta do selo, como no selo da Liga do Google.
 * Usado nas medalhas que acabaram de ser conquistadas e no selo de nível.
 */
export function Confete({ cores }: { cores: string[] }) {
  const pecas = [
    { a: 20, d: 0.52, t: 9, r: 20, q: true },
    { a: 75, d: 0.56, t: 6, r: -15, q: false },
    { a: 140, d: 0.5, t: 7, r: 35, q: true },
    { a: 200, d: 0.55, t: 5, r: 0, q: false },
    { a: 255, d: 0.52, t: 8, r: -30, q: true },
    { a: 320, d: 0.57, t: 6, r: 10, q: true },
  ];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-3 animate-confete-orbita">
      {pecas.map((p, i) => (
        <span
          key={i}
          className="absolute animate-confete-brilho"
          style={{
            left: `${50 + p.d * 100 * Math.cos((p.a * Math.PI) / 180)}%`,
            top: `${50 + p.d * 100 * Math.sin((p.a * Math.PI) / 180)}%`,
            width: p.t,
            height: p.t,
            marginLeft: -p.t / 2,
            marginTop: -p.t / 2,
            background: cores[i % cores.length],
            borderRadius: p.q ? 2 : 999,
            rotate: `${p.r}deg`,
            animationDelay: `${i * 0.35}s`,
          }}
        />
      ))}
    </span>
  );
}

/** Selo de uma família de medalha. Bloqueada = cinza com cadeado. */
export function SeloMedalha({
  id,
  conquistada,
  nova = false,
  tamanho = 88,
}: {
  id: MedalhaId;
  conquistada: boolean;
  nova?: boolean;
  tamanho?: number;
}) {
  const e = ESTILO[id];
  const Icone = e.Icone;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: tamanho, height: tamanho }}>
      {nova && <Confete cores={[e.fundo, e.borda, "#F59E0B"]} />}
      <span
        className={`relative w-full h-full ${conquistada ? "drop-shadow-[0_4px_6px_rgba(0,0,0,0.12)]" : "grayscale opacity-45"}`}
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <Forma forma={e.forma} cor={e.borda} escala={1} />
          <Forma forma={e.forma} cor={e.fundo} escala={0.8} />
          <circle cx={50} cy={50} r={22} fill="#FFFFFF" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center">
          <Icone style={{ color: e.icone, width: tamanho * 0.26, height: tamanho * 0.26 }} strokeWidth={2.4} aria-hidden="true" />
        </span>
      </span>
      {!conquistada && (
        <span className="absolute top-0 -right-1 w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center">
          <Lock className="w-3 h-3 text-muted" aria-hidden="true" />
        </span>
      )}
    </span>
  );
}

/** Cores da roseta por nível: azul-claro, bronze, prata, ouro, esmeralda, roxo. */
const CORES_NIVEL = [
  { borda: "#BFDBFE", fundo: "#60A5FA", fita: "#2563EB" },
  { borda: "#F0B98A", fundo: "#D2791A", fita: "#A85F12" },
  { borda: "#E2E8F0", fundo: "#94A3B8", fita: "#64748B" },
  { borda: "#FDE68A", fundo: "#F59E0B", fita: "#B45309" },
  { borda: "#A7F3D0", fundo: "#10B981", fita: "#047857" },
  { borda: "#DDD6FE", fundo: "#8B5CF6", fita: "#6D28D9" },
];

/** Roseta com fita e o número do nível, com confetes girando em volta. */
export function SeloNivel({ numero, tamanho = 96, animado = true }: { numero: number; tamanho?: number; animado?: boolean }) {
  const c = CORES_NIVEL[Math.min(Math.max(numero, 1), CORES_NIVEL.length) - 1];
  return (
    <span className="relative inline-flex shrink-0" style={{ width: tamanho, height: tamanho * 1.15 }}>
      {animado && <Confete cores={[c.fundo, c.fita, c.borda]} />}
      <svg viewBox="0 0 100 115" className="relative w-full h-full drop-shadow-[0_4px_6px_rgba(0,0,0,0.12)]" aria-hidden="true">
        {/* fita */}
        <path d="M30 62 L30 112 L50 98 L70 112 L70 62 Z" fill={c.fita} />
        <g transform="translate(0 -4)">
          <Forma forma="roseta" cor={c.borda} escala={1} />
          <Forma forma="roseta" cor={c.fundo} escala={0.8} />
        </g>
      </svg>
      <span className="absolute inset-x-0 top-0 flex flex-col items-center justify-center text-white" style={{ height: tamanho * 0.92 }}>
        <Star className="fill-white/90 stroke-none" style={{ width: tamanho * 0.16, height: tamanho * 0.16 }} aria-hidden="true" />
        <span className="font-sans font-bold leading-none tabular-nums" style={{ fontSize: tamanho * 0.3 }}>
          {numero}
        </span>
      </span>
    </span>
  );
}
