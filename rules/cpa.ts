/**
 * Objects, then pictures, then numbers inside a skill (step 3, design section 3.6): every 3 first-try right
 * answers in the skill move one stage on, clamped to what the board can draw. The "back to objects" tap and the
 * reactive drop on misses stay in `player/cpa.ts`, which applies this stage as its progression.
 */

import type { CpaLevel } from "../core/types";
import { R } from "./constants";

/** The stage to show after `rightInSkill` first-try right answers, among the stages the board can draw. */
export function cpaStage(rightInSkill: number, renderable: readonly CpaLevel[]): CpaLevel {
  const order: readonly CpaLevel[] = R.CPA_ORDER;
  const want = Math.min(order.length - 1, Math.floor(Math.max(0, rightInSkill) / R.CPA_STEP_AFTER_RIGHT));
  for (let i = want; i >= 0; i--) if (renderable.includes(order[i])) return order[i];
  return order.find((level) => renderable.includes(level)) ?? order[0];
}
