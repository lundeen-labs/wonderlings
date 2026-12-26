import { isMastered } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";
import { WONDERLINGS, type Wonderling } from "./catalog";

/**
 * Every Wonderling whose bound skill is currently mastered. Pure function of
 * mastery state — deterministic, no randomness (spec §12: no variable-ratio
 * rewards). A skill counts as mastered when its BKT P(known) ≥ MASTERY_THRESHOLD.
 */
export function earnedWonderlings(mastery: MasteryState): Wonderling[] {
  return WONDERLINGS.filter((m) => {
    const state = mastery[m.skill];
    return state != null && isMastered(state);
  });
}

/**
 * The Wonderlings the learner has just earned but does not yet own — i.e. the
 * award to surface and persist after a mastery update. `owned` is the set of
 * already-collected Wonderling ids (from the `collection` store).
 */
export function newlyEarned(mastery: MasteryState, owned: ReadonlySet<string>): Wonderling[] {
  return earnedWonderlings(mastery).filter((m) => !owned.has(m.id));
}
