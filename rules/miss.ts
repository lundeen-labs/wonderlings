/**
 * The offers after misses (step 3, design section 3.5). When first-try misses on two different questions have
 * happened on the current skill since its level last changed, the animal offers (never forces) the picture
 * version first, one stage toward objects, and once the board shows objects, the skill underneath.
 */

import { GRADE_RANK, type ActivityGrade } from "../core/grade";
import type { CpaLevel, SkillId } from "../core/types";
import { R } from "./constants";

/** What the animal offers: an easier way to see the same question, the skill underneath, or nothing. */
export type Offer = { kind: "picture"; level: CpaLevel } | { kind: "underneath"; skill: SkillId } | null;

/** The offer after a first-try miss; `recentFirstTryMisses` = item ids missed first try since the level last changed. */
export function offerAfterMiss(recentFirstTryMisses: readonly string[], cpaNow: CpaLevel, underneath: SkillId | null): Offer {
  if (new Set(recentFirstTryMisses).size < R.OFFER_AFTER_DIFFERENT_MISSES) return null;
  const order: readonly CpaLevel[] = R.CPA_ORDER;
  const at = order.indexOf(cpaNow);
  if (at > 0) return { kind: "picture", level: order[at - 1] };
  return underneath === null ? null : { kind: "underneath", skill: underneath };
}

/**
 * The offer if the current question is missed first try: the first-try misses of the skill's level window (the
 * answers since its level last moved) plus this question, through `offerAfterMiss`.
 */
export function offerOnMiss(window: readonly { item: string; right: boolean }[], itemId: string, cpaNow: CpaLevel, underneath: SkillId | null): Offer {
  const misses = window.filter((c) => !c.right).map((c) => c.item);
  return offerAfterMiss([...misses, itemId], cpaNow, underneath);
}

/** The bits of an activity row the skill-underneath rule reads. */
export interface UnderneathRow {
  skill: SkillId;
  grade: ActivityGrade;
  buildsOn?: SkillId | null;
}

/**
 * The skill underneath a row: a NEW row's `buildsOn`, else the first code prerequisite of its skill, else the
 * skill of the same place's next lower grade row (a different skill), else null.
 */
export function underneathSkill(row: UnderneathRow, prerequisitesOf: (s: SkillId) => readonly SkillId[], placeRows: readonly UnderneathRow[]): SkillId | null {
  if (row.buildsOn) return row.buildsOn;
  const pre = prerequisitesOf(row.skill)[0];
  if (pre !== undefined) return pre;
  const lower = placeRows
    .filter((r) => GRADE_RANK[r.grade] < GRADE_RANK[row.grade] && r.skill !== row.skill)
    .sort((a, b) => GRADE_RANK[b.grade] - GRADE_RANK[a.grade]);
  return lower[0]?.skill ?? null;
}
