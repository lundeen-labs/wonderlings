/**
 * Who hosts each activity: the jungle cast from Tyler's BrainBuddies spec, mapped onto Wonderlings'
 * four regions by `docs/plans/2026-10-16-jungle-revamp.md` ("The cast").
 *
 * | region id      | jungle name   | guide                | what lives there                         |
 * |----------------|---------------|----------------------|------------------------------------------|
 * | number_meadow  | Banana Grove  | Beaker the Monkey    | counting bananas, comparing bunches, hops |
 * | fact_forest    | Lily Pond     | Rhythm the Frog      | make ten with coconuts, adding within 20  |
 * | place_valley   | Tower Cliffs  | Atlas the Gorilla    | bamboo tens and nut ones, teen crates     |
 * | balance_bay    | Seesaw River  | Pixel the Chameleon  | the log seesaw with river stones          |
 *
 * Around every activity: Newton the Elephant gives the hint ladder, Echo the Parrot reads the
 * prompt again, Zen the Sloth offers a slow breath on a third miss and Journey the Butterfly flies
 * in when a skill is mastered.
 *
 * The region an activity belongs to comes from its skill (the same skill-to-region table the
 * world map and the session use), so the guide is always the one whose region the child entered.
 */

import type { Activity } from "../core/types";
import type { AnimalId } from "./characters";
import { REGIONS } from "../rewards/catalog";
import { openPlaceById } from "../story/lands"; // a place outside the Jungle, by an item's `place`
import type { Guide } from "../story/types";

export type JungleRegionId = "number_meadow" | "fact_forest" | "place_valley" | "balance_bay";

export interface JungleRegion {
  id: JungleRegionId;
  /** The jungle name the child sees. */
  name: string;
  /** The region's host. */
  guide: AnimalId;
}

export const JUNGLE_REGIONS: Record<JungleRegionId, JungleRegion> = {
  number_meadow: { id: "number_meadow", name: "Banana Grove", guide: "beaker" },
  fact_forest: { id: "fact_forest", name: "Lily Pond", guide: "rhythm" },
  place_valley: { id: "place_valley", name: "Tower Cliffs", guide: "atlas" },
  balance_bay: { id: "balance_bay", name: "Seesaw River", guide: "pixel" },
};

/** The patient teacher who gives every hint (spec: "Wise Elephant ... patient teacher"). */
export const HINT_GUIDE: AnimalId = "newton";
/** Offers a slow breath after a third miss (spec: "Zen the Sloth ... breathing techniques, patience"). */
export const CALMER: AnimalId = "zen";
/** Flies in when a skill is mastered (spec: "celebrates learning milestones as personal growth"). */
export const MILESTONE: AnimalId = "journey";

function isJungleRegion(id: string): id is JungleRegionId {
  return Object.hasOwn(JUNGLE_REGIONS, id);
}

/**
 * Where an activity lives by its type alone (teen ten-frames are in Tower Cliffs): the same table
 * the content's skill tags follow. The story copy is chosen by it, so the Godot build can mirror it.
 */
export function regionByType(activity: Activity): JungleRegionId {
  switch (activity.type) {
    case "ten_frame_build":
      return "number_meadow";
    case "number_line_jump":
      // Leap Frog crosses ten at Lily Pond; the grove's vine and bed stay within 10.
      return activity.target > 10 ? "fact_forest" : "number_meadow";
    case "compare_quantity":
    case "quick_look": // played in Jaguar Rocks (its `place`); counting's region is the fallback
      return "number_meadow";
    case "make_ten":
    case "fact_recall":
    case "number_bond": // played in Hammock Hollow (its `place`); making ten's region is the fallback
      return "fact_forest";
    case "base_ten_compose":
      return "place_valley";
    case "balance_equation":
      return "balance_bay";
    case "number_path": // played only in Octopus Cave (its `place`); counting to 120 sits nearest place value
      return "place_valley";
    case "bar_model": // Coral Garden's kinds: no Jungle region; adding and taking apart sits nearest Lily Pond
    case "add_three":
      return "fact_forest";
    case "pattern_strip":
    case "sort_bins":
      // Toucan Treetops is not one of the four regions: its items carry `place`, so their guide is
      // Palette (`placeGuide`). Banana Grove is only the fallback for its cheer and copy tables.
      return "number_meadow";
    case "clock_time":
    case "shape_forge":
    case "array_grid":
    case "fraction_bar":
    case "coin_tray":
    case "coordinate_grid":
    case "rhyme_match":
    case "syllable_drum":
    case "sound_sort":
    case "sound_boxes":
    case "word_build":
    case "sentence_build":
    case "science_lab":
    case "science_sort":
      // Outside the Jungle: these items carry `place`, so `guideFor` uses their place's guide.
      return "number_meadow";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The region an activity belongs to: its first skill's region, else the content table by type. */
export function regionOf(activity: Activity): JungleRegionId {
  for (const skill of activity.skills) {
    const region = REGIONS.find((r) => r.skills.includes(skill));
    if (region !== undefined && isJungleRegion(region.id)) return region.id;
  }
  return regionByType(activity);
}

/**
 * The story guide of an item that lives outside the Jungle (its `place`), when that place is open and
 * its guide is drawn. Input: an activity. Returns the guide, or undefined for a Jungle item.
 */
export function placeGuide(activity: Activity): (Guide & { sprite: AnimalId }) | undefined {
  if (activity.place === undefined) return undefined; // a Jungle item
  const guide = openPlaceById(activity.place)?.place.guide;
  return guide?.sprite !== undefined ? (guide as Guide & { sprite: AnimalId }) : undefined; // only a drawn guide can host
}

/** The guide who hosts this activity: its place's guide outside the Jungle, else its Jungle region's. */
export function guideFor(activity: Activity): AnimalId {
  return placeGuide(activity)?.sprite ?? JUNGLE_REGIONS[regionOf(activity)].guide;
}

/** Which board an activity is played on, so its slots and frame are drawn as that place. */
export type BoardTheme =
  | "basket"
  | "chain"
  | "crate"
  | "raft"
  | "pond"
  | "vines"
  | "bed"
  | "cliff"
  | "river"
  | "tide"
  | "kelp"
  | "sky"
  | "polar"
  | "clam"
  | "pearls"
  | "garden"
  | "treetops"
  | "hammock"
  | "rocks"
  | "clock"
  | "shapes"
  | "array"
  | "fractions"
  | "market"
  | "grid"
  | "reading"
  | "science";

/**
 * How a number-line activity is played in the place it belongs to (Tyler, 2026-10-18: every game
 * must belong to its place): at Lily Pond, Leap Frog (Rhythm leaps lily pad to lily pad); in Banana
 * Grove, Beaker swings vine to vine counting on, and counting back is Five Little Monkeys Jumping
 * on the Bed (one falls off each hop back, and the bed shows how many are still jumping).
 */
export type NumberLineTheme = "pond" | "vines" | "bed" | "tide" | "kelp" | "sky" | "polar"; // per-place number line art

export function numberLineTheme(activity: Activity): NumberLineTheme {
  if (activity.type !== "number_line_jump") return "pond";
  if (activity.place === "shell_beach") return "tide";
  if (activity.place === "kelp_forest") return "kelp";
  if (activity.place === "kite_ridge") return "sky";
  if (activity.place === "aurora_pond") return "polar";
  if (activity.place === "fact_forest") return "pond";
  if (activity.place === "number_meadow") return (activity.step ?? activity.target - activity.start) < 0 ? "bed" : "vines";
  if (regionOf(activity) === "fact_forest") return "pond";
  return (activity.step ?? activity.target - activity.start) < 0 ? "bed" : "vines";
}

/**
 * The board for an activity: explicitly keyed by `activity.place` so Jungle places tagged with
 * `place: "balance_bay"` (or Mountains/Savanna seesaws) never leak into Coral Reef's clam board.
 */
export function boardThemeFor(activity: Activity): BoardTheme {
  if (activity.type === "number_line_jump") return numberLineTheme(activity);
  if (activity.type === "balance_equation") {
    if (activity.place === "shell_beach") return "clam";
    return "river";
  }
  switch (activity.type) {
    case "ten_frame_build":
      if (activity.place === "number_meadow") return activity.layout === "chain" ? "chain" : "basket";
      return activity.target > 10 ? "crate" : activity.layout === "chain" ? "chain" : "basket";
    case "make_ten":
      return "raft";
    case "base_ten_compose":
      return "cliff";
    case "compare_quantity":
    case "fact_recall":
      return "basket";
    case "number_path":
      return "pearls"; // Inky's strings of ten pearls
    case "bar_model":
    case "add_three":
      return "garden"; // Coral Garden's anemone rooms and coral ten-frames
    case "pattern_strip":
    case "sort_bins":
      return "treetops"; // Palette's branch with its nests and the canopy baskets
    case "number_bond":
      return "hammock"; // Zen's hammock over two leaf nests
    case "quick_look":
      return "rocks"; // Sage's sunny rock
    case "clock_time":
      return "clock";
    case "shape_forge":
      return "shapes";
    case "array_grid":
      return "array";
    case "fraction_bar":
      return "fractions";
    case "coin_tray":
      return "market";
    case "coordinate_grid":
      return "grid";
    case "rhyme_match":
    case "syllable_drum":
    case "sound_sort":
    case "sound_boxes":
    case "word_build":
    case "sentence_build":
      return "reading";
    case "science_lab":
    case "science_sort":
      return "science";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
