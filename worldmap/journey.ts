/**
 * The jungle journey map's geometry, measured on the painted world map (concept art of 2026-10-17,
 * `public/sprites/jungle/map_<layout>.webp`): one unit is one pixel of the painting. Each place has a
 * STAGE, the spot painted for its guide to stand on (Beaker's wooden platform in the banana grove,
 * Rhythm's giant lily pad, Atlas's grassy ledge, Pixel's mossy rock by the seesaw). Newton the Elephant is
 * not on the painting: he is the Jungle's host, shown beside its name (Tyler, 2026-11-03).
 *
 * Two layouts: a wide painting for tablets and computers, and a tall one for phones.
 */

import type { PaintRect } from "../game/environment/LivingPainting";

export type { PaintRect };

export interface Point {
  x: number;
  y: number;
}

export type JungleZone = "trail" | "canopy";

export const CANOPY_STAGE_IDS = new Set(["jaguar_rocks", "toucan_treetops", "hammock_hollow"]);

export interface JourneyLayout {
  name: "landscape" | "portrait";
  /** Which painting it is drawn on (`public/sprites/jungle/map_<art>_wide.webp`). */
  art: "landscape" | "portrait" | "canopy";
  width: number;
  height: number;
  /**
   * How far the map's image file (`map_<art>_wide.webp`, `scripts/sprites/extend.py`) is painted past
   * this painting on each side, in painting pixels: real jungle, so the map can fill any screen shape.
   */
  artPad: { x: number; y: number };
  /** For each region id, where its guide's feet rest on the painted stage. */
  stages: Record<string, Point>;
  /** A guide's height as a share of the map's width (bigger on the phone map, which is narrower). */
  guideShare: number;
  /** Where the props stand. */
  props: {
    /** Where the locked-station notice sits (the open clearing in the middle of the map). */
    noticeY: number;
  };
}

export const LANDSCAPE: JourneyLayout = {
  name: "landscape",
  art: "landscape",
  artPad: { x: 576, y: 144 },
  width: 1664,
  height: 928,
  stages: {
    number_meadow: { x: 380, y: 708 },
    fact_forest: { x: 440, y: 268 },
    place_valley: { x: 1150, y: 294 },
    balance_bay: { x: 1462, y: 684 },
  },
  guideShare: 0.1,
  props: {
    noticeY: 470,
  },
};

export const PORTRAIT: JourneyLayout = {
  name: "portrait",
  art: "portrait",
  artPad: { x: 176, y: 320 },
  width: 928,
  height: 1664,
  stages: {
    number_meadow: { x: 465, y: 1372 },
    fact_forest: { x: 520, y: 842 },
    place_valley: { x: 390, y: 458 },
    balance_bay: { x: 860, y: 258 },
  },
  guideShare: 0.2,
  props: {
    noticeY: 1200,
  },
};

const CANOPY_STAGES: Record<string, Point> = {
  jaguar_rocks: { x: 465, y: 538 },
  toucan_treetops: { x: 840, y: 248 },
  hammock_hollow: { x: 1212, y: 752 },
};

export const CANOPY_LANDSCAPE: JourneyLayout = {
  name: "landscape",
  art: "canopy",
  artPad: { x: 576, y: 144 },
  width: 1664,
  height: 928,
  stages: CANOPY_STAGES,
  guideShare: 0.11,
  props: {
    noticeY: 470,
  },
};

export const CANOPY_PORTRAIT: JourneyLayout = {
  name: "portrait",
  art: "canopy",
  artPad: { x: 576, y: 144 },
  width: 1664,
  height: 928,
  stages: CANOPY_STAGES,
  guideShare: 0.17,
  props: {
    noticeY: 470,
  },
};

export function journeyLayout(portrait: boolean, zone: JungleZone): JourneyLayout {
  if (zone === "canopy") return portrait ? CANOPY_PORTRAIT : CANOPY_LANDSCAPE;
  return portrait ? PORTRAIT : LANDSCAPE;
}


/**
 * Screen room kept clear for the title (top) and the buttons (bottom). The landscape title is a small
 * corner pill since 2026-10-31, so the top keeps 56 px instead of the 116 px the old centred plaque took.
 */
export const MAP_INSETS = {
  landscape: { top: 56, bottom: 84 }, // corner title pill above, one row of buttons below
  portrait: { top: 142, bottom: 204 }, // upright phone: title + north signpost above, south signpost + nav below
} as const;

/** The height of a station's card (subject and topic, then the place name) above its guide's head. */
export const BANNER_PX = 56;

/** Room the map gives its chrome: header above, buttons below, the banner over the highest guide. */
export interface MapFrame {
  top: number;
  bottom: number;
  banner: number;
}

/**
 * A sideways phone (about 375 px tall): the corner title (about 28 px), the one-row button bar and the
 * two-line topic cards (about 44 px) leave the map about 215 px of height instead of 179 with the
 * tablet frame.
 */
export const SHORT_FRAME: MapFrame = { top: 36, bottom: 72, banner: 52 }; // title, buttons, topic card

/**
 * The map fills the whole screen (Tyler, 2026-10-17: no blurred margins). The painting is scaled so
 * the box around every guide and its stage is as large as the screen allows between the insets, and
 * centred there. Around it the image file carries more painted jungle (`artPad`), and past that the
 * picture continues as its mirror image, so there is never an empty or blurred margin on any screen.
 */
export function mapPlacement(
  layout: JourneyLayout,
  viewW: number,
  viewH: number,
  frame: MapFrame = { ...MAP_INSETS[layout.name], banner: BANNER_PX },
): PaintRect {
  const guide = layout.guideShare * layout.width;
  const pts = Object.values(layout.stages);
  const x0 = Math.min(...pts.map((p) => p.x)) - guide * 0.6;
  const x1 = Math.max(...pts.map((p) => p.x)) + guide * 0.6;
  const y0 = Math.min(...pts.map((p) => p.y)) - guide;
  const y1 = Math.max(...pts.map((p) => p.y + guide * 0.15)); // the lowest guide's feet
  return fitBox({ x0, y0, x1, y1 }, layout.width, layout.height, viewW, viewH, frame);
}

/** A box on a painting, in painting pixels. */
export interface PaintBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Where a painting goes on screen so that `box` (the part of it that must show: every guide and its stage) is as
 * large as the screen allows between the frame's insets, and centred there. Inputs: the box, the painting's size in
 * pixels, the screen's size in CSS px and the frame. Returns the painting's rectangle in CSS px. Shared by the
 * Jungle's map (mapPlacement) and every other land's map (world/landMaps.ts).
 */
export function fitBox(box: PaintBox, paintW: number, paintH: number, viewW: number, viewH: number, frame: MapFrame): PaintRect {
  // The banner over the highest guide is a fixed height on screen, whatever the map's scale.
  const roomH = Math.max(1, viewH - frame.top - frame.bottom - frame.banner); // height left for the box
  const scale = Math.max(0.05, Math.min(viewW / (box.x1 - box.x0), roomH / (box.y1 - box.y0))); // the largest scale that fits both ways
  return {
    left: viewW / 2 - ((box.x0 + box.x1) / 2) * scale, // the box centred across
    top: frame.top + frame.banner + roomH / 2 - ((box.y0 + box.y1) / 2) * scale, // and centred in the room below the banner
    width: paintW * scale, // the whole painting at that scale
    height: paintH * scale,
  };
}
