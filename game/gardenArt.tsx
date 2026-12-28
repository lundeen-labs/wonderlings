/**
 * Coral Garden's look, in the reef style of the other boards (one ink outline weight, soft palette
 * fills, a glossy highlight, no image assets):
 *
 *   clownfish  Clementine's school: an oval fish with two white bands and a round tail
 *   tang       a tall disc of a fish with a pointed back fin and a forked tail
 *   puffer     a round spiky puffer with little side fins
 *   rooms      the bar model's boxes are anemone "rooms": a pink coral ledge with waving tentacles
 *              along the top (the whole is the long room, the parts the two rooms under it)
 *   cells      the coral ten-frames of add_three: a round coral hole per fish
 *   bubbles    every number on the board sits in a bubble; the unknown sits in an open clam "?"
 *
 * The three fish are told apart by outline (oval with bands, tall disc with a point, round with
 * spikes) as well as colour, so nothing depends on hue alone. The pictorial tier never uses any
 * of this: it draws plain dots in ink-outlined boxes (art.tsx), on purpose.
 */

import type { SnapTarget } from "../interaction/scene";
import { PALETTE } from "./palette";
import { gardenSpriteUrl } from "./gardenSprites";

const INK = PALETTE.ink;
const OUT = 5; // outline width in the 100-unit fish drawings

/** A board caption's font size, never under 16 CSS px on screen (as in art.tsx). */
function readable(scenePx: number): string {
  return `max(${scenePx}px, calc(16px / var(--board-scale, 1)))`;
}

function Eye({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={7} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <circle cx={cx + 1.5} cy={cy} r={3.4} fill={INK} />
    </g>
  );
}

function Clownfish({ locked }: { locked: boolean }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round" opacity={locked ? 0.95 : 1}>
      <path d="M 14 50 Q 2 34 4 28 Q 18 34 24 46 Z M 14 50 Q 2 66 4 72 Q 18 66 24 54 Z" fill={PALETTE.orange} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={56} cy={50} rx={36} ry={24} fill={PALETTE.orange} stroke={INK} strokeWidth={OUT} />
      <path d="M 40 28 Q 34 50 40 72 M 66 27 Q 60 50 66 73" fill="none" stroke="#FFFFFF" strokeWidth={9} />
      <path d="M 40 28 Q 34 50 40 72 M 66 27 Q 60 50 66 73" fill="none" stroke={INK} strokeWidth={2} opacity={0.5} />
      <Eye cx={78} cy={44} />
      <path d="M 50 26 Q 58 14 70 26" fill={PALETTE.orange} stroke={INK} strokeWidth={4} />
    </g>
  );
}

function Tang({ locked }: { locked: boolean }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round" opacity={locked ? 0.95 : 1}>
      <path d="M 16 50 L 2 30 L 8 50 L 2 70 Z" fill={PALETTE.golden} stroke={INK} strokeWidth={OUT} />
      <path d="M 18 50 C 22 22, 44 10, 58 8 L 52 22 C 72 22, 92 36, 94 50 C 92 66, 72 82, 50 84 C 32 82, 20 66, 18 50 Z" fill={PALETTE.sky} stroke={INK} strokeWidth={OUT} />
      <path d="M 34 40 Q 52 30 70 42" fill="none" stroke={INK} strokeWidth={4} opacity={0.55} />
      <Eye cx={76} cy={46} />
    </g>
  );
}

function Puffer({ locked }: { locked: boolean }) {
  const spikes = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <g strokeLinejoin="round" strokeLinecap="round" opacity={locked ? 0.95 : 1}>
      {spikes.map((t) => (
        <line key={t} x1={52 + Math.cos(t) * 30} y1={52 + Math.sin(t) * 30} x2={52 + Math.cos(t) * 42} y2={52 + Math.sin(t) * 42} stroke={INK} strokeWidth={4} />
      ))}
      <path d="M 16 52 L 4 40 L 6 64 Z" fill={PALETTE.lemon} stroke={INK} strokeWidth={4} />
      <circle cx={52} cy={52} r={32} fill={PALETTE.lemon} stroke={INK} strokeWidth={OUT} />
      <circle cx={46} cy={62} r={4} fill={PALETTE.bark} opacity={0.5} />
      <circle cx={60} cy={68} r={3} fill={PALETTE.bark} opacity={0.5} />
      <Eye cx={66} cy={44} />
      <path d="M 74 58 q 6 4 0 8" fill="none" stroke={INK} strokeWidth={3} />
    </g>
  );
}

/**
 * A Coral Garden fish drawn in a w×h box: the rendered sprite when the piece pipeline ships one
 * (`gardenSprites.ts`), else the SVG drawing. A school already home in its room (`locked`) is drawn
 * a little lighter, like every locked pre-fill.
 */
export function FishArt({ skin, w, h, locked = false }: { skin: "clownfish" | "tang" | "puffer"; w: number; h: number; locked?: boolean }) {
  const sprite = gardenSpriteUrl(skin);
  if (sprite !== undefined) {
    return <img src={sprite} alt="" aria-hidden="true" width={w} height={h} draggable={false} style={{ display: "block", objectFit: "contain", opacity: locked ? 0.85 : 1 }} />;
  }
  return (
    <svg width={w} height={h} viewBox="0 8 100 84" preserveAspectRatio="xMidYMid meet" aria-hidden="true" style={{ overflow: "visible", display: "block" }}>
      {skin === "clownfish" ? <Clownfish locked={locked} /> : skin === "tang" ? <Tang locked={locked} /> : <Puffer locked={locked} />}
      <ellipse cx={46} cy={38} rx={10} ry={5} fill="#FFFFFF" opacity={0.5} transform="rotate(-20 46 38)" />
    </svg>
  );
}

/**
 * A garden slot. A zone (capacity > 1) is an anemone room: a coral ledge with tentacles along its
 * top edge. A cell (capacity 1) is a round coral hole in the ten-frame reef.
 */
export function GardenSnapArt({ snap, box, hot }: { snap: SnapTarget; box: { w: number; h: number }; hot: boolean }) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  if (snap.capacity <= 1) {
    const r = Math.min(box.w, box.h) / 2 - 3;
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <circle cx={x} cy={y} r={r + 6} fill={PALETTE.lemon} opacity={0.9} />}
        <circle cx={x} cy={y} r={r} fill={filled ? "#FFE1DC" : "#FFF6F2"} stroke={hot ? INK : PALETTE.coral} strokeWidth={hot ? 3.5 : 3} strokeDasharray={filled ? undefined : "6 4"} />
      </g>
    );
  }
  // Only an open drop zone is dashed; a room that takes no fish (a known whole) is drawn solid.
  return <GardenRoom x={x - box.w / 2} y={y - box.h / 2} w={box.w} h={box.h} hot={hot} dashed={!filled && snap.accepts.length > 0} />;
}

/**
 * An anemone room in scene px (top-left x, y): a coral ledge with tentacles waving along its top.
 * `dashed` draws its inner ink line dashed (an empty drop zone); `pictorial` is the plain bar box.
 */
export function GardenRoom({ x, y, w, h, hot = false, dashed = false }: { x: number; y: number; w: number; h: number; hot?: boolean; dashed?: boolean; pictorial?: boolean }) {
  const tentacles = Math.max(4, Math.floor(w / 22));
  const tx = (i: number) => x + 14 + (i * (w - 28)) / (tentacles - 1);
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={24} fill={PALETTE.lemon} opacity={0.9} />}
      {/* tentacles wave along the top of the room */}
      <g stroke={INK} strokeWidth={2.5} strokeLinecap="round">
        {Array.from({ length: tentacles }, (_, i) => (
          <path key={i} d={`M ${tx(i)} ${y + 4} q ${i % 2 ? 6 : -6} -10 0 -18`} fill="none" />
        ))}
      </g>
      <g fill={PALETTE.lavender}>
        {Array.from({ length: tentacles }, (_, i) => (
          <circle key={i} cx={tx(i)} cy={y - 14} r={4.5} stroke={INK} strokeWidth={2} />
        ))}
      </g>
      <rect x={x} y={y} width={w} height={h} rx={20} fill="#FFF1EE" fillOpacity={0.92} stroke={PALETTE.coral} strokeWidth={4} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill="none" stroke={INK} strokeWidth={2} strokeDasharray={dashed ? "9 7" : undefined} />
    </g>
  );
}

/** A coral plate behind a ten-frame of coral holes (decor); `pictorial` is a plain ink frame. */
export function CoralFrame({ x, y, w, h }: { x: number; y: number; w: number; h: number; pictorial?: boolean }) {
  return (
    <g>
      <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={18} fill={PALETTE.coral} stroke={INK} strokeWidth={3} />
      <path d={`M ${x + 8} ${y + h + 4} q 4 10 0 18 M ${x + w - 10} ${y + h + 4} q -4 12 2 20`} stroke={PALETTE.coral} strokeWidth={6} strokeLinecap="round" fill="none" />
    </g>
  );
}

/**
 * A number on the garden board: a bubble with the numeral inside, or, for the unknown, an open
 * clam with a "?" pearl. Big white-stroked ink numerals, legible on any background.
 */
export function NumberBubble({ x, y, value }: { x: number; y: number; value: number | "?"; pictorial?: boolean }) {
  const text = (
    <text x={x} y={y + 10} textAnchor="middle" style={{ fontSize: readable(30) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={5} paintOrder="stroke">
      {value}
    </text>
  );
  if (value === "?") {
    return (
      <g data-number="?">
        <path d={`M ${x - 30} ${y + 4} Q ${x} ${y + 34} ${x + 30} ${y + 4} Z`} fill={PALETTE.purple} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M ${x - 30} ${y + 2} Q ${x} ${y - 36} ${x + 30} ${y + 2} Z`} fill={PALETTE.lavender} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <circle cx={x} cy={y + 2} r={15} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
        {text}
      </g>
    );
  }
  return (
    <g data-number={value}>
      <circle cx={x} cy={y} r={24} fill="#EAFBFF" fillOpacity={0.9} stroke={PALETTE.teal} strokeWidth={3} />
      <ellipse cx={x - 9} cy={y - 10} rx={6} ry={3.5} fill="#FFFFFF" opacity={0.9} transform={`rotate(-30 ${x - 9} ${y - 10})`} />
      {text}
    </g>
  );
}

/** The sandy floor the garden's pieces rest on, with a ripple in the sand (decor). */
export function GardenFloor({ width, y }: { width: number; y: number }) {
  return (
    <g data-board="garden">
      <rect x={-10} y={y} width={width + 20} height={18} rx={9} fill={PALETTE.peach} stroke={INK} strokeWidth={2} />
      <path d={`M 24 ${y + 10} q 12 -4 24 0 t 24 0 M ${width - 96} ${y + 10} q 12 -4 24 0 t 24 0`} stroke={PALETTE.bark} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.45} />
    </g>
  );
}
