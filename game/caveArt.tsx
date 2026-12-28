/**
 * Octopus Cave's drawings, in the reef style (flat fills, thick ink outlines like `game/boards.tsx`):
 * the cave ledge the path hangs in, a string of ten pearls on its thread, one pearl with its numeral,
 * and the small pictures on the step buttons. All decorative (aria-hidden); the buttons that carry
 * them have the words.
 *
 * The concrete tier is Inky's pearls: a cream pearl with a gloss and its numeral in big ink type with a
 * white edge; every tenth pearl (10, 20, ...) is a golden pearl, the end of its string. The pictorial
 * tier is deliberately plain (CPA): a square cell with an ink outline and the numeral, no pearls.
 * Colours are Okabe-Ito based, and nothing is told by colour alone (the numeral is always written).
 */
import type { ReactNode } from "react";
import { PALETTE } from "./palette";

const INK = PALETTE.ink;
/** A pearl's body: warm cream, with a pale gloss. */
export const PEARL = "#FFF6E6";
/** The tenth pearl of a string: Okabe-Ito yellow, a little warmer. */
export const GOLD_PEARL = "#F5D76E";
/** The thread a string of pearls hangs on: Okabe-Ito reddish purple, darkened. */
const THREAD = "#8E4F78";
/** The cave's rock and its glow. */
const ROCK = "#2E4A5C";
const ROCK_LIGHT = "#3E6276";
/** Okabe-Ito sky blue: the pearls' soft glow and the trail Inky has swum. */
export const GLOW = "#56B4E9";

/**
 * The numeral on a pearl or a cell: heavy ink type with a white edge painted under it, so it reads on
 * cream, gold, glow and the plain chart alike.
 */
export function Numeral({ x, y, n, size }: { x: number; y: number; n: number; size: number }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={size}
      fontWeight={900}
      fill={INK}
      stroke="#FFFFFF"
      strokeWidth={size * 0.22}
      strokeLinejoin="round"
      paintOrder="stroke"
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {n}
    </text>
  );
}

/** The rendered pieces a pearl can be drawn from. */
export type CaveSpriteId = "pearl" | "pearl-gold";

/**
 * Where the rendered piece sprites plug in. The static cel-shaded WebP pieces under `public/sprites/pieces/`
 * (read through `game/pieceSprites.tsx` `pieceSprite()`) include a pearl: once wired here, every pearl is drawn
 * from it, with the numeral and the ink outline still drawn on top. Until then there is no sprite and the
 * SVG pearl below is drawn.
 */
export function caveSpriteUrl(id: CaveSpriteId): string | undefined {
  void id; // no sprite pipeline in this build yet
  return undefined;
}

/** One pearl, centred at (x, y) with radius r. `lit`: Inky has swum past it (a glow ring and sparkle). */
export function Pearl({ x, y, r, n, lit = false }: { x: number; y: number; r: number; n: number; lit?: boolean }) {
  const tenth = n % 10 === 0;
  const sprite = caveSpriteUrl(tenth ? "pearl-gold" : "pearl");
  return (
    <g data-pearl={n}>
      {lit && <circle cx={x} cy={y} r={r + 9} fill={GLOW} opacity={0.55} stroke={INK} strokeWidth={2} strokeDasharray="5 5" />}
      {sprite !== undefined ? (
        <>
          <image href={sprite} x={x - r} y={y - r} width={r * 2} height={r * 2} />
          <circle cx={x} cy={y} r={r} fill="none" stroke={INK} strokeWidth={3.5} />
        </>
      ) : (
        <>
          <circle cx={x} cy={y} r={r} fill={tenth ? GOLD_PEARL : PEARL} stroke={INK} strokeWidth={3.5} />
          {/* the pearl's sheen: a bright crescent at the top-left and a soft shade at the bottom-right */}
          <path d={`M ${x - r * 0.62} ${y - r * 0.15} A ${r * 0.66} ${r * 0.66} 0 0 1 ${x - r * 0.05} ${y - r * 0.66}`} stroke="#FFFFFF" strokeWidth={r * 0.16} fill="none" strokeLinecap="round" opacity={0.95} />
          <path d={`M ${x + r * 0.7} ${y + r * 0.2} A ${r * 0.74} ${r * 0.74} 0 0 1 ${x + r * 0.2} ${y + r * 0.7}`} stroke={tenth ? "#C9A13A" : "#E7D6BC"} strokeWidth={r * 0.12} fill="none" strokeLinecap="round" />
        </>
      )}
      {lit && <path d={`M ${x + r * 0.78} ${y - r * 0.98} l 3 7 l 7 3 l -7 3 l -3 7 l -3 -7 l -7 -3 l 7 -3 z`} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />}
      <Numeral x={x} y={y + 1} n={n} size={n >= 100 ? r * 0.82 : r * 0.98} />
    </g>
  );
}

/** The thread of one string of ten pearls, from x0 to x1 at y, with a knot at each end. */
export function PearlThread({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  return (
    <g>
      <path d={`M ${x0} ${y} Q ${(x0 + x1) / 2} ${y + 10} ${x1} ${y}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
      <path d={`M ${x0} ${y} Q ${(x0 + x1) / 2} ${y + 10} ${x1} ${y}`} stroke={THREAD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <circle cx={x0} cy={y} r={6} fill={THREAD} stroke={INK} strokeWidth={2.5} />
      <circle cx={x1} cy={y} r={6} fill={THREAD} stroke={INK} strokeWidth={2.5} />
    </g>
  );
}

/** The ledge at the mouth of the cave, lit by its pearls: a rounded rock panel behind the strings. */
export function CaveLedge({ w, h }: { w: number; h: number }) {
  return (
    <g data-cave-ledge="">
      <rect x={-14} y={-8} width={w + 28} height={h + 16} rx={34} fill={ROCK} opacity={0.82} stroke={INK} strokeWidth={4} />
      <path d={`M 18 ${h + 2} q 40 -16 80 0 t 80 0 M ${w - 170} ${h + 4} q 40 -14 80 0 t 80 0`} stroke={ROCK_LIGHT} strokeWidth={5} fill="none" strokeLinecap="round" />
      <ellipse cx={w / 2} cy={h / 2} rx={w * 0.46} ry={h * 0.42} fill={GLOW} opacity={0.12} />
    </g>
  );
}

/** The picture on a step button: one pearl (one step along) or a short string (one string up or down). */
export function StepIcon({ kind }: { kind: "pearl" | "string"; pictorial: boolean }): ReactNode {
  const bead = (cx: number, cy: number, r: number) => (
    <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={PEARL} stroke={INK} strokeWidth={2} />
  );
  return (
    <svg width={30} height={18} viewBox="0 0 30 18" aria-hidden="true" style={{ display: "block" }}>
      {kind === "pearl" ? bead(15, 9, 7) : (
        <g>
          <line x1={2} y1={9} x2={28} y2={9} stroke={THREAD} strokeWidth={2.5} />
          {[5, 11, 17, 23].map((cx) => bead(cx, 9, 3.6))}
        </g>
      )}
    </svg>
  );
}
