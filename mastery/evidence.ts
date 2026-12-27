import type { Activity, SkillId } from "../core/types";
import { MASTERY_HARD_FROM, MASTERY_MIN_ITEMS as MIN_ITEMS, MASTERY_THRESHOLD, STEP_ONE_MARGIN } from "../core/constants";

/**
 * Evidence of range behind a mastery claim. BKT keeps one probability per skill, so three right
 * answers on the easiest item (count 1 banana, then 2, then 1) carry it past the 95% threshold and
 * cannot be told apart from three right answers across the whole skill. A skill therefore counts as
 * mastered only when the learner has also answered `MASTERY_MIN_ITEMS` different items of it right
 * on the first try, one of them from the hardest third of its items (authored order, easiest first).
 * Until then its P(known) is held just under the threshold.
 */
export const MASTERY_MIN_ITEMS = MIN_ITEMS; // 4, from rules/constants.ts

/** Ranking weight of the ladder position and of an already-solved item against the success band. */
const RUNG_WEIGHT = 0.3;
const SOLVED_PENALTY = 0.15;

/** Each skill's items in authored order, easiest first. */
export type Ladders = ReadonlyMap<SkillId, readonly string[]>;

export function skillLadders(pool: readonly Activity[]): Map<SkillId, string[]> {
  const ladders = new Map<SkillId, string[]>();
  for (const a of pool) {
    for (const s of a.skills) {
      const list = ladders.get(s) ?? [];
      list.push(a.id);
      ladders.set(s, list);
    }
  }
  return ladders;
}

/** The distinct items answered right on the first try, per skill. */
export type Solved = Map<SkillId, Set<string>>;

export function solvedFromAttempts(attempts: readonly { activityId: string; skills: readonly SkillId[]; correct: boolean }[]): Solved {
  const solved: Solved = new Map();
  for (const a of attempts) if (a.correct) recordSolved(solved, a.activityId, a.skills);
  return solved;
}

/**
 * One skill's items answered right on the first try after `since` (all of them when `since` is undefined): the
 * fresh evidence step one needs again after a failed check (`rules/checks.ts`).
 */
export function solvedSince(skill: SkillId, attempts: readonly { activityId: string; skills: readonly SkillId[]; correct: boolean; ts: number }[], since: number | undefined): Solved {
  const fresh = attempts.filter((a) => a.correct && a.skills.includes(skill) && (since === undefined || a.ts > since));
  return new Map([[skill, new Set(fresh.map((a) => a.activityId))]]);
}

export function recordSolved(solved: Solved, activityId: string, skills: readonly SkillId[]): void {
  for (const s of skills) {
    const set = solved.get(s) ?? new Set<string>();
    set.add(activityId);
    solved.set(s, set);
  }
}

/**
 * How many of a skill's current items have been answered right. Only ids on its ladder count: a save
 * can hold solved ids the skill no longer has (an item retagged to another skill, or gone), and those
 * are no evidence for it.
 */
function solvedOnLadder(skill: SkillId, solved: Solved, ladder: readonly string[]): number {
  const done = solved.get(skill);
  if (!done) return 0;
  let n = 0;
  for (const id of ladder) if (done.has(id)) n += 1;
  return n;
}

/**
 * Each skill's kept items: ids a save can hold that are no longer served (waiting or retired), tagged with
 * the skill as it is now. A right answer on one still counts as a different item of the skill, so a
 * player's headway is not lost when an item stops being served; it never counts as the hardest third.
 */
const NO_KEPT: Ladders = new Map();

/** Right answers on `skill`'s current items plus its kept ones. */
function solvedWithKept(skill: SkillId, solved: Solved, ladder: readonly string[], kept: Ladders): number {
  return solvedOnLadder(skill, solved, ladder) + solvedOnLadder(skill, solved, kept.get(skill) ?? []);
}

/** Whether `skill` has been answered right across its range (see the module comment). */
export function rangeShown(skill: SkillId, solved: Solved, ladders: Ladders, kept: Ladders = NO_KEPT): boolean {
  const ladder = ladders.get(skill);
  if (!ladder || ladder.length === 0) return true;
  const done = solved.get(skill);
  if (!done) return false;
  const need = Math.min(MASTERY_MIN_ITEMS, ladder.length);
  if (solvedWithKept(skill, solved, ladder, kept) < need) return false;
  const hardFrom = Math.floor(((ladder.length - 1) * MASTERY_HARD_FROM.num) / MASTERY_HARD_FROM.den);
  return ladder.some((id, i) => i >= hardFrom && done.has(id));
}

/**
 * The P(known) to store after an update: BKT's own value, except that a skill crossing the
 * threshold without the range behind it is held just under it. A skill already mastered stays so.
 */
export function gatedPKnown(before: number, after: number, shown: boolean): number {
  if (before >= MASTERY_THRESHOLD || shown) return after;
  return Math.min(after, MASTERY_THRESHOLD - STEP_ONE_MARGIN);
}

/**
 * Extra selection distance for an item: how far it sits from the rung the learner should try next
 * (the ladder climbs from the easiest item to the hardest over `MASTERY_MIN_ITEMS` right answers),
 * plus a penalty for an item already solved. Added to the success-band distance, so within one skill
 * the learner climbs instead of replaying item 1, while across skills the band still decides.
 */
export function rungCost(item: Activity, solved: Solved, ladders: Ladders, kept: Ladders = NO_KEPT): number {
  let cost = 0;
  for (const s of item.skills) {
    const ladder = ladders.get(s);
    if (!ladder || ladder.length < 2) continue;
    const done = solvedWithKept(s, solved, ladder, kept);
    const target = Math.round(Math.min(1, done / (MASTERY_MIN_ITEMS - 1)) * (ladder.length - 1));
    const at = ladder.indexOf(item.id);
    if (at >= 0) cost += (Math.abs(at - target) / (ladder.length - 1)) * RUNG_WEIGHT;
    if (solved.get(s)?.has(item.id)) cost += SOLVED_PENALTY;
  }
  return cost / item.skills.length;
}
