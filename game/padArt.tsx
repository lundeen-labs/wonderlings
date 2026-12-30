/**
 * The look of the numbers a child taps or reads, per place, so every number is part of its world: lily pads at
 * Lily Pond (Rhythm's facts), clam shells at Shell Beach, bubbles in Kelp Forest. A key stays a real button with
 * its numeral as its name; this art is drawn behind the numeral and is aria-hidden. The pictorial and abstract
 * tiers of spatial boards keep their plain marks (CPA); a number pad is the abstract tool itself, so it is themed.
 */

import type { Activity } from "../core/types";
import { PALETTE } from "./palette";

const INK = PALETTE.ink;

/** A themed number look. `plain` keeps the cream tile. */
export type NumberLook = "lily" | "clam" | "bubble" | "coconut" | "stone" | "plain"; // coconut: Hammock Hollow; stone: Jaguar Rocks

/** The look of an activity's numbers: the reef's place, else Lily Pond's lily pads for the Jungle's facts. */
export function numberLookFor(activity: Activity): NumberLook {
  if (activity.place === "shell_beach") return "clam";
  if (activity.place === "kelp_forest") return "bubble";
  if (activity.place === "hammock_hollow") return "coconut";
  if (activity.place === "jaguar_rocks") return "stone";
  if (activity.place === "fact_forest" || (activity.place === undefined && activity.type === "fact_recall")) return "lily";
  return "plain";
}

/** A scallop shell fan in a 100 x 100 box: ribs from the hinge, a little hinge foot. */
function ClamShape({ fill }: { fill: string }) {
  return (
    <g>
      <path d="M 50 90 C 20 88, 4 62, 8 40 C 12 18, 32 6, 50 6 C 68 6, 88 18, 92 40 C 96 62, 80 88, 50 90 Z" fill={fill} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <g stroke={INK} strokeWidth={2.2} strokeLinecap="round" opacity={0.35} fill="none">
        {[-38, -19, 19, 38].map((dx) => (
          <path key={dx} d={`M 50 86 Q ${50 + dx * 0.55} 52 ${50 + dx} 14`} />
        ))}
      </g>
      <path d="M 38 88 h 24 l -4 8 h -16 Z" fill={PALETTE.peach} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

/** A soap-clear bubble in a 100 x 100 box: a pale sea tint, a bright rim and a curved gleam. */
function BubbleShape({ fill }: { fill: string }) {
  return (
    <g>
      <circle cx={50} cy={50} r={44} fill={fill} fillOpacity={0.85} stroke={PALETTE.teal} strokeWidth={4} />
      <path d="M 24 40 A 28 28 0 0 1 44 20" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.9} />
      <circle cx={70} cy={72} r={4} fill="#FFFFFF" opacity={0.8} />
    </g>
  );
}

/** A lily pad in a 100 x 100 box: a round leaf with its notch and veins. */
function LilyShape({ fill }: { fill: string }) {
  return (
    <g>
      <path d="M 50 50 L 62 8 A 44 44 0 1 1 38 8 Z" fill={fill} stroke={PALETTE.canopy} strokeWidth={4} strokeLinejoin="round" />
      <g stroke={PALETTE.canopy} strokeWidth={2} opacity={0.45} strokeLinecap="round">
        <line x1={50} y1={50} x2={18} y2={70} />
        <line x1={50} y1={50} x2={82} y2={70} />
        <line x1={50} y1={50} x2={50} y2={92} />
      </g>
    </g>
  );
}

/** A halved coconut in a 100 x 100 box: the brown husk round a pale flesh, for Zen's numbers. */
function CoconutShape({ lit }: { lit: boolean }) {
  return (
    <g>
      <circle cx={50} cy={50} r={45} fill={PALETTE.bark} stroke={INK} strokeWidth={4} />
      <circle cx={50} cy={50} r={34} fill={lit ? PALETTE.lemon : "#FFF8E7"} stroke="#5A3A20" strokeWidth={3} />
      <path d="M 26 38 A 26 26 0 0 1 42 22" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

/** A smooth sunny stone in a 100 x 100 box, for Sage's number cards at Jaguar Rocks. */
function StoneShape({ lit }: { lit: boolean }) {
  return (
    <g>
      <path d="M 14 34 C 18 12, 52 4, 78 12 C 96 20, 98 52, 90 72 C 82 92, 46 98, 24 88 C 6 78, 8 52, 14 34 Z" fill={lit ? PALETTE.golden : "#E3D3B4"} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 26 26 C 36 18, 52 16, 62 18" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.75} />
      <g fill="#8A6A3E" opacity={0.35}>
        <circle cx={76} cy={70} r={5} />
        <circle cx={66} cy={80} r={3.5} />
        <circle cx={82} cy={58} r={3} />
      </g>
    </g>
  );
}

/** A look's bare shape in a 100 x 100 box, for drawing inside another SVG (the counting picture). */
export function NumberShapeArt({ look, lit = false }: { look: Exclude<NumberLook, "plain">; lit?: boolean }) {
  if (look === "clam") return <ClamShape fill={lit ? PALETTE.golden : PALETTE.coral} />;
  if (look === "bubble") return <BubbleShape fill={lit ? PALETTE.lemon : PALETTE.aqua} />;
  if (look === "coconut") return <CoconutShape lit={lit} />;
  if (look === "stone") return <StoneShape lit={lit} />;
  return <LilyShape fill={lit ? PALETTE.lemon : PALETTE.mint} />;
}

/**
 * The themed shape behind a numeral, filling its box. Inputs: the look and whether it is the lit (chosen or
 * filled) state. Returns an aria-hidden SVG, or null for `plain`.
 */
export function NumberShape({ look, lit = false }: { look: NumberLook; lit?: boolean }) {
  if (look === "plain") return null;
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
      <NumberShapeArt look={look} lit={lit} />
    </svg>
  );
}

/** A white halo so an ink numeral reads on any shape (colour is never the only cue: the numeral carries the value). */
export const NUMERAL_HALO = "0 0 3px #FFFFFF, 0 0 3px #FFFFFF, 0 0 2px #FFFFFF";

/**
 * The same shapes for a stop on a board drawn in scene coordinates (the reef's sandbar): a clam at Shell Beach,
 * a bubble in Kelp Forest. Inputs: centre, radius, the look and whether the stop is lit. aria-hidden by the Stage.
 */
export function NumberStop({ x, y, r, look, lit }: { x: number; y: number; r: number; look: NumberLook; lit: boolean }) {
  return (
    <g transform={`translate(${x - r} ${y - r}) scale(${(2 * r) / 100})`}>
      {look !== "plain" && <NumberShapeArt look={look} lit={lit} />}
    </g>
  );
}
