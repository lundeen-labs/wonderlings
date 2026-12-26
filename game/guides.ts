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
 * Around every activity: the place's own animal gives the hint ladder and corrections, in its own
 * voice (there is no companion animal, 2026-12-10). The same guide, in its corner, breathes with the child
 * on a third miss and gives the biggest cheer when a skill is mastered: Zen the Sloth lives only in Hammock
 * Hollow and Journey the Butterfly only in Butterfly Meadow, never in every activity. Echo the Parrot lives only in Parrot Perch;
 * the place's own guide says the prompt again when tapped.
 *
 * The region an activity belongs to comes from its skill (the place in `story/lands.ts` that teaches
 * it, whose Jungle places are the world map's regions with the same ids and skills), so the guide is
 * always the one whose region the child entered.
 */

import type { Activity } from "../core/types";
import type { AnimalId } from "./characters";
import { NARRATOR, type Speaker } from "./characters/types"; // the storyteller, when no place is known
import { LANDS } from "../story/lands"; // every land's places and the skills each teaches

/** The Jungle's land id in `story/lands.ts`: the land whose live places are the four regions. */
const JUNGLE_LAND_ID = "jungle";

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
      return activity.target > 10 ? "place_valley" : "number_meadow";
    case "number_line_jump":
      // Leap Frog crosses ten at Lily Pond; the grove's vine and bed stay within 10.
      return activity.target > 10 ? "fact_forest" : "number_meadow";
    case "compare_quantity":
      return "number_meadow";
    case "make_ten":
    case "fact_recall":
      return "fact_forest";
    case "base_ten_compose":
      return "place_valley";
    case "balance_equation":
      return "balance_bay";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** Where an activity is taught: a land and one of its places. */
export interface PlaceHome {
  land: string;
  place: string;
}

/**
 * The place an activity belongs to, in any land: the place whose skills include the activity's first
 * skill that any place teaches (`story/lands.ts`, open or charted), else, for an item no place lists,
 * the Jungle's content table by type. A skill routes to its own land's place, so Kelp Forest's
 * subtraction facts are the Coral Reef's, never Lily Pond's.
 */
export function placeOf(activity: Activity): PlaceHome {
  for (const skill of activity.skills) {
    for (const land of LANDS) {
      const place = land.places.find((p) => p.skills.includes(skill));
      if (place !== undefined) return { land: land.id, place: place.id };
    }
  }
  return { land: JUNGLE_LAND_ID, place: regionByType(activity) };
}

/**
 * The live Jungle region an activity belongs to (its guide, story and board come from it). An item whose
 * skills belong to another land, or to a Jungle area that has not opened, has no region: asking for one
 * throws, because such an item must never be played until its place opens (`content/index.ts` keeps it
 * out of `CONTENT`).
 */
export function regionOf(activity: Activity): JungleRegionId {
  const home = placeOf(activity);
  if (home.land === JUNGLE_LAND_ID && isJungleRegion(home.place)) return home.place;
  throw new Error(`${activity.id} belongs to ${home.land}/${home.place}, not a live Jungle place, so it cannot be played yet`);
}

/** The guide who hosts this activity. */
export function guideFor(activity: Activity): AnimalId {
  return JUNGLE_REGIONS[regionOf(activity)].guide;
}

/**
 * Who says an activity's hints and corrections: the animal of the place being played, in its own voice,
 * else (no activity, so no place known) the narrator. No single animal gives hints across the game.
 */
export function hintVoiceFor(activity?: Activity): Speaker {
  return activity ? guideFor(activity) : NARRATOR; // the place's own animal; the storyteller when no place is known
}

/** Which board an activity is played on, so its slots and frame are drawn as that place. */
export type BoardTheme = "basket" | "chain" | "crate" | "raft" | "pond" | "vines" | "bed" | "cliff" | "river";

/**
 * How a number-line activity is played in the place it belongs to (Tyler, 2026-10-18: every game
 * must belong to its place): at Lily Pond, Leap Frog (Rhythm leaps lily pad to lily pad); in Banana
 * Grove, Beaker swings vine to vine counting on, and counting back is Five Little Monkeys Jumping
 * on the Bed (one falls off each hop back, and the bed shows how many are still jumping).
 */
export type NumberLineTheme = "pond" | "vines" | "bed";

export function numberLineTheme(activity: Activity): NumberLineTheme {
  if (activity.type !== "number_line_jump") return "pond";
  if (regionOf(activity) === "fact_forest") return "pond";
  // One more and one less are counting (K.CC.B.4c), on Beaker's vines both ways: the monkeys falling off
  // the bed are taking from, which is Hammock Hollow's idea.
  if (isOneMoreLess(activity)) return "vines";
  return (activity.step ?? activity.target - activity.start) < 0 ? "bed" : "vines";
}

/** A Banana Grove hop of exactly one, on or back: "one more, one less", told in counting words. */
export function isOneMoreLess(activity: Activity): boolean {
  return activity.type === "number_line_jump" && activity.skills.includes("number_sense.one_more_less");
}

/**
 * The board for an activity: Beaker's woven banana basket, Atlas's nut crates (teen ten-frames),
 * Rhythm's coconut raft, the lily pads on the pond log, the bamboo and nut mats on Tower Cliffs, and
 * the log seesaw on Seesaw River.
 */
export function boardThemeFor(activity: Activity): BoardTheme {
  switch (activity.type) {
    case "ten_frame_build":
      return activity.target > 10 ? "crate" : activity.layout === "chain" ? "chain" : "basket";
    case "make_ten":
      return "raft";
    case "number_line_jump":
      return numberLineTheme(activity);
    case "base_ten_compose":
      return "cliff";
    case "balance_equation":
      return "river";
    case "compare_quantity":
    case "fact_recall":
      return "basket";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
