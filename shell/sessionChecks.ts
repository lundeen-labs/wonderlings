import type { IDBPDatabase } from "idb";
import type { Activity, AttemptKind, CheckRow, SkillId } from "../core/types";
import { isMastered } from "../mastery/bkt";
import { prerequisitesOf } from "../mastery/dag";
import type { MasteryState } from "../mastery/select";
import type { WonderlingsDB } from "../persistence/db";
import { getChecks, putCheck } from "../persistence/learner";
import { checkAfterAnswer, checkFromLegacy, dueChecks, onHeld, pKnownAfterFailedCheck } from "../rules/checks";
import { implicitReview } from "../rules/share";
import { feedsFor } from "../rules/feeds"; // what each kind of answer feeds

/** The check schedule of one child, live in a session (rules in `rules/checks.ts`, design section 3.7). */
export interface CheckBook {
  /** The row of one skill, if it has one. */
  row(skill: SkillId): CheckRow | undefined;
  /** The checks due now, oldest due first. */
  due(now: number): CheckRow[];
  /**
   * Apply one answer to the schedule (after BKT has been updated): a check answer moves its skill's row; a
   * first-try right practice or review answer passes the due skills it also uses; a skill that reached step
   * one gets its 3-question check in 7 days. Returns the skills whose 3-question check just failed, whose
   * P(known) the caller has set just under step one (`mastery` is updated in place).
   */
  record(item: Activity, kind: AttemptKind, correct: boolean, now: number, mastery: MasteryState): Promise<SkillId[]>;
}

/** Kinds whose answers move the check schedule at all (design section 3.13: never thinking, twins, rounds, warm-up). */
/**
 * Open the check book: every saved row, plus a row written once for each skill an older save mastered that has
 * none (`checkFromLegacy`), due no later than the retired 14-day half-life would have reviewed it, so no old
 * save waits longer for its review than it would have. Mastery, attempts and dates are never changed.
 */
export async function openCheckBook(
  db: IDBPDatabase<WonderlingsDB>,
  masteryRows: readonly { skill: SkillId; pKnown: number; lastSeenAt?: number }[],
  now: number,
): Promise<CheckBook> {
  const rows = new Map<SkillId, CheckRow>((await getChecks(db)).map((r) => [r.skill, r]));
  for (const m of masteryRows) {
    if (rows.has(m.skill)) continue;
    const legacy = checkFromLegacy(m, now);
    if (!legacy) continue;
    rows.set(m.skill, legacy);
    await putCheck(db, legacy);
  }

  async function save(row: CheckRow): Promise<void> {
    rows.set(row.skill, row);
    await putCheck(db, row);
  }

  return {
    row: (skill) => rows.get(skill),
    due: (now) => dueChecks([...rows.values()], now),
    async record(item, kind, correct, now, mastery) {
      if (!feedsFor(kind).checks) return []; // rules/feeds.ts
      const failed: SkillId[] = [];
      const dueNow = dueChecks([...rows.values()], now);
      if (kind === "check") {
        for (const due of dueNow.filter((r) => item.skills.includes(r.skill))) {
          const next = checkAfterAnswer(due, correct, now);
          await save(next);
          if (due.stage === "check3" && next.stage === "learning") failed.push(due.skill);
        }
      } else if (correct) {
        // A right answer on work that also uses a due skill counts as that skill's check question.
        for (const skill of implicitReview(item, item.skills[0], dueNow, prerequisitesOf, null)) {
          const row = rows.get(skill);
          if (row) await save(checkAfterAnswer(row, true, now));
        }
      }
      for (const skill of failed) mastery[skill] = { pKnown: pKnownAfterFailedCheck(mastery[skill]?.pKnown ?? 0) };
      // Step one reached (or reached again after a failed check): the 3-question check comes in 7 days.
      for (const skill of item.skills) {
        const row = rows.get(skill);
        const state = mastery[skill];
        if (state && isMastered(state) && (!row || row.stage === "learning")) await save(onHeld(skill, now));
      }
      return failed;
    },
  };
}
