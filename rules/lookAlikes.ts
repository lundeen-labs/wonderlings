/**
 * Mixing data (step 3, design section 3.9): skills that look alike, which practice mixes once the new one has
 * played alone for a while, and the groups that are never mixed while being learned (new letter sounds, new words).
 * Every id here is checked against the activity list (`lookAlikes.test.ts`).
 */

import type { SkillId } from "../core/types";

/** Pairs of skills that look alike and are worth telling apart. */
export const LOOK_ALIKES: readonly (readonly [SkillId, SkillId])[] = [
  ["fluency.add_within_20", "subtraction.within_20"],
  ["subtraction.take_away_10", "subtraction.missing_addend"],
  ["area.multiply", "area.perimeter"],
  ["reading.phon.vowels", "reading.phon.vowel_r"],
  ["reading.phon.digraphs", "reading.phon.silent"],
];

/** Groups never mixed with each other while either skill is being learned. */
export const NO_MIX_GROUPS: Readonly<Record<"letter_sounds" | "words", readonly SkillId[]>> = {
  letter_sounds: ["reading.phon.letter_sound", "reading.phon.cvc_build", "reading.phon.vowels", "reading.phon.digraphs", "reading.phon.vowel_r", "reading.phon.silent"],
  words: ["reading.words.sight", "reading.words.decode", "reading.words.multisyllable", "reading.words.odd_2", "reading.words.two_meanings"],
};

/** The look-alikes of a skill, in list order. */
export function lookAlikesOf(skill: SkillId): SkillId[] {
  return LOOK_ALIKES.flatMap(([a, b]) => (a === skill ? [b] : b === skill ? [a] : []));
}

/** Whether a skill is in a no-mix group. */
export function isNoMix(skill: SkillId): boolean {
  return Object.values(NO_MIX_GROUPS).some((group) => group.includes(skill));
}
