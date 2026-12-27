/**
 * The look of every piece and slot: hand-built SVG in the jungle style the characters use (one ink
 * outline weight, soft palette fills, a glossy highlight), no image assets. The props come from
 * Tyler's BrainBuddies spec and the jungle the regions are set in:
 *
 *   banana   Banana Grove: Beaker counts bananas into a woven basket
 *   coconut  Lily Pond: coconuts on Rhythm's bamboo raft (make ten)
 *   nut      Tower Cliffs: nuts are the ones (and fill the teen crates)
 *   bamboo   Tower Cliffs: a bamboo stick of ten segments is a ten (the ten is visible, not implied)
 *   frog     Rhythm the Frog himself hops along the lily pads (number line)
 *   stone    Seesaw River: smooth river stones on the log seesaw
 *
 * Each skin is a distinct SHAPE as well as a colour, so nothing is told apart by hue alone.
 *
 * The pictorial tier draws the same pieces as simple marks in ink line: a dot for a banana,
 * coconut or stone (a locked pre-fill is a white dot with a dashed ring), a stick with ten notches
 * for a ten, a small square for a one, a ringed pin for Rhythm. Slots become thin ink outlines and
 * lily pads become tick marks: a drawing of the same scene, not a new one.
 */

import { lazy, type ReactNode, Suspense } from "react";
import { SHOW_PLAY_GUIDES } from "../core/constants";
import { Character } from "./characters";
import type { SnapTarget } from "../interaction/scene";
import type { BoardTheme } from "./guides";
import { PALETTE } from "./palette";
import type { PieceSkin } from "./story";
import { type NumberLook, NumberStop } from "./padArt"; // the reef's numbers: clams and bubbles
import { Gloss } from "./gloss"; // the white shine on a piece
import { LittleMonkey } from "./littleMonkey"; // Five Little Monkeys' and the chain's monkey
// Coral Garden's fish and anemone rooms load with the garden's boards (a lazy chunk), not with the app entry.
const FishArt = lazy(() => import("./gardenArt").then((m) => ({ default: m.FishArt })));
const GardenSnapArt = lazy(() => import("./gardenArt").then((m) => ({ default: m.GardenSnapArt })));
import { isTreetopSkin } from "./treetopsStory";

// Toucan Treetops' pieces, nests and baskets: drawn by their own chunk, fetched with the place's boards, so
// they do not grow the app's entry.
const TreetopPieceArt = lazy(() => import("./treetops").then((m) => ({ default: m.TreetopPieceArt })));
const TreetopSnapArt = lazy(() => import("./treetops").then((m) => ({ default: m.TreetopSnapArt })));

/**
 * A board caption's font size, never under 16 CSS px on screen: the board is drawn at its fitted
 * scale (`--board-scale`, set by the Stage), so on a phone a 14 px scene label would shrink to 7 px.
 */
function readable(scenePx: number): string {
  return `max(${scenePx}px, calc(16px / var(--board-scale, 1)))`;
}

const INK = PALETTE.ink;
/** Outline width in the 100-unit piece drawings (about 2.2 px on a 44 px banana). */
const OUT = 5;

/** River stones are the one prop drawn in grey (not a palette colour), because stones are grey. */
const STONE = "#B7C0CB";
const STONE_SHADE = "#8F9AA8";
/** The ripe brown of a banana's tip. */
const BANANA_TIP = "#5B3A1E";
/** The darker husk fibres on a coconut. */
const HUSK = "#5A3A20";

function Banana({ locked }: { locked: boolean }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* the crescent, lying along a diagonal like a banana set down on a table */}
      <path
        d="M 8 56 C 10 90, 62 100, 86 68 C 95 56, 97 38, 89 20 C 82 38, 72 50, 56 56 C 40 62, 24 62, 8 56 Z"
        fill={locked ? "#FFF8C4" : PALETTE.lemon}
        stroke={INK}
        strokeWidth={OUT}
        strokeDasharray={locked ? "9 6" : undefined}
      />
      {/* the shaded ridge along the outer curve and warm concave highlight */}
      <path d="M 22 74 C 42 84, 70 78, 84 60" fill="none" stroke={PALETTE.golden} strokeWidth={7} opacity={locked ? 0.5 : 1} />
      <path d="M 24 62 C 44 63, 66 56, 80 40" fill="none" stroke="#FFFBE0" strokeWidth={2.5} opacity={locked ? 0.35 : 0.75} />
      {/* stem and tip */}
      <path d="M 86 28 L 89 12 L 97 14 L 94 30 Z" fill={PALETTE.bark} stroke={INK} strokeWidth={OUT * 0.8} />
      <circle cx={13} cy={61} r={4.5} fill={BANANA_TIP} />
      <Gloss cx={42} cy={70} rx={10} ry={3.5} rotate={10} />
    </g>
  );
}

function Coconut({ locked }: { locked: boolean }) {
  return (
    <g strokeLinecap="round">
      <circle
        cx={50}
        cy={53}
        r={40}
        fill={locked ? "#D8B898" : PALETTE.bark}
        stroke={INK}
        strokeWidth={OUT}
        strokeDasharray={locked ? "10 7" : undefined}
      />
      {/* husk fibres */}
      <g stroke={HUSK} strokeWidth={3} opacity={locked ? 0.45 : 0.85}>
        <path d="M 22 46 l 9 4" />
        <path d="M 26 66 l 9 -2" />
        <path d="M 44 80 l 6 -6" />
        <path d="M 66 76 l 4 -8" />
        <path d="M 76 56 l -8 2" />
        <path d="M 70 34 l -6 6" />
      </g>
      <path d="M 23 70 C 37 86, 65 88, 79 68" fill="none" stroke={HUSK} strokeWidth={6} opacity={locked ? 0.25 : 0.45} />
      {/* the three "eyes" that make a coconut a coconut */}
      <g fill={INK} opacity={locked ? 0.55 : 1}>
        <ellipse cx={42} cy={30} rx={4.6} ry={3.6} />
        <ellipse cx={56} cy={28} rx={4.6} ry={3.6} />
        <ellipse cx={49} cy={40} rx={4.2} ry={3.4} />
      </g>
      <Gloss cx={32} cy={38} rx={9} ry={5} />
    </g>
  );
}

function Nut() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* an acorn: a round nut under a hatched cap with a little stem */}
      <path d="M 20 46 C 20 76, 40 94, 50 96 C 60 94, 80 76, 80 46 Z" fill={PALETTE.orange} stroke={INK} strokeWidth={OUT} />
      <path d="M 32 76 C 40 88, 60 88, 69 75" fill="none" stroke={PALETTE.bark} strokeWidth={4.5} opacity={0.28} />
      <path d="M 10 46 C 10 18, 90 18, 90 46 C 90 54, 10 54, 10 46 Z" fill={PALETTE.bark} stroke={INK} strokeWidth={OUT} />
      <path d="M 18 46 Q 50 51 82 46" fill="none" stroke={HUSK} strokeWidth={2.6} opacity={0.55} />
      <g stroke={PALETTE.peach} strokeWidth={3} opacity={0.75}>
        <path d="M 28 28 L 36 46" />
        <path d="M 46 24 L 52 46" />
        <path d="M 64 26 L 70 44" />
      </g>
      <path d="M 50 22 L 55 6" stroke={INK} strokeWidth={OUT} />
      <Gloss cx={36} cy={66} rx={7} ry={12} rotate={-10} />
    </g>
  );
}

function Bamboo({ w, h }: { w: number; h: number }) {
  // Drawn in piece pixels (the stick is long and thin, so a square viewBox would squash it).
  const seg = (h - 2) / 10;
  const x = 1.5;
  const sw = w - 3;
  return (
    <g strokeLinecap="round">
      <rect x={x} y={1} width={sw} height={h - 2} rx={sw / 2.4} fill={PALETTE.mint} stroke={INK} strokeWidth={2.2} />
      {/* ten segments with a node ring between each pair: the ten ones are still countable */}
      {Array.from({ length: 9 }, (_, i) => {
        const y = 1 + (i + 1) * seg;
        return (
          <g key={i}>
            <line x1={x + 1} y1={y} x2={x + sw - 1} y2={y} stroke={PALETTE.teal} strokeWidth={3} />
            <line x1={x + 1} y1={y - 1.8} x2={x + sw - 1} y2={y - 1.8} stroke={INK} strokeWidth={1.1} opacity={0.55} />
          </g>
        );
      })}
      {/* a highlight down one side for roundness */}
      <rect x={x + sw * 0.18} y={4} width={sw * 0.18} height={h - 8} rx={sw * 0.09} fill="#FFFFFF" opacity={0.55} />
      {/* a leaf at the top */}
      <path d={`M ${w / 2} 5 q ${w * 0.9} -8 ${w * 1.15} 4 q ${-w * 0.6} 7 ${-w * 1.15} -4 z`} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.4} />
    </g>
  );
}

/** A scallop shell from Shell Beach: a fan of ribs on a hinge, in coral and peach. */
function Shell() {
  return (
    <g>
      <path d="M 50 88 C 22 86, 6 62, 10 40 C 14 20, 34 10, 50 10 C 66 10, 86 20, 90 40 C 94 62, 78 86, 50 88 Z" fill={PALETTE.coral} stroke={INK} strokeWidth={OUT * 1.2} strokeLinejoin="round" />
      <g stroke={INK} strokeWidth={2.4} strokeLinecap="round" opacity={0.55}>
        {[-36, -18, 0, 18, 36].map((dx) => (
          <path key={dx} d={`M 50 84 Q ${50 + dx * 0.6} 50 ${50 + dx} 16`} fill="none" />
        ))}
      </g>
      <path d="M 38 86 h 24 l -4 8 h -16 Z" fill={PALETTE.peach} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
      <Gloss cx={34} cy={30} rx={10} ry={5} rotate={-30} />
    </g>
  );
}

function Stone() {
  return (
    <g>
      <path
        d="M 8 58 C 6 32, 30 16, 54 16 C 82 16, 96 36, 92 58 C 88 82, 66 90, 48 90 C 24 90, 10 80, 8 58 Z"
        fill={STONE}
        stroke={INK}
        strokeWidth={OUT * 1.2}
      />
      <path d="M 18 68 C 30 84, 66 88, 86 66" fill="none" stroke={STONE_SHADE} strokeWidth={8} strokeLinecap="round" />
      <path d="M 24 27 C 38 19, 64 20, 76 28" fill="none" stroke="#DDE4EC" strokeWidth={3.5} strokeLinecap="round" opacity={0.75} />
      <g fill={STONE_SHADE}>
        <circle cx={64} cy={42} r={3.6} />
        <circle cx={72} cy={54} r={2.6} />
        <circle cx={40} cy={58} r={3} />
      </g>
      <Gloss cx={32} cy={36} rx={13} ry={6} rotate={-20} />
    </g>
  );
}

/**
 * A guide as the number-line piece (Rhythm on the lily pads, Beaker on the vine): the real
 * character rig, standing on the piece's spot. The rig is an HTML image, so it is laid out as HTML
 * over the piece's box (an image inside an SVG group is never drawn).
 */
function GuidePiece({ animal, w, h }: { animal: "rhythm" | "beaker" | "shelly" | "otto" | "inky"; w: number; h: number }) {
  if (!SHOW_PLAY_GUIDES) return <MarkerPiece w={w} h={h} />; // no guide on the play screen: a plain marker hops instead
  const size = Math.round(Math.max(w, h) * 2.2);
  return (
    <span aria-hidden="true" data-guide-piece={animal} style={{ position: "relative", display: "block", width: w, height: h }}>
      <span style={{ position: "absolute", left: (w - size) / 2, top: h - size * 0.86, width: size, height: size, pointerEvents: "none" }}>
        <Character animal={animal} state="idle" size={size} />
      </span>
    </span>
  );
}

/**
 * The plain number-line marker, used when no guide is drawn on the play screen (SHOW_PLAY_GUIDES off):
 * a round golden token with a ring and a star, so it reads by shape as well as colour.
 */
export function MarkerPiece({ w, h }: { w: number; h: number }) {
  const d = Math.min(w, h);
  return (
    <span aria-hidden="true" data-marker-piece="" style={{ position: "relative", display: "block", width: w, height: h }}>
      <svg aria-hidden="true" width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <circle cx={w / 2} cy={h / 2} r={d / 2 - 2} fill={PALETTE.golden} stroke={INK} strokeWidth={3} />
        <circle cx={w / 2} cy={h / 2} r={d * 0.3} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
        <path
          d={starPath(w / 2, h / 2, d * 0.22, d * 0.1)}
          fill={PALETTE.ink}
        />
      </svg>
    </span>
  );
}

/** A five-pointed star's outline around (cx, cy). */
function starPath(cx: number, cy: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

export function PieceArt({
  skin,
  w,
  h,
  locked = false,
  caption,
}: {
  skin: PieceSkin;
  w: number;
  h: number;
  locked?: boolean;
  caption?: string;
}) {
  const r = Math.min(w, h) / 2;
  const square = (children: ReactNode) => (
    <svg
      width={w}
      height={h}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      style={{ overflow: "visible", display: "block" }}
    >
      {children}
    </svg>
  );
  const pixels = (children: ReactNode) => (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ overflow: "visible", display: "block" }}>
      {children}
    </svg>
  );
  let art: ReactNode;
  if (isTreetopSkin(skin))
    art = (
      <Suspense fallback={null}>
        <TreetopPieceArt skin={skin} w={w} h={h} />
      </Suspense>
    ); // Toucan Treetops draws its own pieces
  else switch (skin) {
    case "banana":
      art = square(<Banana locked={locked} />);
      break;
    case "coconut":
      art = square(<Coconut locked={locked} />);
      break;
    case "nut":
      art = square(<Nut />);
      break;
    case "stone":
      art = square(<Stone />);
      break;
    case "shell":
      art = square(<Shell />);
      break;
    case "shelly":
    case "otto":
    case "inky": // Octopus Cave's guide
      art = <GuidePiece animal={skin} w={w} h={h} />;
      break;
    case "clownfish":
    case "tang":
    case "puffer":
      art = (
        <Suspense fallback={null}>
          <FishArt skin={skin} w={w} h={h} locked={locked} />
        </Suspense>
      );
      break;
    case "bamboo":
      art = pixels(<Bamboo w={w} h={h} />);
      break;
    case "frog":
      art = <GuidePiece animal="rhythm" w={w} h={h} />;
      break;
    case "beaker":
      art = <GuidePiece animal="beaker" w={w} h={h} />;
      break;
    case "monkey":
      art = square(<LittleMonkey locked={locked} />);
      break;
    case "dot":
      art = pixels(
        <circle
          cx={w / 2}
          cy={h / 2}
          r={r - 1.5}
          fill={locked ? "#FFFFFF" : PALETTE.sky}
          stroke={INK}
          strokeWidth={2.5}
          strokeDasharray={locked ? "4 3" : undefined}
        />,
      );
      break;
    case "stick":
      art = pixels(
        <g>
          <rect x={1} y={1} width={w - 2} height={h - 2} rx={2} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
          {/* nine notches split the stick into ten ones: the ten is still countable */}
          {Array.from({ length: 9 }, (_, i) => {
            const y = 1 + ((i + 1) * (h - 2)) / 10;
            return <line key={i} x1={1} y1={y} x2={w - 1} y2={y} stroke={INK} strokeWidth={1.2} />;
          })}
        </g>,
      );
      break;
    case "square":
      art = pixels(<rect x={1} y={1} width={w - 2} height={h - 2} rx={1} fill="#FFFFFF" stroke={INK} strokeWidth={2} />);
      break;
    case "pin":
      art = pixels(
        <g>
          <circle cx={w / 2} cy={h / 2} r={r - 1.5} fill={PALETTE.orange} stroke={INK} strokeWidth={2.5} />
          <circle cx={w / 2} cy={h / 2} r={Math.max(2, r * 0.3)} fill={INK} />
        </g>,
      );
      break;
    case "plain":
      art = pixels(<circle cx={w / 2} cy={h / 2} r={r - 1} fill={PALETTE.sky} stroke={INK} strokeWidth={2} />);
      break;
    default: {
      const _exhaustive: never = skin;
      art = _exhaustive;
    }
  }
  if (caption === undefined) return <>{art}</>;
  return (
    <span style={{ position: "relative", display: "block", width: w, height: h }}>
      {art}
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <text
          x={w / 2}
          y={h / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(10, r * 0.9)}
          fontWeight={800}
          fill={INK}
          stroke="#FFFFFF"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {caption}
        </text>
      </svg>
    </span>
  );
}

/** A small drawn prop for a caption or the guide's speech bubble (decorative). */
export function PropIcon({ skin, size = 36, figures = true }: { skin: PieceSkin; size?: number; /** false: a guide prop is drawn as the plain marker, not the character. */ figures?: boolean }) {
  const thin = skin === "bamboo" || skin === "stick";
  return (
    <span
      aria-hidden="true"
      data-prop={skin}
      style={{ display: "inline-flex", width: size, height: size, alignItems: "center", justifyContent: "center", flexShrink: 0 }}
    >
      {skin === "frog" || skin === "beaker" || skin === "shelly" || skin === "otto" || skin === "inky" ? (
        figures ? <Character animal={skin === "frog" ? "rhythm" : skin} state="idle" size={size} /> : <MarkerPiece w={size} h={size} />
      ) : (
        <PieceArt skin={skin} w={thin ? Math.round(size * 0.3) : size} h={size} />
      )}
    </span>
  );
}

interface SnapArtProps {
  snap: SnapTarget;
  box: { w: number; h: number };
  hot: boolean;
  caption?: string;
  /** Draw the slot as a plain ink outline (the pictorial tier) instead of story art. */
  pictorial?: boolean;
  /** Which place the board is, so the slot is drawn as that place's container. */
  theme?: BoardTheme;
}

/** The warm glow and dashed ring around a slot a piece is about to drop into (a pattern, not colour alone). */
function HotRing({ x, y, w, h, rx }: { x: number; y: number; w: number; h: number; rx: number }) {
  return (
    <g data-hot-ring="">
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={rx + 5} fill={PALETTE.lemon} opacity={0.72} />
      <rect x={x + 1} y={y + 1} width={Math.max(2, w - 2)} height={Math.max(2, h - 2)} rx={Math.max(2, rx - 1)} fill={PALETTE.lemon} fillOpacity={0.16} />
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="6 4" />
    </g>
  );
}

/** A knot of leaves on the vine where Beaker can land, and its number under the vine. */
function VineKnot({ x, y, hot, caption }: { x: number; y: number; hot: boolean; caption?: string }) {
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <circle cx={x} cy={y} r={20} fill={PALETTE.lemon} opacity={0.75} />}
      <path d={`M ${x - 13} ${y - 2} q 6 -12 13 -4 q 7 -8 13 4 q -6 9 -13 4 q -7 5 -13 -4 z`} fill="#6FBF4A" stroke={INK} strokeWidth={2} />
      <circle cx={x} cy={y} r={3.5} fill={PALETTE.bark} />
      {caption !== undefined && (
        <text x={x} y={y + 32} textAnchor="middle" style={{ fontSize: readable(18) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption}
        </text>
      )}
    </g>
  );
}

/** A spring in the bed's edge, one per number, and its number under the bed. */
function BedSpring({ x, y, hot, caption }: { x: number; y: number; hot: boolean; caption?: string }) {
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <circle cx={x} cy={y} r={18} fill={PALETTE.lemon} opacity={0.75} />}
      <path d={`M ${x - 7} ${y - 8} l 14 4 l -14 4 l 14 4`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      {caption !== undefined && (
        <text x={x} y={y + 34} textAnchor="middle" style={{ fontSize: readable(18) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption}
        </text>
      )}
    </g>
  );
}

/** The outline of a lily pad centred on (x, y): a flat round leaf with a wedge cut toward the right. */
function lilyPath(x: number, y: number, rx: number, ry: number): string {
  const a = (16 * Math.PI) / 180;
  const p1 = `${(x + rx * Math.cos(-a)).toFixed(2)} ${(y + ry * Math.sin(-a)).toFixed(2)}`;
  const p2 = `${(x + rx * Math.cos(a)).toFixed(2)} ${(y + ry * Math.sin(a)).toFixed(2)}`;
  return `M ${x + 2} ${y} L ${p1} A ${rx} ${ry} 0 1 0 ${p2} Z`;
}

/** A lily pad on the log, and its number under the log. */
/**
 * A stop on the reef's line: a clam on Shell Beach's sandbar or a bubble in the kelp, with its number riding in a
 * small bubble underneath, so every number belongs to the sea. The stop lights gold where the guide stands.
 */
function TidePool({ x, y, hot, filled, caption, look }: { x: number; y: number; hot: boolean; filled: boolean; caption?: string; look: NumberLook }) {
  return (
    <g className={hot ? "slot-hot" : undefined} data-stop={look}>
      {hot && <circle cx={x} cy={y} r={21} fill={PALETTE.lemon} opacity={0.9} />}
      <NumberStop x={x} y={y - 2} r={look === "clam" ? 17 : 15} look={look} lit={filled} />
      {hot && <circle cx={x} cy={y - 2} r={19} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="5 3" />}
      {caption !== undefined && (
        <g>
          <circle cx={x} cy={y + 36} r={17} fill="#FFFFFF" fillOpacity={0.85} stroke={PALETTE.teal} strokeWidth={2} />
          <path d={`M ${x - 10} ${y + 30} a 11 11 0 0 1 7 -6`} fill="none" stroke={PALETTE.aqua} strokeWidth={2.5} strokeLinecap="round" />
          <text x={x} y={y + 43} textAnchor="middle" style={{ fontSize: readable(19) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={3} paintOrder="stroke">
            {caption}
          </text>
        </g>
      )}
    </g>
  );
}

function LilyPad({ x, y, hot, filled, caption }: { x: number; y: number; hot: boolean; filled: boolean; caption?: string }) {
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <ellipse cx={x} cy={y} rx={22} ry={11} fill={PALETTE.lemon} opacity={0.9} />}
      <path
        d={lilyPath(x, y, 17, 8)}
        fill={filled ? PALETTE.turquoise : PALETTE.mint}
        stroke={hot ? INK : PALETTE.canopy}
        strokeWidth={hot ? 3 : 2}
        strokeDasharray={hot ? "5 3" : undefined}
        strokeLinejoin="round"
      />
      <path d={`M ${x - 11} ${y + 1} Q ${x - 4} ${y - 3} ${x + 3} ${y}`} fill="none" stroke={PALETTE.canopy} strokeWidth={1.4} opacity={0.6} />
      {caption !== undefined && (
        <text
          x={x}
          y={y + 42}
          textAnchor="middle"
          style={{ fontSize: readable(19) }}
          fontWeight={900}
          fill={INK}
          stroke="#FFFFFF"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {caption}
        </text>
      )}
    </g>
  );
}

/** A drop slot, drawn in scene coordinates inside the stage's SVG layer. */
export function SnapArt({ snap, box, hot, caption, pictorial = false, theme = "basket" }: SnapArtProps) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  if (theme === "treetops")
    return (
      <Suspense fallback={null}>
        <TreetopSnapArt snap={snap} box={box} hot={hot} pictorial={pictorial} />
      </Suspense>
    ); // nests, chicks and labelled baskets at both tiers
  if (pictorial) return <PictorialSnapArt snap={snap} box={box} hot={hot} caption={caption} />;
  if (theme === "garden") {
    return (
      <Suspense fallback={null}>
        <GardenSnapArt snap={snap} box={box} hot={hot} />
      </Suspense>
    );
  }

  if (snap.accepts.includes("marker")) {
    if (theme === "vines") return <VineKnot x={x} y={y} hot={hot} caption={caption} />;
    if (theme === "bed") return <BedSpring x={x} y={y} hot={hot} caption={caption} />;
    if (theme === "tide" || theme === "kelp") return <TidePool x={x} y={y} hot={hot} filled={filled} caption={caption} look={theme === "kelp" ? "bubble" : "clam"} />;
    return <LilyPad x={x} y={y} hot={hot} filled={filled} caption={caption} />;
  }

  const left = x - box.w / 2;
  const top = y - box.h / 2;

  if (snap.capacity > 1) {
    const label =
      caption === undefined ? null : (
        <text x={x} y={top - 10} textAnchor="middle" style={{ fontSize: readable(20) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption}
        </text>
      );
    if (theme === "river" || theme === "clam") {
      // The space above the woven pan where the stones pile: a soft dashed outline, so the pan
      // itself stays the thing the child sees.
      return (
        <g className={hot ? "slot-hot" : undefined}>
          {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
          <rect
            x={left}
            y={top}
            width={box.w}
            height={box.h}
            rx={18}
            fill="#FFFFFF"
            fillOpacity={0.35}
            stroke={INK}
            strokeOpacity={0.45}
            strokeWidth={2}
            strokeDasharray="8 7"
          />
          {label}
        </g>
      );
    }
    // Tower Cliffs: the tens rest on a bamboo mat, the ones in a wooden nut bowl.
    const bowl = box.w < 120;
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
        <rect
          x={left}
          y={top}
          width={box.w}
          height={box.h}
          rx={18}
          fill={bowl ? "#FBE7CF" : "#F2FBF5"}
          stroke={PALETTE.bark}
          strokeWidth={3}
          strokeDasharray={filled ? undefined : "10 7"}
        />
        {bowl ? (
          <path
            d={`M ${left + 8} ${top + box.h - 34} Q ${x} ${top + box.h + 4} ${left + box.w - 8} ${top + box.h - 34}`}
            fill="none"
            stroke={PALETTE.bark}
            strokeWidth={3}
            opacity={0.35}
          />
        ) : (
          <g stroke={PALETTE.turquoise} strokeWidth={2} opacity={0.35}>
            {Array.from({ length: Math.max(0, Math.floor((box.w - 16) / 26)) }, (_, i) => (
              <line key={i} x1={left + 20 + i * 26} y1={top + 8} x2={left + 20 + i * 26} y2={top + box.h - 8} />
            ))}
          </g>
        )}
        {label}
      </g>
    );
  }

  if (theme === "chain") {
    // Barrel of Monkeys: a ring on the branch's chain where the next monkey hooks on.
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <HotRing x={left + 6} y={top + 6} w={box.w - 12} h={box.h - 12} rx={box.w / 2} />}
        <circle cx={x} cy={y} r={Math.min(box.w, box.h) / 2 - 8} fill="#FFF4D6" fillOpacity={0.55} stroke={PALETTE.bark} strokeWidth={2.6} strokeDasharray={filled ? undefined : "6 5"} />
        {caption !== undefined && (
          <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  // One cell: a woven pocket in Beaker's basket, a crate box on Tower Cliffs, a shell cup on the raft.
  const inset = 3;
  const cx = left + inset;
  const cy = top + inset;
  const cw = box.w - inset * 2;
  const ch = box.h - inset * 2;
  const cell =
    theme === "crate"
      ? { fill: "#FBE3C6", rx: 8 }
      : theme === "raft"
        ? { fill: "#FFF1DD", rx: Math.min(cw, ch) / 2 }
        : { fill: "#FFF4D6", rx: 14 };
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <HotRing x={cx} y={cy} w={cw} h={ch} rx={cell.rx} />}
      <rect
        x={cx}
        y={cy}
        width={cw}
        height={ch}
        rx={cell.rx}
        fill={cell.fill}
        stroke={PALETTE.bark}
        strokeWidth={2.6}
        strokeDasharray={filled ? undefined : "6 5"}
      />
      {/* top inner specular lip and soft bottom shadow so the pocket reads as a tactile hollow */}
      <rect x={cx + 6} y={cy + 3} width={Math.max(4, cw - 12)} height={3} rx={1.5} fill="#FFFFFF" opacity={filled ? 0.82 : 0.45} />
      <rect x={cx + 5} y={cy + ch * 0.58} width={cw - 10} height={ch * 0.28} rx={Math.min(cell.rx, 10)} fill={PALETTE.bark} opacity={0.09} />
      {caption !== undefined && (
        <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
          {caption}
        </text>
      )}
    </g>
  );
}

/** A drop slot in the pictorial tier: thin ink lines on white, a tick mark on a number line. */
function PictorialSnapArt({
  snap,
  box,
  hot,
  caption,
}: {
  snap: SnapTarget;
  box: { w: number; h: number };
  hot: boolean;
  caption?: string;
}) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  const strokeWidth = hot ? 4 : 2;

  if (snap.accepts.includes("marker")) {
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <circle cx={x} cy={y} r={14} fill={PALETTE.lemon} opacity={0.85} />}
        <line x1={x} y1={y - 12} x2={x} y2={y + 12} stroke={INK} strokeWidth={hot ? 4 : 2.5} strokeLinecap="round" />
        {caption !== undefined && (
          <text x={x} y={y + 30} textAnchor="middle" style={{ fontSize: readable(17) }} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  const zone = snap.capacity > 1;
  return (
    <g className={hot ? "slot-hot" : undefined}>
      <rect
        x={x - box.w / 2 + (zone ? 0 : 2)}
        y={y - box.h / 2 + (zone ? 0 : 2)}
        width={box.w - (zone ? 0 : 4)}
        height={box.h - (zone ? 0 : 4)}
        rx={zone ? 8 : 4}
        fill={hot ? "#FFFBD6" : "#ffffff"}
        stroke={INK}
        strokeWidth={strokeWidth}
        strokeDasharray={filled || snap.accepts.length === 0 ? undefined : "6 5"} // a box that takes nothing (a known whole) is drawn solid
      />
      {caption !== undefined && (
        <text
          x={x}
          y={zone ? y - box.h / 2 - 8 : y + box.h / 2 + 16}
          textAnchor="middle"
          style={{ fontSize: readable(zone ? 16 : 14) }}
          fontWeight={800}
          fill={INK}
        >
          {caption}
        </text>
      )}
    </g>
  );
}
