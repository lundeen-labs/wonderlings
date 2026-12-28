/**
 * A land's signpost plaques (design: `docs/product/world-design.md` §4, "A land's own map"): one
 * high-contrast directional trail signpost per path that leaves the land, anchored cleanly along the
 * map edge it points toward (north/rocket at the top, east on the right, south/return at the bottom,
 * west on the left, diagonals in their corners). Each plaque pairs a bold directional arrow medallion
 * in the destination subject's Okabe-Ito color with the neighbour's host face, readable land name,
 * and subject icon. Arrows sharing an edge stack cleanly; keyboard focus runs clockwise from north.
 *
 * Tapping a signpost has the host name the neighbour and its subject ("This way to Word Waterfall, for
 * reading!") and then hands the destination to the shell, which plays the trip.
 *
 * The signposts sit in a pass-through layer above foreground foliage (`z-30`) so they are always
 * visible and tappable without blocking stations underneath.
 */

import type { CSSProperties } from "react";
import { speakText } from "../audio/narration";
import { type Direction, type Signpost, SUBJECT_LOOK } from "./graph";
import { HostFace, SubjectIcon } from "./pieces";
import { hostVoice, mapLand, shownSignposts, signpostLabel, signpostLine, storyLand } from "./state";

/** The map edges a signpost can stand on. */
export type Edge = "top" | "topRight" | "right" | "bottom" | "bottomLeft" | "left";

/** Which edge each direction's signpost stands on. */
export const EDGE_OF: Record<Direction, Edge> = {
  up: "top", // the rocket pad, top centre
  north: "top", // top centre
  "north-east": "topRight", // the top-right corner
  east: "right", // the right edge, half way down
  south: "bottom", // bottom centre
  down: "bottom", // the way back down from space, bottom centre
  "south-west": "bottomLeft", // the bottom-left corner
  west: "left", // the left edge, half way down
};

/** The edges in clockwise order from the top, which is also the keyboard focus order. */
const EDGE_ORDER: readonly Edge[] = ["top", "topRight", "right", "bottom", "bottomLeft", "left"];

/** Where each edge's group of signposts sits in the layer, and which way the group stacks. */
const EDGE_CLASS: Record<Edge, string> = {
  top: "top-0 left-1/2 -translate-x-1/2 flex-row",
  topRight: "top-0 right-0 flex-row",
  right: "right-0 top-1/2 -translate-y-1/2 flex-col",
  bottom: "bottom-0 left-1/2 -translate-x-1/2 flex-row",
  bottomLeft: "bottom-0 left-0 flex-row",
  left: "left-0 top-1/2 -translate-y-1/2 flex-col",
};

/** How far each direction's arrow is turned from pointing right (east), in degrees. */
const TURN: Record<Direction, number> = {
  east: 0,
  "south-west": 135,
  south: 90,
  down: 90,
  west: 180,
  north: -90,
  up: -90,
  "north-east": -45,
};

/** Full desktop signpost plaque width estimate for edge gutters and header clearing (CSS px; fits longest name "Wonderlings Jungle"). */
export const SIGNPOST_W = 224;
/** Full desktop signpost plaque height (CSS px). */
export const SIGNPOST_H = 60;
/** Compact portrait side signpost width (CSS px). */
export const SIGNPOST_COMPACT_W = 84;

/** Crisp bold directional arrow medallion in the destination subject's Okabe-Ito color. */
function ArrowMedallion({ dir, color, size }: { dir: Direction; color: string; size: number }) {
  const iconSize = Math.round(size * 0.72);
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full border-2 border-jg-ink"
      style={{ width: size, height: size, background: color, boxShadow: "inset 0 -2px 0 rgba(43,35,64,0.22)" }}
    >
      <svg aria-hidden="true" focusable="false" width={iconSize} height={iconSize} viewBox="0 0 28 28" className="block">
        {dir === "up" && (
          <path d="M5 23 Q14 27 23 23" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" opacity={0.9} />
        )}
        <g transform={`rotate(${TURN[dir]} 14 14)`}>
          <path
            d="M4 14 H21 M14 6 L22 14 L14 22"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={3.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </span>
  );
}

export interface SignpostsProps {
  /** The land whose map the signposts stand on. */
  landId: string;
  /** Take the path: called with the destination land id after the host has started speaking. */
  onGo: (to: string) => void;
  /** Speak the host's line when a signpost is tapped. */
  audioEnabled?: boolean;
  /** Use compact stacked plaques on narrow side edges and sleek horizontal pills on top/bottom. */
  compact?: boolean;
  /** Extra offsets for an edge's group (to clear a title, a sound button or a button bar). */
  edgeStyle?: Partial<Record<Edge, CSSProperties>>;
  /** Render signposts along map edges (desktop) or as a compact docked horizontal strip (phones). */
  layout?: "edges" | "strip";
  calm?: boolean;
  reducedMotion?: boolean;
}

/**
 * One high-visibility directional trail signpost button showing a bold arrow medallion,
 * the neighbour's host face, readable destination land name, and subject icon.
 */
function Arrow({
  from,
  sign,
  onTap,
  calm,
  reducedMotion,
  compact,
  edge,
}: {
  from: string;
  sign: Signpost;
  onTap: () => void;
  calm: boolean;
  reducedMotion: boolean;
  compact: boolean;
  edge: Edge;
}) {
  const dest = mapLand(sign.to);
  const name = storyLand(sign.to).name;
  const color = SUBJECT_LOOK[dest.subject].colour;
  const stacked = compact && (edge === "left" || edge === "right");
  const arrowOnRight = !stacked && (sign.dir === "east" || sign.dir === "north-east");
  const arrowFirst = stacked || !arrowOnRight;

  const badge = <ArrowMedallion dir={sign.dir} color={color} size={stacked ? 28 : compact ? 30 : 38} />;
  const face = <HostFace name={dest.host.name} sprite={dest.host.sprite} size={stacked ? 28 : compact ? 26 : 36} calm={calm} reducedMotion={reducedMotion} />;

  return (
    <button
      type="button"
      data-testid={`signpost-${sign.to}`}
      data-dir={sign.dir}
      data-from={from}
      data-wiggle=""
      aria-label={signpostLabel(sign)}
      title={sign.what}
      onClick={onTap}
      className={`pointer-events-auto relative flex shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-white/95 text-jg-ink backdrop-blur-sm ${
        stacked ? "flex-col gap-0.5 px-1 py-1.5 text-center" : "flex-row gap-2 px-2.5 py-1.5 text-left"
      }`}
      style={
        stacked
          ? { width: 82, minHeight: 82, boxShadow: "0 4px 0 rgba(43,35,64,0.45)" }
          : compact
            ? { minHeight: 52, minWidth: 132, boxShadow: "0 4px 0 rgba(43,35,64,0.45)" }
            : { minHeight: SIGNPOST_H, minWidth: 168, boxShadow: "0 4px 0 rgba(43,35,64,0.45)" }
      }
    >
      {arrowFirst && badge}
      {stacked ? (
        <>
          <span className="flex items-center justify-center gap-0.5">
            {face}
            <SubjectIcon subject={dest.subject} size={14} />
          </span>
          <span className="block w-full font-black text-jg-ink" style={{ fontSize: 11, lineHeight: 1.1 }}>
            {name}
          </span>
        </>
      ) : (
        <span className="flex min-w-0 items-center gap-1.5">
          {face}
          <span className="flex min-w-0 flex-col">
            <span className="whitespace-nowrap font-black text-jg-ink" style={{ fontSize: compact ? 13 : 15, lineHeight: 1.1 }}>
              {name}
            </span>
            <span className="mt-0.5 flex items-center gap-1">
              <SubjectIcon subject={dest.subject} size={compact ? 14 : 16} />
              <span className="font-bold uppercase tracking-wide" style={{ fontSize: 10, color }}>
                {SUBJECT_LOOK[dest.subject].word}
              </span>
            </span>
          </span>
        </span>
      )}
      {!arrowFirst && badge}
    </button>
  );
}

function StripSign({ from, sign, onTap, calm, reducedMotion }: { from: string; sign: Signpost; onTap: () => void; calm: boolean; reducedMotion: boolean }) {
  const dest = mapLand(sign.to);
  const name = storyLand(sign.to).name;
  const color = SUBJECT_LOOK[dest.subject].colour;
  return (
    <button
      type="button"
      data-testid={`signpost-${sign.to}`}
      data-dir={sign.dir}
      data-from={from}
      data-wiggle=""
      aria-label={signpostLabel(sign)}
      title={sign.what}
      onClick={onTap}
      className="pointer-events-auto flex min-w-0 flex-1 max-w-[200px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-jg-ink bg-white/95 px-1 py-1 text-center text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.35)] backdrop-blur-sm min-[480px]:flex-row min-[480px]:gap-1.5 min-[480px]:px-2 min-[480px]:text-left short:py-0.5"
    >
      <span className="flex shrink-0 items-center gap-0.5">
        <ArrowMedallion dir={sign.dir} color={color} size={20} />
        <HostFace name={dest.host.name} sprite={dest.host.sprite} size={18} calm={calm} reducedMotion={reducedMotion} />
      </span>
      <span className="line-clamp-2 min-w-0 text-[10px] font-black leading-[1.05] text-jg-ink min-[480px]:text-[11px]">{name}</span>
    </button>
  );
}

/**
 * Every signpost plaque of one land, grouped by edge on desktop or docked as a compact travel strip on phones.
 */
export function Signposts({ landId, onGo, audioEnabled = false, compact = false, edgeStyle, layout = "edges", calm = false, reducedMotion = false }: SignpostsProps) {
  const signs = shownSignposts(landId);
  const take = (sign: Signpost) => {
    if (audioEnabled) void speakText(signpostLine(sign.to), hostVoice(landId));
    onGo(sign.to);
  };
  if (layout === "strip") {
    return (
      <nav aria-label="Nearby lands" data-testid="signposts" data-land={landId} data-layout="strip" className="relative z-30 flex w-full shrink-0 items-stretch justify-center gap-1.5 px-2 py-1 short:py-0.5">
        {signs.map((sign) => (
          <StripSign key={sign.to} from={landId} sign={sign} onTap={() => take(sign)} calm={calm} reducedMotion={reducedMotion} />
        ))}
      </nav>
    );
  }
  return (
    <div data-testid="signposts" data-land={landId} className="pointer-events-none absolute inset-0 z-30">
      {EDGE_ORDER.map((edge) => {
        const here = signs.filter((s) => EDGE_OF[s.dir] === edge);
        if (here.length === 0) return null;
        return (
          <div key={edge} data-edge={edge} className={`absolute flex gap-2 ${EDGE_CLASS[edge]}`} style={edgeStyle?.[edge]}>
            {here.map((sign) => (
              <Arrow
                key={sign.to}
                from={landId}
                sign={sign}
                onTap={() => take(sign)}
                calm={calm}
                reducedMotion={reducedMotion}
                compact={compact}
                edge={edge}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Which edges of a land's map carry signposts, so a page can keep its own content clear of them. */
export function edgesWithArrows(landId: string): Set<Edge> {
  return new Set(shownSignposts(landId).map((s) => EDGE_OF[s.dir]));
}
