/**
 * One counted answer applied to a skill's saved level row (step 3, design section 3.2): the shared step behind
 * `shell/sessionLevels.ts` and Godot's `PlayBook._record_level`. The window of answers since the level last
 * moved comes from the attempt log (`windowFromAttempts`), so it carries over between visits. A row whose level
 * or peak is text this build does not know is left exactly as it is, the way later-build data is kept
 * everywhere else. A move keeps every other field of the row, and "up" is reported only past the old peak, so
 * climbing back after a hidden drop is never celebrated.
 */

import { type Counted, type LevelIndex, levelAfterAnswer, levelIndex, type LevelRowLike, levelText, peakAfter, shownLevel } from "./level";

/** What one answer did: the row to save (null = write nothing), the move, whether it set a new peak, and the window kept. */
export interface LevelRecord {
  row: LevelRowLike | null;
  moved: "up" | "down" | null;
  newPeak: boolean;
  window: Counted[];
}

/** True when the saved row holds a level or peak this build cannot read. */
function unreadable(saved: LevelRowLike | undefined): boolean {
  if (!saved) return false;
  return levelIndex(saved.level) === null || (saved.peak !== undefined && levelIndex(saved.peak) === null);
}

/**
 * Apply one counted answer. Inputs: the saved row (if any), the level to use when there is none (the place's
 * target; null = no start known yet), the window so far, the answer and the time. Pure.
 */
export function levelRecord(skill: string, saved: LevelRowLike | undefined, fallback: LevelIndex | null, window: readonly Counted[], answer: Counted, now: number): LevelRecord {
  const level = saved ? levelIndex(saved.level) : fallback;
  if (unreadable(saved) || level === null) return { row: null, moved: null, newPeak: false, window: [...window] }; // nothing to move: keep it as it is
  const move = levelAfterAnswer(level, window, answer);
  if (move.moved === null) return { row: null, moved: null, newPeak: false, window: move.window };
  const before = saved ?? { level: levelText(level) };
  const peak = peakAfter(before, move.level);
  const newPeak = move.level > (levelIndex(shownLevel(before)) ?? level);
  return { row: { ...saved, skill, level: levelText(move.level), setAt: now, peak }, moved: move.moved, newPeak, window: move.window };
}

/** One logged answer, as the attempt log keeps it (the fields the window reads). */
export interface LoggedAnswer {
  activityId: string;
  skills: readonly string[];
  correct: boolean;
  ts: number;
  kind?: string;
}

/**
 * A skill's window rebuilt from the attempt log: its practice answers (kind "practice", primary skill) after the
 * level row was last set, oldest first. Older answers with no kind predate the levels and never count.
 */
export function windowFromAttempts(skill: string, saved: LevelRowLike | undefined, attempts: readonly LoggedAnswer[], counts: (a: LoggedAnswer) => boolean = () => true): Counted[] {
  const since = saved?.setAt ?? Number.NEGATIVE_INFINITY;
  return attempts
    .filter((a) => a.kind === "practice" && a.skills[0] === skill && a.ts > since && counts(a))
    .sort((a, b) => a.ts - b.ts)
    .map((a) => ({ item: a.activityId, right: a.correct }));
}
