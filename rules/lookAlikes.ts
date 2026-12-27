/**
 * Mixing data (step 3, design section 3.9): skills that look alike, which practice mixes once the new one has
 * played alone for a while, and the groups that are never mixed while being learned (new letter sounds, new words).
 * The data lives in `constants.ts` so Godot mixes the same pairs; every id is checked against the activity list
 * (`lookAlikes.test.ts`).
 */

import type { SkillId } from "../core/types";
import { R } from "./constants";

/** Pairs of skills that look alike and are worth telling apart (`rules/constants.ts`, shared with Godot). */
export const LOOK_ALIKES: readonly (readonly [SkillId, SkillId])[] = R.MIX_LOOK_ALIKES;

/** Groups never mixed with each other while either skill is being learned (`rules/constants.ts`). */
export const NO_MIX_GROUPS: Readonly<Record<"letter_sounds" | "words", readonly SkillId[]>> = R.MIX_NO_MIX_GROUPS;

/** The look-alikes of a skill, in list order. */
export function lookAlikesOf(skill: SkillId): SkillId[] {
  return LOOK_ALIKES.flatMap(([a, b]) => (a === skill ? [b] : b === skill ? [a] : []));
}

/** Whether a skill is in a no-mix group. */
export function isNoMix(skill: SkillId): boolean {
  return Object.values(NO_MIX_GROUPS).some((group) => group.includes(skill));
}
