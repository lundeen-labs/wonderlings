/**
 * Held lands: the lands a child has finished (Tyler, 2026-12-27). A land is finished by the map's own rule
 * (`storyState` in `progress.ts`): it is open and every live place in it has every skill held (mastered, or earned
 * for good). The six extras of the activity list (`ready.*` rows with no standard) are offered, never required,
 * so their skills are taken out of every place before the rule runs. Once held, a land stays held: the saved list
 * only grows, so a review slip never takes a finished land away and the child never sees a loss.
 *
 * Pure: the caller reads the child's skills and saves the result (`persistence/heldLands.ts`).
 */

import type { SkillId } from "../core/types";
import { LANDS } from "./lands";
import { storyState } from "./progress";
import type { Land } from "./types";

/**
 * The skills of the six extras. Kept here rather than read from `activities/` so the app's first screen does not
 * load the whole activity list; `finished.test.ts` fails when this list and the activity list's extras differ.
 */
export const EXTRA_SKILLS: ReadonlySet<SkillId> = new Set([
  "ready.turn_flip",
  "ready.day_night",
  "ready.moon_shapes",
  "ready.round_earth",
  "ready.shadows",
  "ready.sun_path",
]);

/** The lands with every extra skill taken out of their places (a place left with no skill can never be finished). */
function withoutExtras(lands: readonly Land[]): Land[] {
  return lands.map((land) => ({ ...land, places: land.places.map((p) => ({ ...p, skills: p.skills.filter((s) => !EXTRA_SKILLS.has(s)) })) }));
}

/**
 * The lands finished now, in story order. Inputs: P(known) per skill, and the skills held for good (a Wonderling
 * earned, or a check row's `everHeld`). Returns land ids.
 */
export function finishedLands(pKnown: Readonly<Record<SkillId, number>>, earned: ReadonlySet<SkillId>, lands: readonly Land[] = LANDS): string[] {
  return storyState({ pKnown, earned }, withoutExtras(lands)).helpedLands;
}

/**
 * The held lands to save: every land already saved (kept, even one this build does not know), then each newly
 * finished land in story order. Returns null when nothing is new, so the caller writes nothing.
 */
export function heldLandsAfter(saved: readonly string[], finished: readonly string[]): string[] | null {
  const fresh = finished.filter((id) => !saved.includes(id));
  return fresh.length === 0 ? null : [...saved, ...fresh];
}
