/**
 * Hammock Hollow's number bond, drawn in the jungle style (ink outlines, palette fills): Zen's striped
 * hammock slung between two trees is the WHOLE; two woven leaf nests hang from it on vines, the PARTS. The
 * vines are the bond's lines. Each circle carries a wooden tag with its numeral (big ink, white halo); the
 * missing one's tag is dashed and shows "?" until the child puts pieces in, then how many are there.
 *
 * The pictorial tier is the same bond as a plain drawing: three ink circles joined by lines, dots for the
 * known parts, the same numerals (CPA: plain marks, no jungle things).
 *
 * All drawn in scene coordinates under the Stage's pieces; decorative (the Stage's SVG layer is aria-hidden).
 */

import { BOND_PIECE_R, BOND_SPOTS, type BondSpot, restingSpots } from "../scenes/numberBondScene";
import { markSize } from "../scenes/tier";
import { PieceArt } from "./art";
import { SpriteOr } from "./areaSprites";
import { PALETTE } from "./palette";

const INK = PALETTE.ink;
const WICKER = "#EBC07F";
const WICKER_DARK = "#C68B4C";

/** Where each circle's numeral tag hangs: over the hammock's ropes, and on each nest's vine. */
const TAG_AT: Record<BondSpot, { x: number; y: number }> = {
  whole: { x: 220, y: 28 },
  left: { x: 104, y: 170 },
  right: { x: 336, y: 170 },
};
const TAG_R = 22;

/** One circle of the bond as the board shows it: its numeral (null = the missing one) and how many pieces it holds. */
export interface BondCircle {
  spot: BondSpot;
  /** The known number, or null for the missing circle. */
  value: number | null;
  /** Pieces to draw resting in it (a known circle's own; the missing one's are the Stage's real pieces). */
  drawn: number;
}

/** A numeral tag: a wooden disc (concrete) or a white circle (pictorial), the numeral big with a white halo. */
function Tag({ spot, text, missing }: { spot: BondSpot; text: string; missing: boolean; pictorial: boolean }) {
  const { x, y } = TAG_AT[spot];
  return (
    <g data-testid={`bond-tag-${spot}`} data-missing={missing ? "true" : undefined}>
      <SpriteOr id="bond-tag" x={x - TAG_R} y={y - TAG_R} w={TAG_R * 2} h={TAG_R * 2}>
        <circle cx={x} cy={y + 3} r={TAG_R} fill={INK} opacity={0.2} />
        <circle
          cx={x}
          cy={y}
          r={TAG_R}
          fill={missing ? "#FFFFFF" : "#FFF4D6"}
          stroke={INK}
          strokeWidth={3}
          strokeDasharray={missing ? "7 5" : undefined}
        />
        {!missing && <circle cx={x} cy={y} r={TAG_R - 5} fill="none" stroke={WICKER_DARK} strokeWidth={2} opacity={0.6} />}
      </SpriteOr>
      <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={30} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={5} paintOrder="stroke">
        {text}
      </text>
    </g>
  );
}

/** The two trunks with leaf tufts, and the ropes the hammock hangs from. */
function Trees() {
  return (
    <SpriteOr id="hammock-trees" x={0} y={0} w={440} h={300}>
      <g data-board="hammock-trees" strokeLinejoin="round" strokeLinecap="round">
        {[6, 406].map((x) => (
          <g key={x}>
            <rect x={x} y={-10} width={28} height={312} rx={10} fill={PALETTE.bark} stroke={INK} strokeWidth={3} />
            <path d={`M ${x + 8} 40 q 4 30 0 60 M ${x + 18} 150 q -4 30 0 60`} stroke="#5A3A20" strokeWidth={2.5} fill="none" opacity={0.7} />
          </g>
        ))}
        <path d="M -6 18 q 24 -26 54 -6 q -10 22 -54 6 Z M 392 12 q 30 -24 56 4 q -26 16 -56 -4 Z" fill={PALETTE.canopy} stroke={INK} strokeWidth={2.5} />
        {/* the ropes, knotted round each trunk */}
        <path d="M 34 44 L 74 60 M 406 44 L 366 60" stroke={WICKER_DARK} strokeWidth={4} />
        <path d="M 30 40 a 6 6 0 1 0 8 8 M 410 40 a 6 6 0 1 1 -8 8" stroke={INK} strokeWidth={2} fill="none" />
      </g>
    </SpriteOr>
  );
}

/** Zen's striped hammock: a sling between the ropes, low in the middle where the coconuts rest. */
function Hammock({ missing }: { missing: boolean }) {
  return (
    <SpriteOr id="hammock" x={70} y={56} w={300} h={110}>
      <g data-board="hammock" strokeLinejoin="round">
        <path d="M 70 58 C 74 196, 366 196, 370 58 C 300 104, 140 104, 70 58 Z" fill={missing ? "#FFE9A8" : PALETTE.golden} stroke={INK} strokeWidth={4} />
        <g fill="none" strokeLinecap="round" opacity={missing ? 0.5 : 0.85}>
          <path d="M 82 80 C 120 150, 320 150, 358 80" stroke={PALETTE.coral} strokeWidth={7} />
          <path d="M 96 108 C 140 166, 300 166, 344 108" stroke={PALETTE.turquoise} strokeWidth={7} />
        </g>
        <path d="M 70 58 C 140 104, 300 104, 370 58" fill="none" stroke={INK} strokeWidth={4} />
      </g>
    </SpriteOr>
  );
}

/** A nest of woven twigs with a rim of leaves, hanging on its vine under the hammock. */
function Nest({ spot, missing }: { spot: "left" | "right"; missing: boolean }) {
  const { x, y, w, h } = BOND_SPOTS[spot];
  const top = y + h / 2 - 50;
  const bottom = y + h / 2 + 8;
  const half = w / 2;
  return (
    <SpriteOr id="leaf-nest" x={x - half} y={top - 10} w={w} h={bottom - top + 10}>
      <g data-board="leaf-nest" strokeLinejoin="round" strokeLinecap="round">
        <path
          d={`M ${x - half} ${top} C ${x - half + 6} ${bottom + 16}, ${x + half - 6} ${bottom + 16}, ${x + half} ${top} Z`}
          fill={missing ? "#FBF1DD" : WICKER}
          stroke={INK}
          strokeWidth={4}
        />
        <g stroke={WICKER_DARK} strokeWidth={2.4} opacity={missing ? 0.45 : 0.8} fill="none">
          <path d={`M ${x - half + 14} ${top + 14} Q ${x} ${top + 30} ${x + half - 14} ${top + 14}`} />
          <path d={`M ${x - half + 30} ${top + 32} Q ${x} ${top + 48} ${x + half - 30} ${top + 32}`} />
        </g>
        {/* leaves along the rim */}
        {[-0.85, -0.45, 0.45, 0.85].map((f) => (
          <ellipse
            key={f}
            cx={x + f * half}
            cy={top - 2}
            rx={16}
            ry={7}
            fill={PALETTE.mint}
            stroke={PALETTE.canopy}
            strokeWidth={2.5}
            transform={`rotate(${f * 30} ${x + f * half} ${top - 2})`}
          />
        ))}
      </g>
    </SpriteOr>
  );
}

/** The vines joining the hammock (the whole) to its two nests (the parts): the bond's lines. */
function Vines() {
  return (
    <g data-board="bond-vines" fill="none" strokeLinecap="round">
      <path d="M 150 140 C 118 154, 100 176, 104 236" stroke={INK} strokeWidth={9} />
      <path d="M 290 140 C 322 154, 340 176, 336 236" stroke={INK} strokeWidth={9} />
      <path d="M 150 140 C 118 154, 100 176, 104 236" stroke={PALETTE.canopy} strokeWidth={5} />
      <path d="M 290 140 C 322 154, 340 176, 336 236" stroke={PALETTE.canopy} strokeWidth={5} />
      {[
        [128, 150, -30],
        [312, 150, 30],
        [94, 214, -70],
        [346, 214, 70],
      ].map(([cx, cy, rot]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={9} ry={4.5} fill={PALETTE.mint} stroke={PALETTE.canopy} strokeWidth={2} transform={`rotate(${rot} ${cx} ${cy})`} />
      ))}
    </g>
  );
}

/** A known circle's own pieces, resting where placed pieces would (coconuts, or dots when pictorial). */
function Resting({ circle }: { circle: BondCircle; pictorial: boolean }) {
  const r = markSize(BOND_PIECE_R, "concrete");
  return (
    <g data-testid={`bond-known-${circle.spot}`} data-count={circle.drawn}>
      {restingSpots(circle.drawn, circle.spot, r).map((p, i) => (
        <g key={i} transform={`translate(${p.x - r} ${p.y - r})`}>
          <PieceArt skin="coconut" w={r * 2} h={r * 2} />
        </g>
      ))}
    </g>
  );
}

/**
 * The bond under the Stage's pieces. Inputs: the three circles (one with `value: null`, the missing one),
 * how many pieces the child has put in the missing circle, and the tier.
 */
export function BondBoard({ circles, placed }: { circles: BondCircle[]; placed: number; pictorial: boolean }) {
  const missingOf = (spot: BondSpot) => circles.find((c) => c.spot === spot)?.value === null;
  const tags = circles.map((c) => (
    <Tag key={c.spot} spot={c.spot} text={c.value === null ? (placed === 0 ? "?" : String(placed)) : String(c.value)} missing={c.value === null} pictorial={false} />
  ));
  return (
    <g data-board="hammock-bond">
      <Trees />
      <Vines />
      <Hammock missing={missingOf("whole")} />
      <Nest spot="left" missing={missingOf("left")} />
      <Nest spot="right" missing={missingOf("right")} />
      {circles.map((c) => c.value !== null && <Resting key={c.spot} circle={c} pictorial={false} />)}
      {tags}
    </g>
  );
}
