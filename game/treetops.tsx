/**
 * Toucan Treetops' art: Palette's pattern pieces, the nests and baskets they go in, the chicks that
 * want feeding, the branch the board hangs from, and the fruit-tile counter the child counts with.
 * Jungle style: flat Okabe-Ito colour inside a thick ink outline, drawn in a 100-unit box.
 *
 * Colour is never alone: every piece has its own SHAPE (a long curved feather, a round cluster of
 * three berries, a five-petal flower, a pointed leaf with a vein, a plump mango with a stem), and on
 * the pictorial tier each becomes a plain mark of its own shape (triangle, circle, star, diamond,
 * square), white inside an ink line. A basket is labelled with a picture AND a word.
 *
 * Sprites: when the Blender pipeline's cel-shaded WebP for a piece ships, `treetopSpriteUrl` returns
 * its URL and the picture is drawn instead of the SVG (the SVG stays the fallback, and is what the
 * pictorial and abstract tiers always draw).
 */

import { type ReactNode, useState } from "react";
import type { TreetopPiece } from "../core/types";
import { PIECE_WORDS } from "../core/treetops";
import type { SnapTarget } from "../interaction/scene";
import { PALETTE } from "./palette";
import { treetopSpriteUrl } from "./treetopsSprites";
import type { TreetopSkin } from "./treetopsStory";

const INK = PALETTE.ink;
/** Outline width in the 100-unit drawings. */
const OUT = 5;

/** Okabe-Ito colours, one per piece (the colour-blind-safe set the World map uses too). */
export const PIECE_COLOUR: Record<TreetopPiece, string> = {
  feather: "#D55E00", // vermillion
  berry: "#0072B2", // blue
  flower: "#F0E442", // yellow
  leaf: "#009E73", // bluish green
  mango: "#E69F00", // orange
};

/** Board text stays at least 16 px on screen however small the board is drawn (as `art.tsx` does). */
function readable(scenePx: number): string {
  return `max(${scenePx}px, calc(16px / var(--board-scale, 1)))`;
}

/** A story piece, drawn in a 100 x 100 box. */
export function PieceShape({ piece }: { piece: TreetopPiece }) {
  const fill = PIECE_COLOUR[piece];
  switch (piece) {
    case "feather":
      // a long curved quill with its shaft and three barb notches
      return (
        <g data-piece="feather">
          <path d="M22 86 C 26 54 44 22 80 10 C 84 40 64 72 30 84 Z" fill={fill} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M16 94 L 30 80 C 44 62 60 40 78 14" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M52 34 l 14 -2 M44 48 l 15 0 M38 62 l 14 2" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    case "berry":
      // three round berries in a cluster on a little stem
      return (
        <g data-piece="berry">
          <path d="M50 8 L 50 24 M50 16 q 12 -10 22 -4" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <circle cx={34} cy={44} r={20} fill={fill} stroke={INK} strokeWidth={OUT} />
          <circle cx={66} cy={44} r={20} fill={fill} stroke={INK} strokeWidth={OUT} />
          <circle cx={50} cy={72} r={20} fill={fill} stroke={INK} strokeWidth={OUT} />
          <circle cx={28} cy={38} r={5} fill="#FFFFFF" opacity={0.8} />
          <circle cx={60} cy={38} r={5} fill="#FFFFFF" opacity={0.8} />
          <circle cx={44} cy={66} r={5} fill="#FFFFFF" opacity={0.8} />
        </g>
      );
    case "flower": {
      // five round petals around an orange middle
      const petals = Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={50 + Math.cos(a) * 26} cy={50 + Math.sin(a) * 26} r={19} fill={fill} stroke={INK} strokeWidth={OUT} />;
      });
      return (
        <g data-piece="flower">
          {petals}
          <circle cx={50} cy={50} r={14} fill="#E69F00" stroke={INK} strokeWidth={OUT} />
        </g>
      );
    }
    case "leaf":
      // a pointed leaf, tip up and to the right, with its vein
      return (
        <g data-piece="leaf">
          <path d="M14 88 C 10 50 40 14 88 12 C 90 58 58 88 14 88 Z" fill={fill} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M14 88 L 78 22 M40 62 l -6 -16 M56 46 l -4 -16 M48 56 l 16 2" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      );
    case "mango":
      // a plump oval mango with a stem and one small leaf
      return (
        <g data-piece="mango">
          <ellipse cx={50} cy={58} rx={34} ry={30} transform="rotate(-18 50 58)" fill={fill} stroke={INK} strokeWidth={OUT} />
          <path d="M50 28 L 54 14" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M54 18 C 64 6 80 8 84 14 C 76 24 62 24 54 18 Z" fill="#009E73" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <ellipse cx={36} cy={50} rx={8} ry={5} transform="rotate(-30 36 50)" fill="#FFFFFF" opacity={0.6} />
        </g>
      );
  }
}

/** A piece's plain mark (the pictorial tier): white, in ink, each piece its own shape. */
export function PieceMark({ piece }: { piece: TreetopPiece }) {
  const style = { fill: "#FFFFFF", stroke: INK, strokeWidth: 6, strokeLinejoin: "round" as const };
  switch (piece) {
    case "feather":
      return <path data-mark="triangle" d="M50 10 L 90 86 L 10 86 Z" {...style} />;
    case "berry":
      return <circle data-mark="circle" cx={50} cy={50} r={38} {...style} />;
    case "flower":
      return <path data-mark="star" d="M50 8 L 61 37 L 92 38 L 68 58 L 76 89 L 50 71 L 24 89 L 32 58 L 8 38 L 39 37 Z" {...style} />;
    case "leaf":
      return <path data-mark="diamond" d="M50 6 L 92 50 L 50 94 L 8 50 Z" {...style} />;
    case "mango":
      return <rect data-mark="square" x={14} y={14} width={72} height={72} rx={4} {...style} />;
  }
}

/** The piece of a treetops skin, or null for the letter tile. */
function pieceOf(skin: TreetopSkin): TreetopPiece | null {
  return skin === "ttletter" ? null : (skin.slice(skin.indexOf("-") + 1) as TreetopPiece);
}

/**
 * A treetops piece at its size, as `PieceArt` draws every piece: the story piece (its sprite when
 * one ships, else the SVG), its plain mark, or the plain letter tile (the abstract tier; the letter
 * is the piece's caption, drawn over it by `PieceArt`).
 */
export function TreetopPieceArt({ skin, w, h }: { skin: TreetopSkin; w: number; h: number }) {
  const piece = pieceOf(skin);
  const sprite = piece !== null && skin.startsWith("tt-") ? treetopSpriteUrl(`treetops/${piece}`) : undefined;
  const [broken, setBroken] = useState(false);
  if (sprite !== undefined && !broken) {
    return <img src={sprite} alt="" aria-hidden="true" width={w} height={h} draggable={false} onError={() => setBroken(true)} style={{ display: "block", objectFit: "contain" }} />;
  }
  return (
    <svg width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" style={{ overflow: "visible", display: "block" }}>
      {piece === null ? (
        <rect x={8} y={8} width={84} height={84} rx={22} fill="#FFFFFF" stroke={INK} strokeWidth={6} />
      ) : (
        <PieceShape piece={piece} />
      )}
    </svg>
  );
}

/** The warm glow and dashed ring round a spot a piece is about to drop into (a pattern, not colour alone). */
function Glow({ x, y, w, h, rx }: { x: number; y: number; w: number; h: number; rx: number }) {
  return (
    <g data-hot-ring="">
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={rx + 5} fill={PALETTE.lemon} opacity={0.7} />
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="6 4" />
    </g>
  );
}

/** A small woven nest on Palette's branch: one pattern piece sits in it. */
function Nest({ x, y, w }: { x: number; y: number; w: number; pictorial: boolean }) {
  const r = w / 2;
  return (
    <g data-nest="">
      <ellipse cx={x} cy={y + r * 0.45} rx={r} ry={r * 0.5} fill={PALETTE.bark} stroke={INK} strokeWidth={2.5} />
      <ellipse cx={x} cy={y + r * 0.3} rx={r * 0.74} ry={r * 0.28} fill="#4A3020" />
      {/* twigs woven round the rim */}
      <path d={`M ${x - r * 0.9} ${y + r * 0.5} q ${r * 0.45} ${r * 0.3} ${r * 0.9} 0 q ${r * 0.45} ${r * 0.3} ${r * 0.9} 0`} fill="none" stroke="#C99A5B" strokeWidth={2.5} strokeLinecap="round" />
      <path d={`M ${x - r * 0.7} ${y + r * 0.72} q ${r * 0.35} ${r * 0.22} ${r * 0.7} 0 q ${r * 0.35} ${r * 0.22} ${r * 0.7} 0`} fill="none" stroke="#C99A5B" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

/** A toucan chick in its nest, beak open: one item feeds it. */
function Chick({ x, y, w, fed }: { x: number; y: number; w: number; fed: boolean; pictorial: boolean }) {
  const r = w / 2;
  const hy = y - r * 0.5; // the chick's head peeks out above the nest
  return (
    <g data-chick={fed ? "fed" : "hungry"}>
      {/* a fluffy dark head with the toucan's yellow throat and a big bright eye */}
      <circle cx={x} cy={hy} r={r * 0.52} fill="#26304A" stroke={INK} strokeWidth={2.5} />
      <path d={`M ${x - r * 0.42} ${hy + r * 0.05} q ${r * 0.2} ${r * 0.48} ${r * 0.62} ${r * 0.38} q ${-r * 0.1} ${-r * 0.32} ${-r * 0.62} ${-r * 0.38} z`} fill="#F0E442" stroke={INK} strokeWidth={1.5} />
      <circle cx={x - r * 0.12} cy={hy - r * 0.16} r={r * 0.16} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />
      <circle cx={x - r * 0.09} cy={hy - r * 0.15} r={r * 0.08} fill={INK} />
      <circle cx={x - r * 0.06} cy={hy - r * 0.19} r={r * 0.03} fill="#FFFFFF" />
      {/* the big toucan beak: open and waiting while hungry, shut with a smile once fed */}
      {fed ? (
        <path d={`M ${x + r * 0.28} ${hy - r * 0.2} q ${r * 0.62} ${-r * 0.02} ${r * 0.8} ${r * 0.24} q ${-r * 0.36} ${r * 0.22} ${-r * 0.8} ${r * 0.1} z`} fill="#E69F00" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      ) : (
        <g>
          <path d={`M ${x + r * 0.28} ${hy - r * 0.26} q ${r * 0.5} ${-r * 0.26} ${r * 0.84} ${-r * 0.14} l ${-r * 0.84} ${r * 0.3} z`} fill="#E69F00" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M ${x + r * 0.28} ${hy + r * 0.04} l ${r * 0.74} ${r * 0.16} q ${-r * 0.4} ${r * 0.2} ${-r * 0.74} ${r * 0.04} z`} fill="#E69F00" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M ${x + r * 0.3} ${hy - r * 0.1} l ${r * 0.5} ${r * 0.05}`} stroke="#CC79A7" strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      <Nest x={x} y={y} w={w} pictorial={false} />
    </g>
  );
}

/** The kind a basket or nest takes, from its id (`bin-<i>-<kind>`). */
export function binKind(snap: SnapTarget): TreetopPiece | undefined {
  const m = /^bin-\d+-(\w+)$/.exec(snap.id);
  return m ? (m[1] as TreetopPiece) : undefined;
}

/** A hanging canopy basket, labelled over its rim with its picture and its word. */
function Basket({ snap, box }: { snap: SnapTarget; box: { w: number; h: number }; pictorial: boolean }) {
  const { x, y } = snap.pos;
  const left = x - box.w / 2;
  const top = y - box.h / 2;
  const kind = binKind(snap);
  const word = kind === undefined ? "" : PIECE_WORDS[kind].many;
  const label = (
    <g data-basket-label={kind}>
      <rect x={x - box.w / 2 + 4} y={top - 46} width={box.w - 8} height={38} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
      <svg aria-hidden="true" x={x - box.w / 2 + 10} y={top - 43} width={32} height={32} viewBox="0 0 100 100" overflow="visible">
        {kind !== undefined && <PieceShape piece={kind} />}
      </svg>
      <text x={x + 18} y={top - 21} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: readable(22) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={3} paintOrder="stroke">
        {word.charAt(0).toUpperCase() + word.slice(1)}
      </text>
    </g>
  );
  return (
    <g data-basket="">
      {/* the vine it hangs from */}
      <path d={`M ${left + 16} ${top + 4} L ${x} ${top - 52} L ${left + box.w - 16} ${top + 4}`} fill="none" stroke="#5E8C3A" strokeWidth={4} strokeLinejoin="round" />
      <path d={`M ${left} ${top + 6} L ${left + box.w} ${top + 6} L ${left + box.w - 12} ${top + box.h} L ${left + 12} ${top + box.h} Z`} fill="#C99A5B" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      {/* the weave: rows and ribs */}
      {[0.32, 0.56, 0.8].map((f) => (
        <line key={f} x1={left + 6 + f * 6} y1={top + 6 + f * (box.h - 6)} x2={left + box.w - 6 - f * 6} y2={top + 6 + f * (box.h - 6)} stroke="#8A6236" strokeWidth={2.5} />
      ))}
      {Array.from({ length: 5 }, (_, i) => {
        const fx = (i + 1) / 6;
        return <line key={i} x1={left + fx * box.w} y1={top + 8} x2={left + 12 + fx * (box.w - 24)} y2={top + box.h - 2} stroke="#8A6236" strokeWidth={2} />;
      })}
      <rect x={left - 4} y={top} width={box.w + 8} height={10} rx={5} fill="#A87A43" stroke={INK} strokeWidth={2.5} />
      {label}
    </g>
  );
}

/**
 * One drop spot on a treetops board, by its id: a pattern nest (`slot-<i>`), a sort basket
 * (`bin-<i>-<kind>`, capacity above one) or a chick's nest (a capacity-one bin). Drawn under the
 * pieces; the Stage puts the accessible region over it.
 */
export function TreetopSnapArt({ snap, box, hot, pictorial }: { snap: SnapTarget; box: { w: number; h: number }; hot: boolean; pictorial: boolean }) {
  const { x, y } = snap.pos;
  const isBin = snap.id.startsWith("bin-");
  let art: ReactNode;
  if (isBin && snap.capacity > 1) art = <Basket snap={snap} box={box} pictorial={pictorial} />;
  else if (isBin) art = <Chick x={x} y={y} w={box.w} fed={snap.occupants.length > 0} pictorial={pictorial} />;
  else art = <Nest x={x} y={y} w={box.w} pictorial={pictorial} />;
  return (
    <g className={hot ? "slot-hot" : undefined} data-treetop-snap={snap.id}>
      {hot && <Glow x={x - box.w / 2} y={y - box.h / 2} w={box.w} h={box.h} rx={14} />}
      {art}
    </g>
  );
}

/**
 * The branch the board hangs from, drawn under the nests (the concrete tier), or a plain ink line
 * (the pictorial tier). Each row of nests rests on its own stretch of branch, with a leaf at each end.
 */
export function Branch({ branches }: { branches: readonly { y: number; x0: number; x1: number }[]; pictorial: boolean }) {
  return (
    <g data-branch="">
      {branches.map(({ y, x0, x1 }) => {
        const d = `M ${x0 - 24} ${y + 34} C ${x0 + (x1 - x0) * 0.3} ${y + 26} ${x0 + (x1 - x0) * 0.7} ${y + 40} ${x1 + 24} ${y + 30}`;
        return (
          <g key={y}>
            <path d={d} fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
            <path d={d} fill="none" stroke={PALETTE.bark} strokeWidth={11} strokeLinecap="round" />
            {/* a curled twig at the far end (never a leaf: a leaf is a pattern piece) */}
            <path d={`M ${x1 + 20} ${y + 30} q 18 -6 16 -22 q -2 -10 -10 -6`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
            <path d={`M ${x1 + 20} ${y + 30} q 18 -6 16 -22 q -2 -10 -10 -6`} fill="none" stroke={PALETTE.bark} strokeWidth={3} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

/** The plain board the pieces lie on: canopy green under the story pieces, white paper under marks. */
export function Canopy({ x, y, w, h }: { x: number; y: number; w: number; h: number; pictorial: boolean }) {
  return (
    <g data-canopy="">
      {/* soft canopy light behind the board: plain, so nothing on it looks like a piece */}
      <rect x={x} y={y} width={w} height={h} rx={26} fill="#CDEBC0" stroke={INK} strokeWidth={3} opacity={0.92} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx={18} fill="none" stroke="#9CCB84" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
    </g>
  );
}
