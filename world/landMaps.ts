/**
 * Each land's painted adventure map (beyond the Jungle, whose map is `worldmap/journey.ts`): the chosen painting and,
 * for each of the land's places, the spot painted for its guide to stand on. The numbers live in `land-maps.json`,
 * which the art pipeline (`scripts/sprites/pack.py land`) reads too, so the motion mask keeps every stage still.
 * A land without an entry has no painting yet and its page shows its areas as cards.
 */

import { coverRect } from "../game/environment/LivingPainting";
import { BANNER_PX, fitBox, type MapFrame, type PaintRect, type Point } from "../worldmap/journey";
import maps from "./land-maps.json";

/** One land's map: its painting's size in pixels and each place's stage on it. */
export interface LandMap {
  /** The land this map belongs to. */
  landId: string;
  /** The painting's width in pixels. */
  width: number;
  /** The painting's height in pixels. */
  height: number;
  /** For each place id, where its guide's feet rest on the painting, in painting pixels. */
  stages: Record<string, Point>;
}

/** A guide's height as a share of the painting's width (the Jungle's wide map uses 0.1). */
export const LAND_GUIDE_SHARE = 0.09;

/** Screen room a land's map keeps clear on each side, in CSS px (header and host above, signposts at the edges). */
export interface LandInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * The map of one land, or null when it has no painting yet. Input: the land's id. Returns its painting's size and
 * stages, read from `land-maps.json` (the JSON's `_doc` key is skipped by never being a land id).
 */
/** Solid-ground offsets ported from Godot `land_scene.gd` `NUDGE` (kept out of `land-maps.json` so Godot does not double-apply). */
const LAND_GROUND_NUDGE: Readonly<Record<string, Point>> = {
  picture_match_market: { x: -66, y: 0 },
  oasis: { x: 45, y: 40 },
  weather_tower: { x: 100, y: 158 },
  star_bridge: { x: -45, y: -72 },
  planet_parade: { x: 6, y: -18 },
  comet_slide: { x: 0, y: -20 },
  igloo_village: { x: -34, y: -20 },
  water_map_bay: { x: -115, y: -4 },
  waterhole: { x: 30, y: 40 },
  sight_word_stones: { x: 78, y: -20 },
  kelp_forest: { x: 0, y: -24 },
  moon_garden: { x: 0, y: 16 },
  tile_workshop: { x: 0, y: -26 },
  word_ladder: { x: -40, y: 6 },
  glow_cave: { x: 0, y: -14 },
  cactus_garden: { x: -10, y: -16 },
  dune_ridge: { x: 10, y: -16 },
  acacia_shade: { x: 0, y: -14 },
  baobab_bridge: { x: 8, y: -14 },
  termite_towers: { x: 0, y: -16 },
  sound_pools: { x: 0, y: -14 },
  puffin_cliffs: { x: 10, y: -14 },
};

export function landMap(landId: string): LandMap | null {
  const entry = (maps as Record<string, unknown>)[landId]; // this land's row, if it has one
  if (landId.startsWith("_") || !entry || typeof entry !== "object") return null; // no painting yet
  const m = entry as { width: number; height: number; stages: Record<string, Point> }; // the row's shape (land-maps.json)
  const stages: Record<string, Point> = {};
  for (const [placeId, pt] of Object.entries(m.stages)) {
    const nudge = LAND_GROUND_NUDGE[placeId];
    stages[placeId] = nudge ? { x: pt.x + nudge.x, y: pt.y + nudge.y } : pt;
  }
  return { landId, width: m.width, height: m.height, stages }; // the map
}

/** The URL of a land's painting (packed by `pack.py land`). */
export function landMapUrl(landId: string): string {
  return `${import.meta.env.BASE_URL}sprites/lands/${landId}/map.webp`; // public/sprites/lands/<land>/map.webp
}

/** The URL of a land's motion mask (red water ripples, green leaves sway, stages held still). */
export function landMaskUrl(landId: string): string {
  return `${import.meta.env.BASE_URL}sprites/lands/${landId}/mask_map.webp`; // public/sprites/lands/<land>/mask_map.webp
}

/**
 * Where a land's painting goes on screen so every guide, its stage and the card over its head fit between the insets,
 * as large as possible. Inputs: the map, the screen box's size in CSS px and the insets. Returns the painting's
 * rectangle in CSS px of that box (the painting continues past it as its mirror image, so nothing is left blank).
 */
export function landPlacement(map: LandMap, viewW: number, viewH: number, insets: LandInsets, bannerPx = BANNER_PX): PaintRect {
  const guide = LAND_GUIDE_SHARE * map.width; // a guide's height in painting pixels
  const pts = Object.values(map.stages); // every stage
  const box = {
    x0: Math.min(...pts.map((p) => p.x)) - guide * 0.6, // room for the leftmost guide's body and card
    x1: Math.max(...pts.map((p) => p.x)) + guide * 0.6, // and the rightmost
    y0: Math.min(...pts.map((p) => p.y)) - guide, // the highest guide's head
    y1: Math.max(...pts.map((p) => p.y)) + guide * 0.15, // the lowest guide's feet and shadow
  };
  const frame: MapFrame = { top: insets.top, bottom: insets.bottom, banner: bannerPx }; // the card over the highest guide gets its own room
  const innerW = Math.max(1, viewW - insets.left - insets.right); // width between the side insets
  const r = fitBox(box, map.width, map.height, innerW, viewH, frame); // placed in that width
  return { ...r, left: r.left + insets.left }; // shifted past the left inset
}

export interface FitLandOptions {
  top: number;
  bottom: number;
  hasTop?: boolean;
  hasTopRight?: boolean;
  hasBottom?: boolean;
  hasBottomLeft?: boolean;
  headerWidth?: number;
  hasLeft: boolean;
  hasRight: boolean;
  sideGutter: number;
  signpostHeight: number;
}

type BoxRect = readonly [number, number, number, number];

function overlapsRect(a: BoxRect, b: BoxRect): boolean {
  return !(a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3]);
}

function stationRect(p: Point, r: PaintRect, mapWidth: number): BoxRect {
  const scale = r.width / mapWidth;
  const guidePx = Math.max(48, Math.round(r.width * LAND_GUIDE_SHARE));
  const sx = r.left + p.x * scale;
  const sy = r.top + p.y * scale;
  return [sx - guidePx * 0.6, sy - guidePx, sx + guidePx * 0.6, sy + guidePx * 0.15];
}

function pillRect(p: Point, r: PaintRect, mapWidth: number): BoxRect {
  const scale = r.width / mapWidth;
  const guidePx = Math.max(48, Math.round(r.width * LAND_GUIDE_SHARE));
  const sx = r.left + p.x * scale;
  const sy = r.top + p.y * scale;
  const width = Math.max(guidePx * 1.2, 216);
  // Mirror LandStation's inward edge anchoring (`< 20%` left-anchored, `> 80%` right-anchored).
  if (p.x < mapWidth * 0.2) {
    const left = sx - guidePx * 0.5 - 6;
    return [left, sy - guidePx - BANNER_PX, left + width, sy - guidePx];
  }
  if (p.x > mapWidth * 0.8) {
    const right = sx + guidePx * 0.5 + 6;
    return [right - width, sy - guidePx - BANNER_PX, right, sy - guidePx];
  }
  return [sx - width / 2, sy - guidePx - BANNER_PX, sx + width / 2, sy - guidePx];
}

/**
 * Full-bleed-first, band-aware placement for a painted land map: uses `coverRect` directly whenever
 * every stage guide and its floating topic pill stay inside the viewport and clear of active chrome
 * (zero out-of-bounds margins); otherwise falls back to a slim 16 px side margin expanding only when
 * a station guide or pill intersects an active mid-vertical signpost band.
 */
export function fitLandPlacement(map: LandMap, viewW: number, viewH: number, opts: FitLandOptions): PaintRect {
  const bandHalf = opts.signpostHeight / 2 + 6;
  const bandTop = viewH / 2 - bandHalf;
  const bandBottom = viewH / 2 + bandHalf;
  const pts = Object.values(map.stages);

  const cov = coverRect(map.width / map.height, viewW, viewH);
  const chrome: BoxRect[] = [
    [0, 0, Math.max(120, opts.headerWidth || 280), 64],
    [viewW / 2 - 190, Math.max(64, opts.top - 52), viewW / 2 + 190, opts.top],
  ];
  if (opts.hasTop) chrome.push([viewW / 2 - 120, 0, viewW / 2 + 120, opts.signpostHeight + 12]);
  if (opts.hasTopRight) chrome.push([viewW - 76 - opts.sideGutter, 0, viewW - 76, opts.signpostHeight + 12]);
  if (opts.hasBottom) chrome.push([viewW / 2 - 120, viewH - opts.bottom, viewW / 2 + 120, viewH]);
  if (opts.hasBottomLeft) chrome.push([0, viewH - opts.bottom, opts.sideGutter, viewH]);
  if (opts.hasLeft) chrome.push([0, bandTop, opts.sideGutter, bandBottom]);
  if (opts.hasRight) chrome.push([viewW - opts.sideGutter, bandTop, viewW, bandBottom]);

  const coverFits = pts.every((p) => {
    const body = stationRect(p, cov, map.width);
    const pill = pillRect(p, cov, map.width);
    for (const box of [body, pill]) {
      if (box[0] < 4 || box[1] < 4 || box[2] > viewW - 4 || box[3] > viewH - 4) return false;
      if (chrome.some((cr) => overlapsRect(box, cr))) return false;
    }
    return true;
  });
  if (coverFits) return cov;

  let leftInset = opts.hasLeft ? 16 : 0;
  let rightInset = opts.hasRight ? 16 : 0;

  for (let i = 0; i < 2; i++) {
    const r = landPlacement(map, viewW, viewH, { top: opts.top, bottom: opts.bottom, left: leftInset, right: rightInset });
    let needLeft = false;
    let needRight = false;
    for (const p of pts) {
      const body = stationRect(p, r, map.width);
      const pill = pillRect(p, r, map.width);
      const stTop = Math.min(body[1], pill[1]);
      const stBottom = Math.max(body[3], pill[3]);
      if (stBottom < bandTop || stTop > bandBottom) continue;
      // Fallback gutter expansion tracks the guide body (keeping narrow lands from over-shrinking).
      if (opts.hasLeft && body[0] < opts.sideGutter) needLeft = true;
      if (opts.hasRight && body[2] > viewW - opts.sideGutter) needRight = true;
    }
    const nextLeft = needLeft ? opts.sideGutter : leftInset;
    const nextRight = needRight ? opts.sideGutter : rightInset;
    if (nextLeft === leftInset && nextRight === rightInset) return r;
    leftInset = nextLeft;
    rightInset = nextRight;
  }

  return landPlacement(map, viewW, viewH, { top: opts.top, bottom: opts.bottom, left: leftInset, right: rightInset });
}
