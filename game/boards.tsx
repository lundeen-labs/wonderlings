/**
 * The board pieces each region's manipulative is built on, drawn in the jungle style (ink outline,
 * palette fills): Beaker's woven banana basket, Atlas's wooden nut crate, Rhythm's bamboo raft on
 * the pond, the floating log the lily pads ride on, and the parts of Seesaw River's log seesaw
 * (the log beam, the boulder it pivots on, the woven pans, and Pixel the Chameleon lying along the
 * log). All drawn in scene coordinates, decorative (the Stage's SVG layer is aria-hidden).
 */

import { PALETTE } from "./palette";
import { LittleMonkey } from "./art";

const INK = PALETTE.ink;
/** Wicker and wood tones between the palette's peach and bark. */
const WICKER = "#EBC07F";
const WICKER_DARK = "#C68B4C";
const WOOD = "#D7A169";
const WOOD_DARK = "#A8723F";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Beaker's open stage tray: translucent timber rim seated straight on Banana Grove's painted wooden platform. */
export function BasketFrame({ x, y, w, h }: Box) {
  return (
    <g data-board="basket">
      <rect x={x} y={y + 4} width={w} height={h} rx={22} fill={INK} opacity={0.14} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill={WICKER} fillOpacity={0.28} stroke="#5B3A1E" strokeWidth={4} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx={18} fill="none" stroke={PALETTE.bark} strokeOpacity={0.55} strokeWidth={2.5} strokeDasharray="8 4" />
    </g>
  );
}

/** Atlas's crate on Tower Cliffs: wooden planks with nailed corners. */
export function CrateFrame({ x, y, w, h }: Box) {
  const planks = Math.max(2, Math.round(h / 34));
  return (
    <g data-board="crate">
      <rect x={x} y={y + 4} width={w} height={h} rx={10} fill={INK} opacity={0.18} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={WOOD} stroke={INK} strokeWidth={4} />
      <g stroke={WOOD_DARK} strokeWidth={2.4}>
        {Array.from({ length: planks - 1 }, (_, i) => {
          const py = y + ((i + 1) * h) / planks;
          return <line key={i} x1={x + 4} y1={py} x2={x + w - 4} y2={py} />;
        })}
      </g>
      <g fill={INK}>
        {[
          [x + 9, y + 9],
          [x + w - 9, y + 9],
          [x + 9, y + h - 9],
          [x + w - 9, y + h - 9],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.6} />
        ))}
      </g>
    </g>
  );
}

/**
 * Lily Pond's ten-frame seated DIRECTLY on the giant painted lily pad (`pond_01.webp`):
 * no opaque floating blue oval or bamboo raft hiding the real lily pad underneath.
 */
export function RaftFrame({ x, y, w, h }: Box) {
  const midX = x + w / 2;
  const midY = y + h / 2;
  return (
    <g data-board="raft">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={28}
        fill="#E6FAF0"
        fillOpacity={0.18}
        stroke="#265D4B"
        strokeWidth={3.5}
      />
      <g stroke="#265D4B" strokeWidth={1.8} opacity={0.28} strokeLinecap="round">
        <line x1={x + 16} y1={midY} x2={x + w - 16} y2={midY} />
        <line x1={midX} y1={y + 12} x2={midX} y2={y + h - 12} />
      </g>
      <rect
        x={x + 5}
        y={y + 5}
        width={w - 10}
        height={h - 10}
        rx={23}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.65}
        strokeWidth={2}
        strokeDasharray="10 6"
      />
    </g>
  );
}

/** The floating log the lily pads ride on, over a band of pond water. */
export function PondLog({ x0, x1, y, width }: { x0: number; x1: number; y: number; width: number }) {
  const waterTop = y - 6;
  const waterBottom = y + 30;
  const waves = Math.ceil(width / 40);
  let surface = `M 0 ${waterTop}`;
  for (let i = 0; i < waves; i++) surface += ` q 10 -5 20 0 t 20 0`;
  return (
    <g data-board="pond">
      <path d={`${surface} L ${waves * 40} ${waterBottom} Q ${width / 2} ${waterBottom + 8} 0 ${waterBottom} Z`} fill={PALETTE.sky} opacity={0.6} />
      <path
        d={`M 14 ${waterBottom - 4} q 14 -5 28 0 t 28 0 M ${width - 90} ${waterBottom - 2} q 14 -5 28 0 t 28 0`}
        stroke="#FFFFFF"
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
      <rect x={x0} y={y + 4} width={x1 - x0} height={18} rx={9} fill={PALETTE.bark} stroke={INK} strokeWidth={3} />
      <path d={`M ${x0 + 14} ${y + 10} h ${x1 - x0 - 40}`} stroke="#9A6B44" strokeWidth={2.5} strokeLinecap="round" strokeDasharray="22 14" />
      {/* the cut ends, with growth rings */}
      {[x0, x1].map((ex) => (
        <g key={ex}>
          <ellipse cx={ex} cy={y + 13} rx={6} ry={9} fill={PALETTE.peach} stroke={INK} strokeWidth={2.5} />
          <ellipse cx={ex} cy={y + 13} rx={2.5} ry={4} fill="none" stroke={WOOD_DARK} strokeWidth={1.5} />
        </g>
      ))}
    </g>
  );
}

/** Banana Grove's vine, slung between two banana-tree trunks: Beaker swings along it knot to knot. */
export function VineRope({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  const sag = 7;
  return (
    <g data-board="vines">
      {[x0 - 10, x1 + 10].map((tx) => (
        <g key={tx}>
          <rect x={tx - 9} y={y - 70} width={18} height={110} rx={8} fill="#C9A15B" stroke={INK} strokeWidth={3} />
          <path d={`M ${tx} ${y - 66} c -30 -10 -44 6 -50 18 M ${tx} ${y - 66} c 30 -10 44 6 50 18`} stroke="#5FAE3E" strokeWidth={9} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d={`M ${x0 - 10} ${y - 2} Q ${(x0 + x1) / 2} ${y + sag * 2} ${x1 + 10} ${y - 2}`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={`M ${x0 - 10} ${y - 2} Q ${(x0 + x1) / 2} ${y + sag * 2} ${x1 + 10} ${y - 2}`} fill="none" stroke="#4E9A35" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/** How many little monkeys fit on the bed (the line never goes past 10 in Banana Grove). */
const BED_MAX = 10;

/**
 * Five Little Monkeys Jumping on the Bed: the bed above the number line holds as many monkeys as the
 * marker's number, and the ones that fell off sit on the floor beside it, so hopping back is seen as
 * taking away. `still` holds the bouncing (reduced motion, calm mode).
 */
export function MonkeyBed({ cx, y, onBed, fell, still }: { cx: number; y: number; onBed: number; fell: number; still: boolean }) {
  const pitch = 30;
  const w = Math.max(5, Math.min(BED_MAX, onBed + fell)) * pitch + 40;
  const left = cx - w / 2;
  const top = y - 26;
  return (
    <g data-board="bed" data-on-bed={onBed} data-fell={fell}>
      {/* headboard, mattress, quilt and legs */}
      <rect x={left - 8} y={top - 40} width={18} height={76} rx={8} fill="#B07AD9" stroke={INK} strokeWidth={3} />
      <rect x={left} y={top} width={w} height={26} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <rect x={left + 24} y={top + 4} width={w - 30} height={18} rx={7} fill={PALETTE.sky} stroke={INK} strokeWidth={2} />
      <rect x={left + 4} y={top + 4} width={18} height={14} rx={6} fill={PALETTE.peach} stroke={INK} strokeWidth={2} />
      {[left + 10, left + w - 14].map((lx) => (
        <rect key={lx} x={lx} y={top + 24} width={8} height={14} rx={3} fill="#8C5BB8" stroke={INK} strokeWidth={2} />
      ))}
      {Array.from({ length: Math.min(BED_MAX, onBed) }, (_, i) => (
        <g key={`on-${i}`} transform={`translate(${left + 30 + i * pitch} ${top - 34})`}>
          <g className={still ? undefined : "bed-bounce"} style={{ animationDelay: `${(i % 3) * 120}ms` }}>
            <svg width={30} height={30} viewBox="0 0 100 100" overflow="visible" aria-hidden="true">
              <LittleMonkey />
            </svg>
          </g>
        </g>
      ))}
      {Array.from({ length: Math.min(BED_MAX, fell) }, (_, i) => (
        <g key={`fell-${i}`} transform={`translate(${left + w + 14 + (i % 3) * 24} ${top + 8 - Math.floor(i / 3) * 22})`} opacity={0.9}>
          <svg width={24} height={24} viewBox="0 0 100 100" overflow="visible" aria-hidden="true">
            <LittleMonkey />
          </svg>
        </g>
      ))}
    </g>
  );
}

/** The boulder the alpine/baobab/clam seesaw pivots on. */
export function Boulder({ cx, top, bottom, halfWidth }: { cx: number; top: number; bottom: number; halfWidth: number }) {
  const w = halfWidth;
  const h = bottom - top;
  return (
    <g>
      <path
        d={`M ${cx - w * 1.15} ${bottom} C ${cx - w * 1.2} ${bottom - h * 0.45}, ${cx - w * 0.7} ${top + h * 0.2}, ${cx - 8} ${top + 2} Q ${cx} ${top - 2} ${cx + 8} ${top + 2} C ${cx + w * 0.8} ${top + h * 0.25}, ${cx + w * 1.25} ${bottom - h * 0.4}, ${cx + w * 1.15} ${bottom} Z`}
        fill="#B7C0CB"
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d={`M ${cx - w * 0.7} ${bottom - 10} Q ${cx} ${bottom - 2} ${cx + w * 0.75} ${bottom - 12}`} stroke="#8F9AA8" strokeWidth={5} fill="none" strokeLinecap="round" />
      <ellipse cx={cx - w * 0.38} cy={top + h * 0.38} rx={7} ry={4} fill="#FFFFFF" opacity={0.55} transform={`rotate(-30 ${cx - w * 0.38} ${top + h * 0.38})`} />
      <g fill="#8F9AA8">
        <circle cx={cx + w * 0.4} cy={top + h * 0.5} r={2.6} />
        <circle cx={cx + w * 0.2} cy={top + h * 0.7} r={2} />
      </g>
    </g>
  );
}

/** The seesaw's log beam (drawn level; the caller rotates it with the lever). */
export function LogBeam({ cx, cy, half, thick }: { cx: number; cy: number; half: number; thick: number }) {
  const h = thick + 6;
  return (
    <g>
      <rect x={cx - half - 12} y={cy - h / 2} width={(half + 12) * 2} height={h} rx={h / 2} fill={PALETTE.bark} stroke={INK} strokeWidth={3} />
      <path d={`M ${cx - half} ${cy - 1} h ${half * 2 - 20}`} stroke="#9A6B44" strokeWidth={2} strokeDasharray="26 12" strokeLinecap="round" />
      {[cx - half - 12, cx + half + 12].map((ex) => (
        <ellipse key={ex} cx={ex} cy={cy} rx={4} ry={h / 2} fill={PALETTE.peach} stroke={INK} strokeWidth={2} />
      ))}
    </g>
  );
}

/** Shell Beach and Kelp Forest's sandbar: a strip of sand over shallow sea, holding the tide pools. */
export function Sandbar({ x0, x1, y, width, kelp = false }: { x0: number; x1: number; y: number; width: number; kelp?: boolean }) {
  const waterTop = y - 4;
  const waterBottom = y + 32;
  return (
    <g data-board="tide">
      <rect x={0} y={waterTop} width={width} height={waterBottom - waterTop} rx={16} fill={PALETTE.aqua} opacity={0.55} />
      <path d={`M 14 ${waterBottom - 6} q 14 -5 28 0 t 28 0 M ${width - 90} ${waterBottom - 4} q 14 -5 28 0 t 28 0`} stroke="#FFFFFF" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {kelp ? (
        // Kelp Forest: one long kelp stalk, with a leaf between every pair of bubbles
        <g>
          <rect x={x0 - 18} y={y + 2} width={x1 - x0 + 36} height={12} rx={6} fill={PALETTE.canopy} stroke={INK} strokeWidth={3} />
          {Array.from({ length: Math.max(1, Math.floor((x1 - x0) / 44)) }, (_, i) => {
            const lx = x0 + 22 + i * 44; // halfway between two stops
            return <path key={i} d={`M ${lx} ${y + 8} q 6 14 -2 26 q -8 -12 2 -26 Z`} fill={PALETTE.mint} stroke={PALETTE.canopy} strokeWidth={2} />;
          })}
        </g>
      ) : (
        <rect x={x0 - 18} y={y - 2} width={x1 - x0 + 36} height={20} rx={10} fill={PALETTE.peach} stroke={INK} strokeWidth={3} />
      )}
      <g fill={WICKER_DARK} opacity={0.5}>
        {Array.from({ length: Math.max(1, Math.floor((x1 - x0) / 46)) }, (_, i) => (
          <circle key={i} cx={x0 + 10 + i * 46} cy={y + 12} r={1.8} />
        ))}
      </g>
    </g>
  );
}

/** The sea floor under Shell Beach's clam seesaw: pale sand with a ripple and a sprig of sea grass. */
export function SeaFloor({ width, floorY }: { width: number; floorY: number }) {
  return (
    <g data-board="clam">
      <rect x={0} y={floorY - 4} width={width} height={22} rx={11} fill={PALETTE.peach} stroke={INK} strokeWidth={2} />
      <path d={`M 18 ${floorY + 6} q 16 -5 32 0 t 32 0 M ${width - 96} ${floorY + 8} q 16 -5 32 0 t 32 0`} stroke={WICKER_DARK} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.6} />
      <path d={`M 40 ${floorY - 2} q -6 -22 4 -40 M 48 ${floorY - 2} q 8 -18 0 -32`} stroke={PALETTE.canopy} strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Shell Beach's seesaw pan: an open scallop shell hung from the driftwood, holding the shells. */
export function ClamPan({ x, top, panY, halfWidth, height }: { x: number; top: number; panY: number; halfWidth: number; height: number }) {
  const ribs = 5;
  return (
    <g data-pan="clam">
      <path d={`M ${x} ${top} L ${x - halfWidth + 6} ${panY} M ${x} ${top} L ${x + halfWidth - 6} ${panY}`} stroke={PALETTE.teal} strokeWidth={2.4} />
      <path
        d={`M ${x - halfWidth} ${panY} Q ${x} ${panY - 6} ${x + halfWidth} ${panY} Q ${x + halfWidth - 6} ${panY + height + 6} ${x} ${panY + height + 4} Q ${x - halfWidth + 6} ${panY + height + 6} ${x - halfWidth} ${panY} Z`}
        fill={PALETTE.coral}
        stroke={INK}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <g stroke={INK} strokeWidth={1.6} opacity={0.35} strokeLinecap="round">
        {Array.from({ length: ribs }, (_, i) => {
          const rx = x - halfWidth + ((i + 1) * 2 * halfWidth) / (ribs + 1); // where the rib meets the rim
          return <line key={i} x1={x} y1={panY + height + 2} x2={rx} y2={panY + 2} />;
        })}
      </g>
    </g>
  );
}
