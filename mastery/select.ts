import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, SUCCESS_BAND } from "../core/constants";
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
  /**
   * Optional set of skills belonging to the active place. When `bypassLocks` is true,
   * cross-place prerequisites are bypassed while intra-place prerequisites inside this
   * set remain enforced so a first miss never jumps ahead to a dependent skill.
   */
  intraPlaceSkills?: ReadonlySet<SkillId>,
): Activity | null {
  if (candidates.length === 0) return null;
  const target = (SUCCESS_BAND.min + SUCCESS_BAND.max) / 2;

  // Spec §157: select among unlocked, non-mastered skills. When `bypassLocks` opens
  // all areas, intra-place prerequisites still apply if `intraPlaceSkills` is given.
  const mastered = masteredSet(mastery);
  const prereqsSatisfied = (skill: SkillId): boolean => {
    if (!bypassLocks) return isUnlocked(skill, mastered);
    if (!intraPlaceSkills) return true;
    return prerequisitesOf(skill).every((p) => !intraPlaceSkills.has(p) || mastered.has(p));
  };
  const playable = candidates.filter(
    (c) => c.skills.every(prereqsSatisfied) && !c.skills.every((s) => mastered.has(s)),
  );
  if (playable.length === 0) return null;

  let best: Activity | null = null;
  let bestDist = Infinity;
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
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}
