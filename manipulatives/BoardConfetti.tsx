/**
 * Lightweight, reduced-motion-safe SVG burst overlay for non-Stage manipulative boards.
 * Renders Okabe-Ito shapes (never relying on color alone) when `celebrating` is true.
 * Under `reducedMotion` or `calmMode`, shows a still celebratory star badge instead of motion.
 */
import { useId } from "react";

export interface BoardConfettiProps {
  celebrating?: boolean;
  bigCelebration?: boolean;
  reducedMotion: boolean;
  calmMode?: boolean;
}

const COLORS = ["#E69F00", "#0072B2", "#56B4E9", "#009E73", "#CC79A7"] as const;

interface PieceSpec {
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  shape: "circle" | "diamond" | "triangle" | "star";
  color: string;
}

const PIECES: readonly PieceSpec[] = [
  { x: 20, y: 12, dx: -14, dy: -22, rot: 25, shape: "star", color: COLORS[0] },
  { x: 32, y: 10, dx: -8, dy: -28, rot: -30, shape: "circle", color: COLORS[1] },
  { x: 45, y: 14, dx: -4, dy: -24, rot: 45, shape: "diamond", color: COLORS[2] },
  { x: 56, y: 11, dx: 6, dy: -29, rot: -20, shape: "triangle", color: COLORS[3] },
  { x: 69, y: 13, dx: 12, dy: -25, rot: 35, shape: "star", color: COLORS[4] },
  { x: 80, y: 10, dx: 16, dy: -20, rot: -40, shape: "circle", color: COLORS[0] },
  { x: 15, y: 24, dx: -18, dy: -16, rot: 15, shape: "diamond", color: COLORS[3] },
  { x: 86, y: 24, dx: 18, dy: -15, rot: -15, shape: "triangle", color: COLORS[1] },
];

const EXTRA_PIECES: readonly PieceSpec[] = [
  { x: 26, y: 22, dx: -12, dy: -32, rot: 60, shape: "circle", color: COLORS[4] },
  { x: 40, y: 20, dx: -6, dy: -34, rot: -55, shape: "star", color: COLORS[0] },
  { x: 62, y: 21, dx: 8, dy: -33, rot: 50, shape: "diamond", color: COLORS[2] },
  { x: 75, y: 22, dx: 14, dy: -30, rot: -60, shape: "triangle", color: COLORS[3] },
];

function ShapeGlyph({ shape, color }: { shape: PieceSpec["shape"]; color: string }) {
  if (shape === "circle") return <circle r={3.2} fill={color} stroke="#2B2340" strokeWidth={0.8} />;
  if (shape === "diamond") return <polygon points="0,-4 3.4,0 0,4 -3.4,0" fill={color} stroke="#2B2340" strokeWidth={0.8} />;
  if (shape === "triangle") return <polygon points="0,-4 3.8,3.2 -3.8,3.2" fill={color} stroke="#2B2340" strokeWidth={0.8} />;
  return (
    <polygon
      points="0,-4.4 1.2,-1.4 4.4,-1.2 1.9,0.8 2.7,3.9 0,2.2 -2.7,3.9 -1.9,0.8 -4.4,-1.2 -1.2,-1.4"
      fill={color}
      stroke="#2B2340"
      strokeWidth={0.7}
    />
  );
}

export default function BoardConfetti({
  celebrating = false,
  bigCelebration = false,
  reducedMotion,
  calmMode = false,
}: BoardConfettiProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (!celebrating) return null;

  const still = reducedMotion || calmMode;
  const pieces = bigCelebration ? [...PIECES, ...EXTRA_PIECES] : PIECES;

  return (
    <div
      data-testid="board-confetti"
      data-motion={still ? "still" : "burst"}
      data-big={bigCelebration ? "true" : "false"}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-12 z-30 flex justify-center overflow-hidden"
      style={{ height: bigCelebration ? 180 : 120 }}
    >
      {still ? (
        <div
          className="mt-2 inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#2B2340] bg-[#FFF07A] px-4 py-1 text-lg font-black text-[#2B2340]"
        >
          <span aria-hidden="true">★</span>
          <span>{bigCelebration ? "Amazing!" : "Nice!"}</span>
        </div>
      ) : (
        <svg viewBox="0 0 100 40" aria-hidden="true" className="h-full w-full max-w-2xl" style={{ overflow: "visible" }}>
          <style>{`
            @keyframes bc-pop-${uid} {
              0% { opacity: 0; transform: translate(0px, 14px) scale(0.4) rotate(0deg); }
              20% { opacity: 1; }
              100% { opacity: 0; transform: translate(var(--bc-dx), var(--bc-dy)) scale(1.15) rotate(var(--bc-rot)); }
            }
          `}</style>
          {pieces.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <g
                style={
                  {
                    "--bc-dx": `${p.dx}px`,
                    "--bc-dy": `${p.dy + 26}px`,
                    "--bc-rot": `${p.rot}deg`,
                    animation: `bc-pop-${uid} 950ms cubic-bezier(0.22, 1, 0.36, 1) ${(i % 4) * 55}ms both`,
                  } as React.CSSProperties
                }
              >
                <ShapeGlyph shape={p.shape} color={p.color} />
              </g>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
