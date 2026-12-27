/**
 * Learned step one and step two, and the review schedule that replaces the 14-day half-life (step 3, design
 * section 3.7). Step one is the web rule, unchanged (`mastery/evidence.ts`: range shown and 95%); it makes a skill
 * "held" and starts step two: a 3-question check 7 days later (2 right pass, 2 wrong end it), then one question at
 * 21 days and one at 56. A miss at 21 or 56 brings the 3-question check back. A failed 3-question check returns
 * the skill to normal learning; rewards stay and `everHeld` keeps later skills unlocked. "Learned for good" is
 * never true before the 7-day check passes. Old saves keep their dates: `checkFromLegacy` makes a mastered skill
 * due no later than the old half-life would have reviewed it.
 */

import type { SkillId } from "../core/types";
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";
import { gatedPKnown, type Ladders, rangeShown, type Solved } from "../mastery/evidence";
import { REVIEW_THRESHOLD, RETENTION_HALF_LIFE_MS } from "../mastery/retention";
import { R } from "./constants";

/** Where a skill is on the way to learned for good. */
export type CheckStage = "learning" | "check3" | "spot21" | "spot56" | "kept" | "probably";

/** One skill's check row (the `checks` store, IndexedDB v5). */
export interface CheckRow {
  skill: SkillId;
  stage: CheckStage;
  dueAt: number | null; // epoch ms the next check question is due; null = nothing scheduled
  right: number; // right answers in the current 3-question check
  wrong: number; // wrong answers in the current 3-question check
  heldAt?: number; // when step one was reached
  everHeld: boolean; // once held, later skills stay unlocked even if a check fails
  from?: "legacy" | "warmup"; // made from an old save, or by the warm-up
}

const days = (n: number): number => n * R.DAY_MS;
const [SPOT_FIRST, SPOT_LAST] = R.CHECK_SPOT_DAYS;

/** Learned step one: the web rule, unchanged (range shown across the skill's questions, and 95%). */
export function stepOneHeld(skill: SkillId, pKnown: number, solved: Solved, ladders: Ladders, kept: Ladders): boolean {
  return pKnown >= MASTERY_THRESHOLD && rangeShown(skill, solved, ladders, kept);
}

/** The row a skill gets when it reaches step one: the 3-question check, due 7 days later. */
export function onHeld(skill: SkillId, now: number): CheckRow {
  return { skill, stage: "check3", dueAt: now + days(R.CHECK_FIRST_DAYS), right: 0, wrong: 0, heldAt: now, everHeld: true };
}

/** The row of a probably-known skill (below the warm-up's start): one spot question, due now. */
export function probablyRow(skill: SkillId, now: number): CheckRow {
  return { skill, stage: "probably", dueAt: now, right: 0, wrong: 0, everHeld: false, from: "warmup" };
}

/** A row moved to a stage, its 3-question counts cleared. */
function moved(row: CheckRow, stage: CheckStage, dueAt: number | null, everHeld = row.everHeld): CheckRow {
  return { ...row, stage, dueAt, right: 0, wrong: 0, everHeld };
}

/** A check row after one check answer on its skill. */
export function checkAfterAnswer(row: CheckRow, right: boolean, now: number): CheckRow {
  switch (row.stage) {
    case "check3": {
      const next = { ...row, right: row.right + (right ? 1 : 0), wrong: row.wrong + (right ? 0 : 1) };
      if (next.right >= R.CHECK_PASS) return moved(next, "spot21", now + days(SPOT_FIRST));
      if (next.wrong >= R.CHECK_PASS) return moved(next, "learning", null);
      return next;
    }
    case "spot21":
      return right ? moved(row, "spot56", now + days(SPOT_LAST)) : moved(row, "check3", now);
    case "spot56":
      return right ? moved(row, "kept", null) : moved(row, "check3", now);
    case "probably":
      return right ? moved(row, "spot56", now + days(SPOT_LAST), true) : moved(row, "check3", now);
    default:
      return row;
  }
}

/** The P(known) a skill keeps after its 3-question check fails: just under step one, so it is learned again. */
export function pKnownAfterFailedCheck(pKnown: number): number {
  return gatedPKnown(0, pKnown, false);
}

/** The checks due now, oldest due first, ties by skill id. */
export function dueChecks(rows: readonly CheckRow[], now: number): CheckRow[] {
  return rows
    .filter((r) => r.dueAt !== null && r.dueAt <= now)
    .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0) || (a.skill < b.skill ? -1 : a.skill > b.skill ? 1 : 0));
}

/** Learned for good: the 7-day check has passed (21, 56 or kept). */
export function learnedForGood(row: CheckRow): boolean {
  return row.stage === "spot21" || row.stage === "spot56" || row.stage === "kept";
}

/**
 * When the retired 14-day half-life would have reviewed a skill: the time its retrievable estimate fell below
 * the review bar (`mastery/retention.ts`), kept only so old saves wait no longer than they would have.
 */
export function legacyReviewDueAt(pKnown: number, lastSeenAt: number): number {
  const floor = BKT_DEFAULTS.pInit;
  if (pKnown <= REVIEW_THRESHOLD) return lastSeenAt;
  return lastSeenAt + Math.round(RETENTION_HALF_LIFE_MS * Math.log2((pKnown - floor) / (REVIEW_THRESHOLD - floor)));
}

/**
 * The check row an old save's mastered skill gets, written once: the 3-question check, due at the earlier of
 * last seen + 7 days and the old half-life's review date; due now when the save has no last-seen time. Null for
 * a skill that is not mastered (it keeps learning normally).
 */
export function checkFromLegacy(m: { skill: SkillId; pKnown: number; lastSeenAt?: number }, now: number): CheckRow | null {
  if (m.pKnown < MASTERY_THRESHOLD) return null;
  const seen = m.lastSeenAt;
  const dueAt = seen === undefined ? now : Math.min(seen + days(R.CHECK_FIRST_DAYS), legacyReviewDueAt(m.pKnown, seen));
  return { skill: m.skill, stage: "check3", dueAt, right: 0, wrong: 0, ...(seen === undefined ? {} : { heldAt: seen }), everHeld: true, from: "legacy" };
}
