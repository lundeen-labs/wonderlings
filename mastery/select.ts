import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, SELECT_TIE_EPS, SUCCESS_BAND } from "../core/constants";
import type { BktParams, BktState } from "./bkt";
import { isMastered } from "./bkt";
import { isUnlocked, prerequisitesOf } from "./dag";

export type MasteryState = Record<SkillId, BktState>;

export function predictSuccess(state: BktState, params: BktParams = BKT_DEFAULTS): number {
  return state.pKnown * (1 - params.pSlip) + (1 - state.pKnown) * params.pGuess;
}

/** Skills the learner has mastered, derived from BKT state by P(known) >= threshold. */
export function masteredSet(mastery: MasteryState): Set<SkillId> {
  const set = new Set<SkillId>();
  for (const skill of Object.keys(mastery) as SkillId[]) {
    if (isMastered(mastery[skill])) set.add(skill);
  }
  return set;
}

export function selectNextItem(
  candidates: Activity[],
  mastery: MasteryState,
  params: BktParams = BKT_DEFAULTS,
  /**
   * Optional observed-difficulty predictor (Elo): P(success) for a specific item
   * for this learner. When supplied, it is averaged with the BKT skill estimate
   * so selection targets the band using *measured* item difficulty, not just the
   * skill-level model. Omitting it preserves the pure BKT behaviour.
   */
  eloSuccess?: (a: Activity) => number,
  bypassLocks?: boolean,
  /** Optional extra distance per item (the ladder rung, see `mastery/evidence.ts`). */
  cost?: (a: Activity) => number,
  /** Random source for uniform tie-breaking among equal-band candidates. */
  rand: () => number = Math.random,
): Activity | null {
  if (candidates.length === 0) return null;
  const target = (SUCCESS_BAND.min + SUCCESS_BAND.max) / 2;

  // Spec §157: select among unlocked, non-mastered skills. A candidate is
  // playable only if every skill it exercises is unlocked (all prerequisites
  // mastered) OR we bypass locks AND not every skill is already mastered.
  const mastered = masteredSet(mastery);
  const playable = candidates.filter(
    (c) =>
      (bypassLocks || c.skills.every((s) => isUnlocked(s, mastered))) &&
      !c.skills.every((s) => mastered.has(s)),
  );
  if (playable.length === 0) return null;

  let best: Activity | null = null;
  let bestDist = Infinity;
  let bestPrereqs = Infinity;
  let ties = 0;
  for (const candidate of playable) {
    const preds = candidate.skills.map((s) =>
      predictSuccess(mastery[s] ?? { pKnown: params.pInit }, params),
    );
    const skillMean = preds.reduce((a, b) => a + b, 0) / preds.length;
    // Blend the skill-level BKT estimate with the item-level Elo estimate when
    // available (equal weight) — observed difficulty refines the prediction.
    const elo = eloSuccess?.(candidate);
    const mean = elo === undefined ? skillMean : (skillMean + elo) / 2;
    const dist = Math.abs(mean - target) + (cost?.(candidate) ?? 0);
    const missingPrereqs = candidate.skills.reduce(
      (sum, s) => sum + prerequisitesOf(s).filter((p) => !mastered.has(p)).length,
      0,
    );
    if (dist < bestDist - SELECT_TIE_EPS || (Math.abs(dist - bestDist) <= SELECT_TIE_EPS && missingPrereqs < bestPrereqs)) {
      bestDist = dist;
      bestPrereqs = missingPrereqs;
      best = candidate;
      ties = 1;
    } else if (Math.abs(dist - bestDist) <= SELECT_TIE_EPS && missingPrereqs === bestPrereqs) {
      ties += 1;
      if (rand() < 1 / ties) best = candidate;
      bestDist = Math.min(bestDist, dist);
    }
  }
  return best;
}
