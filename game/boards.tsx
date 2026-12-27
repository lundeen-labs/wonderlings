/**
 * The board pieces each region's manipulative is built on, drawn in the jungle style (ink outline,
 * palette fills): Beaker's woven banana basket, Atlas's wooden nut crate, Rhythm's bamboo raft on
 * the pond, the floating log the lily pads ride on, and the parts of Seesaw River's log seesaw
 * (the log beam, the boulder it pivots on, the woven pans, and Pixel the Chameleon lying along the
 * log). All drawn in scene coordinates, decorative (the Stage's SVG layer is aria-hidden).
 */

import { PALETTE } from "./palette";
import { LittleMonkey } from "./littleMonkey";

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

/** Beaker's woven basket: a wicker frame with a rope rim, holding the ten-frame's cells. */
export function BasketFrame({ x, y, w, h }: Box) {
  const strands = Math.floor(w / 14);
  return (
    <g data-board="basket">
      <rect x={x} y={y + 4} width={w} height={h} rx={22} fill={INK} opacity={0.18} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill={WICKER} stroke={INK} strokeWidth={4} />
      {/* the weave: upright canes with a woven band every other row */}
      <g stroke={WICKER_DARK} strokeWidth={2.2} opacity={0.55}>
        {Array.from({ length: strands }, (_, i) => (
          <line key={i} x1={x + 10 + i * 14} y1={y + 6} x2={x + 10 + i * 14} y2={y + h - 6} />
        ))}
      </g>
      <g stroke={PALETTE.peach} strokeWidth={5} opacity={0.6} strokeDasharray="10 4">
        {Array.from({ length: Math.floor(h / 18) }, (_, i) => (
          <line key={i} x1={x + 8} y1={y + 12 + i * 18} x2={x + w - 8} y2={y + 12 + i * 18} />
        ))}
      </g>
      {/* the rope rim and top specular highlight */}
      <rect x={x + 6} y={y + 6} width={w - 12} height={4} rx={2} fill="#FFF8E6" opacity={0.5} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={19} fill="none" stroke={PALETTE.bark} strokeWidth={4} strokeDasharray="6 3" />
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
      <path d={`M ${x + 12} ${y + 6} h ${w - 24}`} stroke="#FFF0D4" strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />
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

/** Rhythm's raft on Lily Pond: bamboo poles lashed together, floating on a ring of water. */
export function RaftFrame({ x, y, w, h }: Box) {
  const poles = 5;
  const pole = (h - 8) / poles;
  return (
    <g data-board="raft">
      <ellipse cx={x + w / 2} cy={y + h / 2 + 6} rx={w / 2 + 10} ry={h / 2 + 14} fill={PALETTE.aqua} opacity={0.28} />
      <ellipse cx={x + w / 2} cy={y + h / 2 + 6} rx={w / 2 + 6} ry={h / 2 + 10} fill={PALETTE.sky} opacity={0.55} />
      <path
        d={`M ${x - 4} ${y + h + 10} q 20 -7 40 0 t 40 0 M ${x + w - 84} ${y + h + 12} q 20 -7 40 0 t 40 0`}
        stroke="#FFFFFF"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      {Array.from({ length: poles }, (_, i) => (
        <rect
          key={i}
          x={x}
          y={y + 4 + i * pole}
          width={w}
          height={pole - 1}
          rx={pole / 2}
          fill={i % 2 === 0 ? PALETTE.mint : "#BDEBD8"}
          stroke={INK}
          strokeWidth={2.4}
        />
      ))}
      {/* twine lashings */}
      <g stroke={PALETTE.bark} strokeWidth={4} strokeLinecap="round">
        {[x + 18, x + w / 2, x + w - 18].map((lx) => (
          <line key={lx} x1={lx} y1={y + 1} x2={lx} y2={y + h - 1} />
        ))}
      </g>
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

/** Barrel of Monkeys: the branch the two monkey chains hang from, with a leafy end. */
export function MonkeyBranch({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  return (
    <g data-board="chain">
      <path d={`M ${x0 - 16} ${y + 4} Q ${(x0 + x1) / 2} ${y - 8} ${x1 + 16} ${y}`} stroke={INK} strokeWidth={17} fill="none" strokeLinecap="round" />
      <path d={`M ${x0 - 16} ${y + 4} Q ${(x0 + x1) / 2} ${y - 8} ${x1 + 16} ${y}`} stroke={PALETTE.bark} strokeWidth={12} fill="none" strokeLinecap="round" />
      <path d={`M ${x1 + 10} ${y - 2} c 18 -20 40 -18 52 -6 c -16 6 -34 12 -52 6 z`} fill="#5FAE3E" stroke={INK} strokeWidth={2.5} />
      <path d={`M ${x0 - 8} ${y} c -16 -16 -36 -14 -46 -4 c 14 6 30 10 46 4 z`} fill="#6FBF4A" stroke={INK} strokeWidth={2.5} />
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

/** The river and its bank under the seesaw. */
export function RiverBed({ width, floorY }: { width: number; floorY: number }) {
  return (
    <g data-board="river">
      <rect x={0} y={floorY - 4} width={width} height={22} rx={11} fill={PALETTE.aqua} opacity={0.75} />
      <path d={`M 14 ${floorY + 6} q 16 -5 32 0 t 32 0 M ${width - 90} ${floorY + 8} q 16 -5 32 0 t 32 0`} stroke="#FFFFFF" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** The boulder the log seesaw pivots on: a lumpy river rock, narrow at the top where the log rests. */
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

/** A woven pan hanging from the log on two ropes. */
export function WovenPan({ x, top, panY, halfWidth, height }: { x: number; top: number; panY: number; halfWidth: number; height: number }) {
  return (
    <g>
      <path d={`M ${x} ${top} L ${x - halfWidth + 6} ${panY} M ${x} ${top} L ${x + halfWidth - 6} ${panY}`} stroke={PALETTE.bark} strokeWidth={2.4} />
      <path
        d={`M ${x - halfWidth} ${panY} L ${x + halfWidth} ${panY} L ${x + halfWidth - 8} ${panY + height} L ${x - halfWidth + 8} ${panY + height} Z`}
        fill={WICKER}
        stroke={INK}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <line x1={x - halfWidth + 4} y1={panY + height / 2} x2={x + halfWidth - 4} y2={panY + height / 2} stroke={WICKER_DARK} strokeWidth={2} strokeDasharray="5 3" />
    </g>
  );
}

/**
 * Pixel the Chameleon, perched on the middle of the seesaw log: head toward the left end, curled
 * tail toward the right. His front half wears the left side's colour and his back half the right
 * side's, and when both sides weigh the same he turns one colour from nose to tail (turquoise), the
 * spec's colour-changing problem solver. The words under the board ("balanced", "needs more", "too
 * many") and their icons say the same thing, so the colour is never the only cue.
 */
export function PixelOnLog({ cx, cy, balanced, uid }: { cx: number; cy: number; balanced: boolean; uid: string }) {
  const front = balanced ? PALETTE.turquoise : PALETTE.orange;
  const back = balanced ? PALETTE.turquoise : PALETTE.purple;
  const grad = `pixel-skin-${uid}`;
  // Drawn on a 120 by 60 board standing on the log at (cx, cy).
  const x = cx - 60;
  const y = cy - 52;
  return (
    <g data-testid="pixel-on-log" data-balanced={balanced ? "true" : "false"} transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.42" stopColor={front} />
          <stop offset="0.58" stopColor={back} />
        </linearGradient>
      </defs>
      {/* the curled tail */}
      <path d="M 88 40 C 108 40, 116 26, 108 16 C 100 8, 88 14, 92 22 C 95 28, 102 24, 100 20" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M 88 40 C 108 40, 116 26, 108 16 C 100 8, 88 14, 92 22 C 95 28, 102 24, 100 20" fill="none" stroke={back} strokeWidth={5.5} strokeLinecap="round" />
      {/* legs gripping the log */}
      <g stroke={INK} strokeWidth={7} strokeLinecap="round">
        <path d="M 40 42 L 36 52" />
        <path d="M 74 42 L 78 52" />
      </g>
      <g stroke={front} strokeWidth={3.5} strokeLinecap="round">
        <path d="M 40 42 L 36 52" />
      </g>
      <g stroke={back} strokeWidth={3.5} strokeLinecap="round">
        <path d="M 74 42 L 78 52" />
      </g>
      {/* the body with its crest */}
      <path d="M 22 36 C 26 14, 76 8, 92 30 C 96 40, 88 46, 70 46 L 34 46 C 24 46, 20 42, 22 36 Z" fill={`url(#${grad})`} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M 36 18 q 5 -7 10 0 q 5 -7 10 0 q 5 -7 10 0 q 5 -7 10 0" fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" opacity={0.55} />
      <path d="M 40 32 q 8 4 16 0 M 60 30 q 8 4 16 0" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />
      {/* the head, with Pixel's big swivel eye and a smile */}
      <path d="M 26 40 C 10 42, 2 34, 4 26 C 6 16, 18 12, 30 18 C 34 24, 34 34, 26 40 Z" fill={front} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={18} cy={24} r={8} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
      <circle cx={16} cy={24} r={3.6} fill={INK} />
      <circle cx={14.8} cy={22.6} r={1.2} fill="#FFFFFF" />
      <path d="M 6 32 q 7 5 14 2" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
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
