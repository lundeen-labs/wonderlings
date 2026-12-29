/**
 * The World map (design: `docs/product/world-design.md` §4, "The World map (overview)"): the top screen,
 * one tap from anywhere. One painted continent of 14 lands on the grid of `WORLD_LANDS`; held sideways it
 * is 5 columns by 3 rows with Starlit Space in a starry band above Sky Isles, held upright the grid is
 * turned (columns become rows) so it fits a phone. Dotted trails join the lands along `WORLD_PATHS`.
 *
 * Each land is one button: its painting, its name, its subject's icon, its host's face, and one dot per
 * area (a ring, a half ring or a star), with no numerals anywhere; a screen reader hears the counts in
 * words. The land the child is in wears a thick orange ring ("You are here." for a screen reader). Newton lives
 * only in his own land, the Jungle, whose tile shows his face like every other host's (Tyler, 2026-11-03). A land with nothing to play yet is muted and carries a
 * paintbrush, and is still tappable.
 */

import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { speakText } from "../audio/narration";
import { useMediaQuery, useShortScreen } from "../game/viewport";
import { LAND_GRADE_BANDS } from "../story/gradeCatalog";
import type { StoryState } from "../story/progress";
import { WORLD_PATHS, WORLD_TITLE, type WorldLand } from "./graph";
import { AreaDot, BiomePainting, HostFace, OKABE_ITO, PaintbrushMark, SubjectIcon, tint } from "./pieces";
import { landDots, landIsBuilt, landIsShown, landLabel, shownLands, type SkillProgress, storyLand, WORLD_HELLO } from "./state";

/** Compact grade-band badge for land tiles ("Grade 1" -> "G1", "Grade 3–4" -> "G3–4", "PK–K" -> "PK–K"). */
function compactGradeBand(band: string): string {
  return band.replace(/^Grade\s+/i, "G");
}

export interface WorldViewProps {
  /** Where the child is in the story (which areas are helped). */
  story: StoryState;
  /** The child's mastery rows (which skills have been practised). */
  mastery: SkillProgress;
  /** The land the child is in: its tile wears the you-are-here ring. */
  currentLandId: string;
  /** Open a land's page (or, for the Jungle, its journey map). */
  onOpenLand: (landId: string) => void;
  /** Speak Newton's hello when the map opens. */
  audioEnabled?: boolean;
  calmMode?: boolean;
}

/** The grid's shape: how many land columns there are held sideways, and how deep the starry band is next to a land row. */
const COLS = 5; // west to east, held sideways
const BAND = 0.8; // the starry band is 80% as deep as a land row (deep enough for the 56 px sound button beside it)

/** Column and row weights (the band's track is thinner held sideways), for the grid and for the trails' coordinates. */
interface Tracks {
  /** Each column's share of the width. */
  cols: number[];
  /** Each row's share of the height. */
  rows: number[];
}

/**
 * The tracks for each way the phone is held. Input: whether it is upright. Returns the column and row
 * weights: sideways the band is the first row, upright the grid is turned so the band is the first column.
 */
function tracksFor(upright: boolean): Tracks {
  const band = [upright ? 1 : BAND, 1, 1, 1]; // the band, then three land rows (upright the band is a full column, so Starlit Space has room)
  const across = Array.from({ length: COLS }, () => 1); // five equal land columns
  return upright ? { cols: band, rows: across } : { cols: across, rows: band }; // turned when upright
}

/** A land's track position: column and row indexes from 0. Inputs: the land and whether the phone is upright. */
function cellOf(land: WorldLand, upright: boolean): { x: number; y: number } {
  return upright ? { x: land.row, y: land.col - 1 } : { x: land.col - 1, y: land.row }; // turned: rows become columns
}

/** The centre of a track, in track units. Inputs: the weights and the track index. */
function centreOf(weights: readonly number[], i: number): number {
  return weights.slice(0, i).reduce((a, b) => a + b, 0) + weights[i] / 2; // the tracks before it plus half of it
}

/** The sum of a list of weights. */
function total(weights: readonly number[]): number {
  return weights.reduce((a, b) => a + b, 0); // every weight added up
}

/**
 * One land on the map. Inputs: the land, its dots, the drawn size of a cell, whether the child is in it, calm
 * mode and the tap handler. Returns the land's button.
 */
function LandTile({
  land,
  dots,
  cell,
  here,
  calm,
  onOpen,
  style,
}: {
  land: WorldLand;
  dots: ReturnType<typeof landDots>;
  cell: { w: number; h: number };
  here: boolean;
  calm: boolean;
  onOpen: () => void;
  style: CSSProperties;
}) {
  const built = landIsBuilt(land.id); // something here can be played
  const name = storyLand(land.id).name; // the land's name
  const gradeBand = compactGradeBand(LAND_GRADE_BANDS[land.id] ?? storyLand(land.id).gradeBand);
  const wide = cell.w > cell.h * 1.4; // a wide, short tile (a sideways phone): the name stays on one line
  const face = Math.round(Math.max(16, Math.min(30, cell.h * 0.24, cell.w * 0.3))); // the host's face: about a quarter of the cell's height, never too wide for a narrow cell
  const icon = Math.round(face * 0.7); // the subject icon, a little smaller than the face
  const room = cell.w - 34; // the strip's inner width: the cell less the grid gap, border, padding and strip padding
  const slots = (dots.length + (built ? 0 : 1.5)) * 1.25; // the dots (plus the paintbrush) with their gaps, in dot widths
  const share = wide ? room - face - icon - 16 : room; // wide: the dots share the strip's one row with the face and icon; tall: they get a row of their own
  const dot = Math.max(7, Math.min(12, Math.floor(share / slots))); // one area dot: as big as fits, 7 to 12 px
  const font = Math.max(11, Math.min(15, Math.round(cell.w / 11.5))); // the name's size, sized to the cell's width (11 px on the smallest phones)
  const badgeFont = Math.max(8, Math.min(10, font - 3));
  const longestWord = Math.max(...name.split(/\s+/).map((w) => w.length));
  // Keep every single word unclipped inside narrow portrait tiles and keep wide landscape tiles on one line.
  const fitted = wide
    ? Math.max(9, Math.min(font, Math.floor((cell.w - 16) / (0.6 * name.length))))
    : Math.max(8, Math.min(font, Math.floor((cell.w - 18) / (0.62 * longestWord))));
  return (
    <button
      type="button"
      data-testid={`land-${land.id}`}
      data-built={built ? "true" : "false"}
      data-here={here ? "true" : "false"}
      data-wiggle=""
      aria-label={`${landLabel(land.id, dots)}${here ? " You are here." : ""}`} // counts in words, e.g. "Four places, one helped"
      onClick={onOpen} // open the land
      className="relative flex min-h-0 min-w-0 cursor-pointer flex-col items-stretch overflow-hidden rounded-2xl border-[3px] border-jg-ink bg-white p-1 text-jg-ink shadow-[0_3px_0_rgba(43,35,64,0.35)]"
      style={here ? { ...style, ...HERE_RING } : style} // the land's cell on the grid; the child's land wears the you-are-here ring
    >
      <BiomePainting landId={land.id} muted={!built} /> {/* the land's small painted scene, over a white card so trails never show through */}
      <span className="relative flex min-h-0 min-w-0 flex-1 flex-col items-stretch justify-between gap-0.5">
        {/* The land's name and compact grade-band pill on a see-through strip. */}
        <span className="flex shrink-0 flex-wrap items-center justify-center gap-0.5">
          <span className={`break-words rounded-lg bg-white/80 px-1 text-center font-black leading-tight ${wide ? "whitespace-nowrap" : ""}`} style={{ fontSize: fitted }}>
            {name} {/* e.g. Coral Reef; one line in a wide tile */}
          </span>
          <span
            data-testid={`grade-band-${land.id}`}
            aria-hidden="true"
            className="shrink-0 rounded-full border border-jg-ink/60 bg-white/95 px-1 font-black leading-tight text-jg-ink"
            style={{ fontSize: badgeFont }}
          >
            {gradeBand}
          </span>
        </span>
        {/* The host's face, the subject's icon, and one dot per area (after a paintbrush while being painted), on a see-through strip. */}
        <span className="flex shrink-0 flex-wrap items-center justify-center gap-x-0.5 gap-y-0.5 rounded-lg bg-white/80 px-1 py-0.5">
          <HostFace name={land.host.name} sprite={land.host.sprite} size={face} calm={calm} reducedMotion /> {/* the host, standing still */}
          <SubjectIcon subject={land.subject} size={icon} /> {/* the subject's picture; its word is in the label */}
          <span className="inline-flex items-center gap-0.5">
            {!built && <PaintbrushMark size={dot + 4} />} {/* being painted: a paintbrush beside the dots, never a lock */}
            <span data-testid={`dots-${land.id}`} className="inline-flex items-center gap-0.5">
              {dots.map((d, i) => (
                <AreaDot key={`${land.id}-${i}`} state={d} size={dot} /> // one dot per area: ring, half ring or star
              ))}
            </span>
          </span>
        </span>
      </span>
    </button>
  );
}

/** The you-are-here ring on the child's land: a thick Okabe-Ito orange outline just outside the tile's border (its thickness, not only its colour, marks it). */
const HERE_RING: CSSProperties = { outline: "5px solid #E69F00", outlineOffset: "2px" };

/**
 * The World map described at the top of this file. Inputs: see `WorldViewProps`. Returns the map,
 * which fills the screen frame it is placed in. Speaks Newton's hello once when audio is on.
 */
export default function WorldView({ story, mastery, currentLandId, onOpenLand, audioEnabled = false, calmMode = false }: WorldViewProps) {
  const upright = useMediaQuery("(orientation: portrait)"); // an upright phone turns the grid
  const shortScreen = useShortScreen();
  const stackedHeader = upright || shortScreen;
  const tracks = useMemo(() => tracksFor(upright), [upright]); // column and row weights for this way up
  const lands = shownLands(); // the lands on the map
  const gridRef = useRef<HTMLDivElement | null>(null); // the grid's box, measured for sizing
  const [box, setBox] = useState({ w: 800, h: 400 }); // its size in CSS px (a fallback until measured)

  useLayoutEffect(() => {
    const el = gridRef.current; // the grid
    if (!el) return; // not mounted
    const measure = () => setBox({ w: el.clientWidth || 800, h: el.clientHeight || 400 }); // read its size
    measure(); // once now
    if (typeof ResizeObserver === "undefined") return; // a test DOM without observers
    const ro = new ResizeObserver(measure); // and on rotation or resize
    ro.observe(el); // watch the grid
    return () => ro.disconnect(); // stop watching when it goes
  }, []);

  useEffect(() => {
    if (audioEnabled) void speakText(WORLD_HELLO, "newton"); // Newton says hello once
  }, [audioEnabled]);

  const cell = { w: box.w / total(tracks.cols), h: box.h / total(tracks.rows) }; // the size of one weight unit of the grid, in CSS px
  const bandStyle: CSSProperties = upright
    ? { left: 0, top: 0, bottom: 0, width: `${(1 / total(tracks.cols)) * 100}%` } // upright: matches the full Starlit Space column track
    : { left: 0, right: 0, top: 0, height: `${(BAND / total(tracks.rows)) * 100}%` }; // sideways: the band is the first row
  const width = total(tracks.cols); // the trails' drawing width, in track units
  const height = total(tracks.rows); // the trails' drawing height, in track units

  return (
    <section data-testid="world-view" data-layout={upright ? "portrait" : "landscape"} aria-labelledby="world-title" className="relative flex min-h-0 flex-1 flex-col">
      {/* The title, small and see-through, so the map fills the screen. Upright it has its own row; sideways it floats over the starry band. */}
      <header className={`z-30 flex w-fit max-w-[calc(100%-76px)] items-center ${stackedHeader ? "mb-1 shrink-0 min-h-[64px] short:min-h-[44px]" : "pointer-events-none absolute top-0 left-0"}`}>
        <h1 id="world-title" className="m-0 rounded-2xl border-2 border-jg-ink/50 bg-white/80 px-3 py-1 text-lg font-black leading-tight text-jg-ink short:px-2 short:py-0.5 short:text-sm">
          {WORLD_TITLE} {/* "The Wonderlings World" (one constant, world-design §7.7) */}
        </h1>
      </header>
      <div ref={gridRef} data-testid="world-grid" className="relative min-h-0 flex-1">
        {/* The starry band Starlit Space floats in. */}
        <div aria-hidden="true" data-testid="starry-band" className="absolute overflow-hidden rounded-2xl" style={{ ...bandStyle, background: `radial-gradient(circle at 30% 40%, ${tint(OKABE_ITO.purple, 0.2)}, ${OKABE_ITO.blue} 70%)` }}>
          {[8, 22, 37, 55, 71, 88, 15, 64, 93].map((pos, i) => {
            const cross = i % 2 ? 26 : 68;
            return (
              <span
                key={pos}
                className="absolute block h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: `${upright ? cross : pos}%`,
                  top: `${upright ? pos : cross}%`,
                  backgroundColor: OKABE_ITO.yellow,
                }}
              />
            );
          })}
        </div>
        {/* The dotted trails between land centres, drawn from the same 19 paths as the signposts. */}
        <svg aria-hidden="true" data-testid="world-trails" className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          {WORLD_PATHS.filter((p) => landIsShown(p.from) && landIsShown(p.to)).map((p) => {
            const a = cellOf(lands.find((l) => l.id === p.from) as WorldLand, upright); // one end's cell
            const b = cellOf(lands.find((l) => l.id === p.to) as WorldLand, upright); // the other end's cell
            return (
              <line
                key={`${p.from}-${p.to}`}
                data-path={`${p.from}-${p.to}`}
                x1={centreOf(tracks.cols, a.x)} // from the first land's centre
                y1={centreOf(tracks.rows, a.y)}
                x2={centreOf(tracks.cols, b.x)} // to the second land's centre
                y2={centreOf(tracks.rows, b.y)}
                stroke={tint(OKABE_ITO.orange, 0.15)} // a sandy trail
                strokeWidth={5}
                strokeDasharray="2 7" // dotted
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke" // the same thickness however the map is stretched
              />
            );
          })}
        </svg>
        {/* The lands, each in its cell of the grid. */}
        <div
          className="absolute inset-0 grid gap-2 short:gap-1.5"
          style={{ gridTemplateColumns: tracks.cols.map((w) => `${w}fr`).join(" "), gridTemplateRows: tracks.rows.map((w) => `${w}fr`).join(" ") }} // the weighted tracks
        >
          {lands.map((land) => {
            const at = cellOf(land, upright); // its cell
            return (
              <LandTile
                key={land.id}
                land={land}
                dots={landDots(land.id, story, mastery)}
                cell={{ w: cell.w * tracks.cols[at.x], h: cell.h * tracks.rows[at.y] }} // this tile's own size (the band's track is thinner)
                here={land.id === currentLandId}
                calm={calmMode}
                onOpen={() => onOpenLand(land.id)} // open this land
                style={{ gridColumn: at.x + 1, gridRow: at.y + 1 }} // its place on the grid (CSS counts from 1)
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
