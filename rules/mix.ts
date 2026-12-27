/**
 * Mixing (step 3, design section 3.9): a new skill plays alone for its first 6 counted questions; after that
 * every 3rd practice question is a held look-alike, the one practised longest ago first. Two skills in a no-mix
 * group are never mixed while either is being learned, so a new skill in a group never mixes with another of it.
 */

import type { SkillId } from "../core/types";
import { R } from "./constants";

/**
 * The look-alike to serve now, or null for the new skill itself. Inputs: counted questions on the new skill so far,
 * practice questions since the last mixed one, the look-alikes oldest practised first, whether the new skill is in
 * a no-mix group, and lookups for the others.
 */
export function mixSlot(
  countedOnNewSkill: number,
  practiceSinceMix: number,
  lookAlikesOldestFirst: readonly SkillId[],
  newIsNoMix: boolean,
  isNoMix: (s: SkillId) => boolean,
  isHeld: (s: SkillId) => boolean,
): SkillId | null {
  if (countedOnNewSkill < R.MIX_ALONE_QUESTIONS) return null;
  if (practiceSinceMix < R.MIX_EVERY - 1) return null;
  return lookAlikesOldestFirst.find((s) => isHeld(s) && !(newIsNoMix && isNoMix(s))) ?? null;
}
