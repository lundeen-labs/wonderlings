/**
 * The look of every piece and slot: hand-built SVG in the jungle style the characters use (one ink
 * outline weight, soft palette fills, a glossy highlight), no image assets. The props come from
 * Tyler's BrainBuddies spec and the jungle the regions are set in:
 *
 *   banana   Banana Grove: Beaker counts bananas into a woven basket
 *   coconut  Lily Pond: coconuts on Rhythm's bamboo raft (make ten)
 *   shoot    Tower Cliffs: young bamboo shoots are the ones (and fill the teen crates)
 *   bamboo   Tower Cliffs: a bamboo stick of ten segments is a ten (the ten is visible, not implied)
 *   frog     Rhythm the Frog himself hops along the lily pads (number line)
 *   stone    Seesaw River: smooth river stones on the log seesaw
 *
 * Each skin is a distinct SHAPE as well as a colour, so nothing is told apart by hue alone.
 * Both concrete and pictorial tiers draw these real habitat pieces and themed containers.
 */

import { lazy, type ReactNode, Suspense } from "react";
import { SHOW_PLAY_GUIDES } from "../core/constants";
import { Character } from "./characters";
import type { SnapTarget } from "../interaction/scene";
import type { BoardTheme } from "./guides";
import { PALETTE } from "./palette";
import type { PieceSkin } from "./story";
import { pieceSprite, SpriteImage } from "./pieceSprites";
import { type NumberLook, NumberShapeArt, NumberStop } from "./padArt"; // the reef's numbers: clams and bubbles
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

function Gloss({ cx, cy, rx, ry, rotate = -30 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" opacity={0.55} transform={`rotate(${rotate} ${cx} ${cy})`} />;
}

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
      {/* the shaded ridge along the outer curve */}
      <path d="M 22 74 C 42 84, 70 78, 84 60" fill="none" stroke={PALETTE.golden} strokeWidth={7} opacity={locked ? 0.5 : 1} />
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

function BambooShoot() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* a tender young bamboo shoot: layered conical sheaths tapering to a fresh green sprouting tip */}
      <path d="M 50 10 C 44 26, 26 52, 24 84 C 24 91, 36 94, 50 94 C 64 94, 76 91, 76 84 C 74 52, 56 26, 50 10 Z" fill="#E8DFB5" stroke={INK} strokeWidth={OUT} />
      {/* lower outer sheath */}
      <path d="M 24 84 C 24 70, 34 58, 50 54 C 66 58, 76 70, 76 84 C 76 91, 64 94, 50 94 C 36 94, 24 91, 24 84 Z" fill={PALETTE.bark} stroke={INK} strokeWidth={OUT * 0.85} />
      {/* middle overlapping sheath */}
      <path d="M 29 66 C 34 50, 42 40, 50 38 C 58 40, 66 50, 71 66 C 64 60, 56 58, 50 58 C 44 58, 36 60, 29 66 Z" fill={PALETTE.mint} stroke={INK} strokeWidth={OUT * 0.8} />
      {/* fresh inner collar and sprouting tip */}
      <path d="M 38 42 C 42 28, 46 18, 50 10 C 54 18, 58 28, 62 42 C 56 38, 44 38, 38 42 Z" fill={PALETTE.canopy} stroke={INK} strokeWidth={OUT * 0.75} />
      {/* tiny unfurling leaf at the crown */}
      <path d="M 50 16 C 58 4, 72 4, 78 10 C 68 18, 58 19, 50 16 Z" fill={PALETTE.canopy} stroke={INK} strokeWidth={OUT * 0.7} />
      {/* subtle sheath grain lines */}
      <g stroke={PALETTE.teal} strokeWidth={2.4} opacity={0.65}>
        <path d="M 38 78 L 41 68" />
        <path d="M 50 82 L 50 66" />
        <path d="M 62 78 L 59 68" />
      </g>
      <Gloss cx={40} cy={52} rx={5.5} ry={10} rotate={12} />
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
  if (!SHOW_PLAY_GUIDES) return <MarkerPiece animal={animal} w={w} h={h} />;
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
 * Habitat-themed marker piece used when guides are hidden on the play screen (SHOW_PLAY_GUIDES off):
 * always renders the place's real item (banana, coconut, shell, or bubble) instead of a generic circle.
 */
export function MarkerPiece({ animal = "rhythm", w, h }: { animal?: "rhythm" | "beaker" | "shelly" | "otto" | "inky"; w: number; h: number }) {
  const item =
    animal === "beaker" ? (
      <Banana locked={false} />
    ) : animal === "shelly" || animal === "inky" ? (
      <Shell />
    ) : animal === "otto" ? (
      <NumberShapeArt look="bubble" />
    ) : (
      <Coconut locked={false} />
    );
  return (
    <span aria-hidden="true" data-marker-piece="" data-marker-animal={animal} style={{ position: "relative", display: "block", width: w, height: h }}>
      <svg aria-hidden="true" width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {item}
      </svg>
    </span>
  );
}

/** Monkey fur and face, matching Beaker's warm orange-brown. */
const FUR = "#D9772F";
const FACE = "#FCE0BE";

/**
 * A little barrel monkey (the toy: monkeys hooked arm in arm). Both arms reach up into a hook over
 * the head, so a column of them reads as a chain; a round head, big shiny eyes, a smile.
 */
export function LittleMonkey({ locked = false }: { locked?: boolean }) {
  return (
    <g opacity={locked ? 0.6 : 1}>
      {/* arms up, meeting in a hook */}
      <path d="M 30 50 C 22 30, 30 8, 50 8 C 70 8, 78 30, 70 50" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d="M 30 50 C 22 30, 30 8, 50 8 C 70 8, 78 30, 70 50" fill="none" stroke={FUR} strokeWidth={8} strokeLinecap="round" />
      {/* body */}
      <ellipse cx={50} cy={78} rx={17} ry={16} fill={FUR} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={50} cy={81} rx={9} ry={9} fill={FACE} />
      {/* ears */}
      <circle cx={30} cy={50} r={8} fill={FACE} stroke={INK} strokeWidth={OUT} />
      <circle cx={70} cy={50} r={8} fill={FACE} stroke={INK} strokeWidth={OUT} />
      {/* head and face */}
      <circle cx={50} cy={52} r={18} fill={FUR} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={50} cy={57} rx={13} ry={11} fill={FACE} />
      <circle cx={44} cy={50} r={4.2} fill={INK} />
      <circle cx={56} cy={50} r={4.2} fill={INK} />
      <circle cx={45.4} cy={48.6} r={1.5} fill="#FFFFFF" />
      <circle cx={57.4} cy={48.6} r={1.5} fill="#FFFFFF" />
      <path d="M 44 60 Q 50 65 56 60" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <Gloss cx={43} cy={40} rx={7} ry={3.5} rotate={-25} />
    </g>
  );
}

/** A smooth sunny palm date from Oasis in the Sunny Desert. */
function PalmDate() {
  return (
    <g>
      <ellipse cx={50} cy={54} rx={30} ry={38} fill="#8C4A27" stroke={INK} strokeWidth={OUT} transform="rotate(-18 50 54)" />
      <path d="M 38 22 Q 48 54 60 84" fill="none" stroke="#5A2A12" strokeWidth={3} strokeLinecap="round" opacity={0.55} />
      <Gloss cx={38} cy={38} rx={7} ry={12} rotate={-18} />
    </g>
  );
}

/** A woody pinecone from Pine Hollow in the Snowy Mountains. */
function Pinecone() {
  return (
    <g strokeLinejoin="round">
      <path d="M 50 10 C 74 22, 82 52, 74 78 C 66 92, 34 92, 26 78 C 18 52, 26 22, 50 10 Z" fill="#8B5A2B" stroke={INK} strokeWidth={OUT} />
      <path d="M 30 38 Q 50 50 70 38 M 26 56 Q 50 68 74 56 M 32 74 Q 50 82 68 74" fill="none" stroke={INK} strokeWidth={3} opacity={0.65} />
      <Gloss cx={40} cy={32} rx={7} ry={5} rotate={-25} />
    </g>
  );
}

/** A golden-brown acacia/baobab pod from the Sunny Savanna. */
function Pod() {
  return (
    <g strokeLinejoin="round">
      <path d="M 16 64 C 24 28, 62 12, 86 24 C 78 58, 44 86, 16 64 Z" fill="#D99B38" stroke={INK} strokeWidth={OUT} />
      <path d="M 28 54 Q 52 44 74 30" fill="none" stroke="#7A4E16" strokeWidth={3} strokeLinecap="round" opacity={0.65} />
      <Gloss cx={42} cy={36} rx={9} ry={4} rotate={-28} />
    </g>
  );
}

/** A frosty packed snowball from Snow Lodge. */
function Snowball() {
  return (
    <g>
      <circle cx={50} cy={50} r={38} fill="#F2F9FF" stroke="#0072B2" strokeWidth={OUT} />
      <path d="M 28 66 Q 50 80 72 64" fill="none" stroke="#BAE6FD" strokeWidth={6} strokeLinecap="round" />
      <Gloss cx={36} cy={34} rx={10} ry={6} rotate={-30} />
    </g>
  );
}

/** A glowing starlight crystal from Starlit Space. */
function StarCrystal() {
  return (
    <g strokeLinejoin="round">
      <path d="M 50 8 L 62 36 L 92 40 L 70 60 L 76 90 L 50 74 L 24 90 L 30 60 L 8 40 L 38 36 Z" fill="#E69F00" stroke={INK} strokeWidth={OUT * 0.9} />
      <circle cx={42} cy={44} r={7} fill="#FFF7C2" opacity={0.75} />
    </g>
  );
}

/** A warm floating sky lantern from Balloon Port / Kite Ridge. */
function SkyLantern() {
  return (
    <g strokeLinejoin="round">
      <path d="M 30 22 Q 50 12 70 22 L 74 62 Q 50 78 26 62 Z" fill="#FFB347" stroke={INK} strokeWidth={OUT} />
      <path d="M 40 20 Q 50 48 40 68 M 60 20 Q 50 48 60 68" fill="none" stroke="#D55E00" strokeWidth={2.4} opacity={0.65} />
      <rect x={42} y={70} width={16} height={14} rx={3} fill={PALETTE.bark} stroke={INK} strokeWidth={3} />
      <Gloss cx={39} cy={36} rx={6} ry={10} rotate={-10} />
    </g>
  );
}

/** A soft sky cloud puff from Cloud Meadow. */
function CloudPuff() {
  return (
    <g strokeLinejoin="round">
      <path d="M 24 72 C 10 72, 10 48, 28 46 C 32 24, 62 22, 70 40 C 88 40, 92 72, 74 72 Z" fill="#F0F9FF" stroke="#0072B2" strokeWidth={OUT} />
      <Gloss cx={44} cy={44} rx={9} ry={5} rotate={-18} />
    </g>
  );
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
      art = pieceSprite("banana")
        ? square(<SpriteImage id="banana" x={4} y={4} width={92} height={92} />)
        : square(<Banana locked={locked} />);
      break;
    case "coconut": {
      const state = locked ? "locked" : undefined;
      art = pieceSprite("coconut", state)
        ? square(<SpriteImage id="coconut" state={state} x={4} y={4} width={92} height={92} />)
        : square(<Coconut locked={locked} />);
      break;
    }
    case "shoot":
      art = square(<BambooShoot />);
      break;
    case "stone":
      art = pieceSprite("stone")
        ? square(<SpriteImage id="stone" x={4} y={4} width={92} height={92} />)
        : square(<Stone />);
      break;
    case "shell":
      art = pieceSprite("shell")
        ? square(<SpriteImage id="shell" x={4} y={4} width={92} height={92} />)
        : square(<Shell />);
      break;
    case "date":
      art = square(<PalmDate />);
      break;
    case "pinecone":
      art = square(<Pinecone />);
      break;
    case "pod":
      art = square(<Pod />);
      break;
    case "snowball":
      art = square(<Snowball />);
      break;
    case "star_crystal":
      art = square(<StarCrystal />);
      break;
    case "lantern":
      art = square(<SkyLantern />);
      break;
    case "raindrop":
      art = square(<CloudPuff />);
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
      art = pieceSprite("bamboo")
        ? pixels(<SpriteImage id="bamboo" x={0} y={0} width={w} height={h} preserveAspectRatio="none" />)
        : pixels(<Bamboo w={w} h={h} />);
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
  const thin = skin === "bamboo";
  return (
    <span
      aria-hidden="true"
      data-prop={skin}
      style={{ display: "inline-flex", width: size, height: size, alignItems: "center", justifyContent: "center", flexShrink: 0 }}
    >
      {skin === "frog" || skin === "beaker" || skin === "shelly" || skin === "otto" || skin === "inky" ? (
        figures ? <Character animal={skin === "frog" ? "rhythm" : skin} state="idle" size={size} /> : <MarkerPiece animal={skin === "frog" ? "rhythm" : skin} w={size} h={size} />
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
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={rx + 5} fill={PALETTE.lemon} opacity={0.7} />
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
export function SnapArt({ snap, box, hot, caption, theme = "basket" }: SnapArtProps) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  if (theme === "treetops")
    return (
      <Suspense fallback={null}>
        <TreetopSnapArt snap={snap} box={box} hot={hot} pictorial={false} />
      </Suspense>
    ); // nests, chicks and labelled baskets at both tiers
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
      // Subtle translucent landing notch directly over the real painted wooden seesaw (or clam pan).
      return (
        <g className={hot ? "slot-hot" : undefined}>
          {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
          <rect
            x={left}
            y={top}
            width={box.w}
            height={box.h}
            rx={18}
            fill={theme === "river" ? "#FFF7E0" : "#FFFFFF"}
            fillOpacity={theme === "river" ? (hot ? 0.24 : 0.08) : 0.30}
            stroke={theme === "river" ? "#5B3A1E" : INK}
            strokeOpacity={theme === "river" ? (hot ? 0.7 : 0) : 0.55}
            strokeWidth={2.2}
            strokeDasharray="8 6"
          />
          {label}
        </g>
      );
    }
    // Tower Cliffs: translucent natural ground mats seated straight on the painted grassy ledge & clearing.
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
          fillOpacity={0.56}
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
      ? { fill: "#FBE3C6", opacity: 0.72, rx: 8 }
      : theme === "raft"
        ? { fill: "#E6FAF0", opacity: 0.38, rx: Math.min(cw, ch) / 2 }
        : { fill: "#FFF7E0", opacity: 0.44, rx: 14 };
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <HotRing x={cx} y={cy} w={cw} h={ch} rx={cell.rx} />}
      <rect x={cx} y={cy} width={cw} height={ch} rx={cell.rx} fill={cell.fill} fillOpacity={cell.opacity} stroke={theme === "raft" ? "#265D4B" : PALETTE.bark} strokeWidth={2.6} strokeDasharray={filled ? undefined : "6 5"} />
      {/* a soft inner shadow so the pocket reads as a hollow */}
      <rect x={cx + 5} y={cy + ch * 0.58} width={cw - 10} height={ch * 0.28} rx={Math.min(cell.rx, 10)} fill={PALETTE.bark} opacity={0.08} />
      {caption !== undefined && <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>{caption}</text>}
    </g>
  );
}
