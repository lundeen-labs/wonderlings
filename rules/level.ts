/**
 * The level scale and its moves (step 3, design section 3.2). A level is a half-grade index, 0 (K.0) to 11
 * (5.5), stored as text in the `levels` store so the scale can change without a migration. Internally the
 * rules work on indices; text only at the edges. A level drop is never shown: the child and the land see the
 * peak, the highest level a skill has reached.
 */

import { ACTIVITY_GRADES, type ActivityGrade } from "../core/grade";
import type { SkillId } from "../core/types";
import { R } from "./constants";

/** A level as a half-grade index, 0..11. */
export type LevelIndex = number;

const TOP: LevelIndex = R.LEVEL_NAMES.length - 1;

/** Keep an index on the scale. */
export function clampLevel(i: number): LevelIndex {
  return Math.max(0, Math.min(TOP, Math.round(i)));
}

/** "1.5" -> 3; text this build does not know -> null (the store keeps it as it is). */
export function levelIndex(text: string): LevelIndex | null {
  const i = (R.LEVEL_NAMES as readonly string[]).indexOf(text);
  return i < 0 ? null : i;
}

/** 3 -> "1.5". Clamped to the scale. */
export function levelText(i: LevelIndex): string {
  return R.LEVEL_NAMES[clampLevel(i)];
}

/** The two levels of a grade: "2" -> [4, 5]. */
export function bandOf(grade: ActivityGrade): [LevelIndex, LevelIndex] {
  const low = ACTIVITY_GRADES.indexOf(grade) * R.LEVELS_PER_GRADE;
  return [low, low + R.LEVELS_PER_GRADE - 1];
}

/** The grade a level is in: 5 -> "2". */
export function gradeOfLevel(i: LevelIndex): ActivityGrade {
  return ACTIVITY_GRADES[Math.floor(clampLevel(i) / R.LEVELS_PER_GRADE)];
}

/** x.0 plays the easier half of a skill's questions, x.5 the harder half. */
export function halfOfLevel(i: LevelIndex): "first" | "second" {
  return clampLevel(i) % R.LEVELS_PER_GRADE === 0 ? "first" : "second";
}

/** One counted answer since the skill's level last changed. */
export interface Counted {
  item: string;
  right: boolean;
}

/** What one answer did to a level: the new level, which way it moved, and the window kept. */
export interface LevelMove {
  level: LevelIndex;
  moved: "up" | "down" | null;
  window: Counted[];
}

/**
 * The level after one counted answer (practice answers only; never thinking, worked twins, reviews, checks,
 * warm-up or practice rounds). Down: the last two answers are misses on different questions, or under 60%
 * right once there are 6 answers. Up: at least 8 right and 85% or more. A move clears the window.
 */
export function levelAfterAnswer(level: LevelIndex, window: readonly Counted[], answer: Counted): LevelMove {
  const w = [...window, answer];
  const right = w.filter((c) => c.right).length;
  const tail = w.slice(-R.LEVEL_DOWN_MISSES_IN_ROW);
  const twoDifferentMisses =
    tail.length === R.LEVEL_DOWN_MISSES_IN_ROW && tail.every((c) => !c.right) && new Set(tail.map((c) => c.item)).size === tail.length;
  const lowShare = w.length >= R.LEVEL_DOWN_AFTER && right / w.length < R.LEVEL_DOWN_ACCURACY;
  if (twoDifferentMisses || lowShare) return { level: clampLevel(level - R.LEVEL_STEP), moved: "down", window: [] };
  if (right >= R.LEVEL_UP_RIGHT && right / w.length >= R.LEVEL_UP_ACCURACY) {
    return { level: clampLevel(level + R.LEVEL_STEP), moved: "up", window: [] };
  }
  return { level, moved: null, window: w };
}

/** A saved level row, as the `levels` store holds it (`peak` from IndexedDB v5). */
export interface LevelRowLike {
  skill: string;
  level: string;
  setAt: number;
  peak?: string;
}

/** The level shown for a skill: its peak, so a drop is never seen. Unknown text is shown as it is. */
export function shownLevel(row: { level: string; peak?: string }): string {
  const level = levelIndex(row.level);
  const peak = row.peak === undefined ? null : levelIndex(row.peak);
  if (level === null) return row.peak ?? row.level;
  return levelText(Math.max(level, peak ?? level));
}

/** The peak to save with a new level: the higher of the old peak (or level) and the new level. */
export function peakAfter(row: { level: string; peak?: string } | undefined, next: LevelIndex): string {
  const before = row ? levelIndex(shownLevel(row)) : null;
  return levelText(Math.max(before ?? next, next));
}

/** A land's own skills with their shown levels (peaks only), in the land's skill order; unplayed skills left out. */
export function landLevels(landSkills: readonly SkillId[], rows: readonly LevelRowLike[]): { skill: SkillId; shown: string }[] {
  const bySkill = new Map(rows.map((r) => [r.skill, r]));
  return landSkills.flatMap((skill) => {
    const row = bySkill.get(skill);
    return row ? [{ skill, shown: shownLevel(row) }] : [];
  });
}

/**
 * The level a place plays at: the most recently set known level among the place's skills, else the subject's
 * start, else null (no start yet: the caller plays the place's easiest row).
 */
export function placeTarget(placeSkills: readonly SkillId[], rows: readonly LevelRowLike[], subjectStart: LevelIndex | null): LevelIndex | null {
  const mine = new Set(placeSkills);
  let best: { at: number; level: LevelIndex } | null = null;
  for (const row of rows) {
    const level = levelIndex(row.level);
    if (!mine.has(row.skill) || level === null) continue;
    if (best === null || row.setAt > best.at) best = { at: row.setAt, level };
  }
  return best?.level ?? subjectStart;
}

/**
 * The extra choice cost of a question at `itemGrade` when the place plays at `target`: each half grade the
 * grade's first level sits above the target. Easier questions and unknown grades or targets cost nothing.
 */
export function levelCost(itemGrade: ActivityGrade | null, target: LevelIndex | null): number {
  if (itemGrade === null || target === null) return 0;
  const above = bandOf(itemGrade)[0] - target;
  return above > 0 ? above * R.LEVEL_COST_PER_HALF : 0;
}
