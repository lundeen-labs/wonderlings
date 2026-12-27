/**
 * The start level and the per-subject warm-up (step 3, design section 3.3). The warm-up is a six-question
 * staircase: it starts half a grade below the grade a grown-up picked, moves a whole grade per answer until the
 * first change of direction, then half a grade, and play begins one notch easier than where it ended. It climbs
 * no higher than half a grade above its hardest questions (`warmupCeiling`). It never
 * says right or wrong. Skills whose grade lies wholly below the start are "probably known": seeded at 60% and
 * given one spot check, never marked held.
 */

import type { ActivityGrade, Grade } from "../core/grade";
import type { SkillId } from "../core/types";
import { R } from "./constants";
import { bandOf, clampLevel, type LevelIndex } from "./level";

/** What a grown-up picked: a grade, "not sure", or null when never asked (persistence/learnerTypes.ts). */
export type GradePick = Grade | "not_sure" | null;

/** The grade a pick plays as: "not sure" plays as 1st, preschool as kindergarten. */
function playedAs(pick: Exclude<GradePick, null>): ActivityGrade {
  if (pick === "not_sure") return R.NOT_SURE_GRADE;
  return pick === "PK" ? "K" : pick;
}

/** The first level of the grade picked, or null when no grade was picked. */
export function startLevelForPick(pick: GradePick): LevelIndex | null {
  return pick === null ? null : bandOf(playedAs(pick))[0];
}

/**
 * Where the warm-up is: its level, questions asked, the last direction and whether it has turned yet, plus the
 * highest level it may reach (`warmupCeiling`; absent = no cap).
 */
export interface WarmupState {
  level: LevelIndex;
  asked: number;
  lastDir: -1 | 0 | 1;
  turned: boolean;
  done: boolean;
  ceiling?: LevelIndex;
}

/** The warm-up's first state: half a grade below the grade picked (a null pick starts as "not sure"). */
export function warmupStart(pick: GradePick): WarmupState {
  const start = startLevelForPick(pick ?? "not_sure") ?? 0;
  return { level: clampLevel(start + R.WARMUP_START_OFFSET), asked: 0, lastDir: 0, turned: false, done: false };
}

/**
 * The highest level a warm-up may reach: half a grade above the hardest level it has questions at, or where it
 * starts when that is higher. Right answers on easier questions never claim more than they show. Null with no levels.
 */
export function warmupCeiling(pick: GradePick, available: readonly LevelIndex[]): LevelIndex | null {
  if (available.length === 0) return null;
  return clampLevel(Math.max(warmupStart(pick).level, Math.max(...available) + R.WARMUP_CEILING_ABOVE_ITEMS));
}

/** The warm-up's first state with its ceiling over the levels that have questions (`placement/placement.ts`, the simulated children). */
export function cappedWarmupStart(pick: GradePick, available: readonly LevelIndex[]): WarmupState {
  const ceiling = warmupCeiling(pick, available);
  return { ...warmupStart(pick), ...(ceiling === null ? {} : { ceiling }) };
}

/** One warm-up answer: up on right, down on wrong; a grade per step until the first turn, then half a grade; never above the ceiling. */
export function warmupStep(s: WarmupState, right: boolean): WarmupState {
  if (s.done) return s;
  const dir: -1 | 1 = right ? 1 : -1;
  const turned = s.turned || (s.lastDir !== 0 && dir !== s.lastDir);
  const step = turned ? R.WARMUP_STEP_AFTER_TURN : R.WARMUP_STEP_BEFORE_TURN;
  const asked = s.asked + 1;
  const level = Math.min(clampLevel(s.level + dir * step), s.ceiling ?? Infinity);
  const capped = s.ceiling === undefined ? {} : { ceiling: s.ceiling };
  return { level, asked, lastDir: dir, turned, done: asked >= R.WARMUP_QUESTIONS, ...capped };
}

/** Where play begins after a warm-up that ended at `end`: one notch easier. */
export function playStart(end: LevelIndex): LevelIndex {
  return clampLevel(end + R.PLAY_START_OFFSET);
}

/** The level to ask the next warm-up question at: the nearest level with items, easier first on a tie; null = skip. */
export function warmupItemLevel(s: WarmupState, available: readonly LevelIndex[]): LevelIndex | null {
  let best: LevelIndex | null = null;
  for (const level of available) {
    const d = Math.abs(level - s.level);
    const bestD = best === null ? Infinity : Math.abs(best - s.level);
    if (d < bestD || (d === bestD && best !== null && level < best)) best = level;
  }
  return best;
}

/** A subject's skills with the grade of the row that teaches them. */
export type SubjectSkill = { skill: SkillId; grade: ActivityGrade };

/** The skills wholly below a start level: probably known (seeded, spot-checked, never held). Sorted, no repeats. */
export function probablyKnown(subjectSkills: readonly SubjectSkill[], start: LevelIndex): SkillId[] {
  const below = subjectSkills.filter((s) => bandOf(s.grade)[1] < start).map((s) => s.skill);
  return [...new Set(below)].sort();
}

/**
 * The start of a child with progress and no grade picked, who is never forced into a warm-up: the first level of
 * the lowest grade that has a skill not yet held (all held: the grade after the highest). Null with no skills.
 */
export function inferredStart(subjectSkills: readonly SubjectSkill[], held: (s: SkillId) => boolean): LevelIndex | null {
  if (subjectSkills.length === 0) return null;
  const open = subjectSkills.filter((s) => !held(s.skill)).map((s) => bandOf(s.grade)[0]);
  if (open.length > 0) return Math.min(...open);
  return clampLevel(Math.max(...subjectSkills.map((s) => bandOf(s.grade)[1])) + R.LEVEL_STEP);
}
