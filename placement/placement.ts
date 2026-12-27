/**
 * The math warm-up (step 3, design section 3.3) — the first-launch probe's pure logic and its one save. It is a
 * six-question staircase over `rules/warmup.ts`: it starts half a grade below the grade the grown-up picked ("not
 * sure" plays as 1st), goes up a grade on a right answer and down on a wrong one until the first turn, then half
 * a grade at a time, never more than half a grade above its hardest questions (1.5 today, so 2.0). Play starts one
 * notch below where it ends.
 *
 * "Silent" is still the point: the warm-up never says right or wrong, never shows a score or a level, and its
 * output is a start level for math and a conservative nudge for the skills wholly below it (probably known:
 * P(known) 0.6 and one spot question due now). It never marks anything mastered, never unlocks a region, never
 * awards a Wonderling. Reading and science have no warm-up items yet, so their start comes from the grade.
 */

import type { IDBPDatabase } from "idb";
import type { Activity, SkillId } from "../core/types";
import type { ActivityGrade } from "../core/grade";
import { CONTENT } from "../content/index";
import { REGIONS } from "../rewards/catalog"; // the Jungle's skills: the warm-up probes the starting land only
import type { MasteryState } from "../mastery/select";
import { R } from "../rules/constants"; // the probably-known seed
import { type LevelIndex, levelText } from "../rules/level";
import { probablyRow } from "../rules/checks";
import { type GradePick, playStart, probablyKnown, type SubjectSkill, type WarmupState, cappedWarmupStart, warmupItemLevel, warmupStep } from "../rules/warmup";
import { getMastery, putAttempt, putMastery, type WonderlingsDB } from "../persistence/db";
import { getChecks, putCheck, putLearner } from "../persistence/learner";
import placeRows from "../story/activities/placeRows.json"; // each place's rows: the grade of every Jungle skill

/**
 * The pKnown a probably-known skill is seeded with: 0.6, the BKT posterior after ONE correct first-try answer
 * from the 0.2 prior with the engine's own parameters (slip 0.1, guess 0.2, transit 0.15). It stays below
 * CPA_PROGRESS_MASTERY (0.7) and well below MASTERY_THRESHOLD (0.95), so nothing is marked mastered, nothing
 * unlocks and no Wonderling is earned; the skill's spot question confirms it (`rules/checks.ts` probablyRow).
 */
export const PLACEMENT_SEED_PKNOWN = R.PROBABLY_KNOWN_PKNOWN; // 0.6, from rules/constants.ts

/**
 * The warm-up's questions by level (a test checks each id exists, is a Jungle item and sits at its skill's grade).
 * K.0 opens with gentle counting boards, so the child also meets the ten-frame and the number line first. Six
 * per level, so six questions at one level never repeat one.
 */
export const WARMUP_ITEMS: Readonly<Record<LevelIndex, readonly string[]>> = {
  0: ["ten_frame_build:3", "number_line_jump:0-4", "ten_frame_build:5", "ten_frame_build:2", "number_line_jump:0-3", "ten_frame_build:4"], // K.0 counting
  1: ["ten_frame_build:7", "ten_frame_build:13", "make_ten:6", "ten_frame_build:8", "ten_frame_build:15", "make_ten:3"], // K.5 how many, teens, make ten
  2: ["fact:5+3", "fact:4+2", "fact:6+3", "fact:3+4", "fact:2+5", "fact:7+2"], // 1.0 adding within 20
  3: ["base_ten:23", "balance:tf:8=5+3", "base_ten:31", "balance:tf:5=2+3", "base_ten:42", "balance:tf:3+4=4+3"], // 1.5 two-digit numbers, the equal sign
};

/** The levels the warm-up has questions at. */
const LEVELS: readonly LevelIndex[] = Object.keys(WARMUP_ITEMS).map(Number);

/** The Jungle's skills with the grade of the row that teaches each (the lowest grade among its places' rows). */
export function jungleSkills(): SubjectSkill[] {
  const places = new Set(REGIONS.map((r) => r.id));
  const grade = new Map<SkillId, ActivityGrade>();
  for (const [place, rows] of Object.entries(placeRows as Record<string, { grade: ActivityGrade; skill: SkillId; covers?: SkillId[] }[]>)) {
    if (!places.has(place)) continue;
    for (const row of rows) for (const s of [row.skill, ...(row.covers ?? [])]) if (!grade.has(s) || grade.get(s)! > row.grade) grade.set(s, row.grade);
  }
  return [...new Set(REGIONS.flatMap((r) => r.skills))].flatMap((skill) => (grade.has(skill) ? [{ skill, grade: grade.get(skill)! }] : []));
}

/** The warm-up's first state for the grade the grown-up picked (none picked: "not sure"), capped half a grade above its hardest questions. */
export function startWarmup(pick: GradePick): WarmupState {
  return cappedWarmupStart(pick, LEVELS);
}

/** The question to ask now: one not asked yet at the nearest level with questions (easier first on a tie), or null when done. */
export function warmupItem(state: WarmupState, asked: readonly string[]): Activity | null {
  if (state.done) return null;
  const level = warmupItemLevel(state, LEVELS);
  if (level === null) return null;
  const ids = WARMUP_ITEMS[level];
  const id = ids.find((i) => !asked.includes(i)) ?? ids[asked.length % ids.length];
  return CONTENT.find((c) => c.id === id) ?? null;
}

/** One warm-up answer (the first try): the staircase's next state. */
export function answerWarmup(state: WarmupState, firstTryCorrect: boolean): WarmupState {
  return warmupStep(state, firstTryCorrect);
}

/** The seeds a math start implies: every Jungle skill wholly below it gets {@link PLACEMENT_SEED_PKNOWN}. */
export function placementSeeds(start: LevelIndex): MasteryState {
  const out: MasteryState = {};
  for (const skill of probablyKnown(jungleSkills(), start)) out[skill] = { pKnown: PLACEMENT_SEED_PKNOWN };
  return out;
}

/** One warm-up answer, as logged (kind `warmup`: it feeds item difficulty only). */
export interface WarmupAnswer {
  item: Activity;
  correct: boolean;
}

/**
 * Save a finished warm-up: math's start level (`learner.subjectStart.math`, one notch below where it ended) and
 * `warmupDone.math`; each answer to the attempt log as kind `warmup`; each probably-known skill seeded (a seed
 * only raises P(known), no last-seen time is stamped) with a spot question due now (a skill that already has a
 * check row keeps it). Returns the mastery written.
 */
export async function finishWarmup(
  db: IDBPDatabase<WonderlingsDB>,
  state: WarmupState,
  answers: readonly WarmupAnswer[],
  now: number = Date.now(),
): Promise<MasteryState> {
  const start = playStart(state.level);
  await putLearner(db, { subjectStart: { math: levelText(start) }, warmupDone: { math: true } }, now);
  for (const [i, a] of answers.entries()) {
    await putAttempt(db, { activityId: a.item.id, skills: a.item.skills, correct: a.correct, predicted: 0.5, ts: now - answers.length + i, kind: "warmup" });
  }
  const checked = new Set((await getChecks(db)).map((r) => r.skill));
  const written: MasteryState = {};
  for (const [skill, seed] of Object.entries(placementSeeds(start))) {
    if (!checked.has(skill)) await putCheck(db, probablyRow(skill, now));
    const existing = await getMastery(db, skill);
    if (existing && existing.pKnown >= seed.pKnown) continue;
    await putMastery(db, skill, seed);
    written[skill] = seed;
  }
  return written;
}

/**
 * Warm, score-free acknowledgements, rotated by item. The SAME words follow a
 * right and a wrong answer — nothing here may reveal correctness, and none promises
 * another item (the run may be about to end). Process words only (what the child
 * did), never ability words.
 */
export const WARMUP_ACKS = [
  "Thank you for showing me!",
  "I liked watching you move those!",
  "You gave it a go. Thank you!",
  "Thanks for trying that with me!",
  "You moved every piece yourself!",
  "You took your time with that one!",
] as const;

export function warmupAck(index: number): string {
  return WARMUP_ACKS[index % WARMUP_ACKS.length];
}
