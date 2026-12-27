/**
 * Simulated children (step 3, design section 5): made-up children with a true level, played through the real
 * warm-up and level rules, to check that 9 in 10 settle within about 15 questions and few fall under 70% right
 * first try. Pure and seeded (mulberry32), so the numbers are the same on every run. `levelTrace` replays one
 * scripted child; twenty of them, made here, are shared rule cases Godot replays without needing this generator.
 */

import { ACTIVITY_GRADES } from "../core/grade";
import { R } from "./constants";
import { clampLevel, type Counted, gradeOfLevel, type LevelIndex, levelAfterAnswer, levelIndex, levelText } from "./level";
import { cappedWarmupStart, type GradePick, playStart, type WarmupState, warmupItemLevel, warmupStart, warmupStep } from "./warmup";

const S = R.SIM;

/** A seeded random number generator in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/** A standard normal draw (Box-Muller). */
function normal(rand: () => number): number {
  const u = Math.max(rand(), Number.EPSILON);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** The chance of a first-try right answer at level `at` for a child whose true level is `truth`: 80% at the truth. */
export function chanceRight(truth: number, at: LevelIndex, steepness: number = S.steepness): number {
  return 1 / (1 + Math.exp(-(Math.log(S.successAtLevel) + steepness * (truth - at))));
}

/** How a run is played: the model's steepness, and whether new-skill worked rounds are on (off in the app today). */
export interface SimOptions {
  steepness?: number;
  workedRounds?: boolean;
  /** How many grades the children come from, K first (default all six). */
  grades?: number;
}

/** The level a warm-up question is really asked at: the nearest level the warm-up has questions for, as in the app. */
const askedAt = (w: WarmupState): LevelIndex => warmupItemLevel(w, S.warmupLevels) ?? w.level;

/** One made-up child: the true level, and the grade a grown-up picked. */
interface Child {
  truth: number;
  pick: GradePick;
}

/** One made-up child from the first `grades` grades (K first). */
function makeChild(rand: () => number, grades: number = ACTIVITY_GRADES.length): Child {
  const grade = Math.floor(rand() * grades);
  const truth = Math.max(0, Math.min(R.LEVEL_NAMES.length - 1, grade * R.LEVELS_PER_GRADE + S.spread * normal(rand)));
  const roll = rand();
  if (roll < S.notSureShare) return { truth, pick: "not_sure" };
  const shift = rand() < S.rightGradeShare ? 0 : rand() < S.lowGradeShare / (1 - S.rightGradeShare) ? -1 : 1;
  const picked = Math.max(0, Math.min(ACTIVITY_GRADES.length - 1, grade + shift));
  return { truth, pick: ACTIVITY_GRADES[picked] };
}

/** What one simulated child did: level after every play question, and right or wrong on each. */
interface Played {
  target: LevelIndex;
  levels: LevelIndex[];
  rights: boolean[];
}

/**
 * Play one child: the real warm-up (questions only at the levels that have them, capped like the app's), then
 * play questions. Worked rounds, when on, give two uncounted questions each time the level enters a grade. The
 * level window carries over between visits now (`shell/sessionLevels.ts`), so one unbroken window is the app's.
 */
function play(child: Child, rand: () => number, opts: SimOptions = {}): Played {
  const steep = opts.steepness ?? S.steepness;
  let w = cappedWarmupStart(child.pick, S.warmupLevels);
  while (!w.done) w = warmupStep(w, rand() < chanceRight(child.truth, askedAt(w), steep));
  let level = playStart(w.level);
  let window: Counted[] = [];
  let twins = opts.workedRounds ? R.NEW_SKILL_WORKED_ROUNDS : 0;
  const levels: LevelIndex[] = [];
  const rights: boolean[] = [];
  for (let q = 0; levels.length < S.playQuestions; q++) {
    const right = rand() < chanceRight(child.truth, level, steep);
    rights.push(right);
    if (twins > 0) twins -= 1; // a worked example's twin: a question, not in the level window
    else {
      const grade = gradeOfLevel(level);
      const move = levelAfterAnswer(level, window, { item: `q${q}`, right });
      level = move.level;
      window = move.window;
      if (opts.workedRounds && gradeOfLevel(level) !== grade) twins = R.NEW_SKILL_WORKED_ROUNDS;
    }
    levels.push(level);
  }
  return { target: clampLevel(child.truth), levels, rights };
}

/**
 * The first play question (1-based, counted after the six warm-up questions) from which the level stays within
 * `tolerance` notches of the target for 15 questions.
 */
function settleQuestion(p: Played, tolerance: number = S.settleTolerance): number | null {
  for (let q = 0; q + S.settleHold <= p.levels.length; q++) {
    if (p.levels.slice(q, q + S.settleHold).every((l) => Math.abs(l - p.target) <= tolerance)) return q + 1;
  }
  return null;
}

/** What a run measured over its children. */
export interface SimResult {
  /** Share whose level stays within half a grade of the target for 15 questions, starting by play question 15 (6 warm-up + 15). */
  settledShare: number;
  /** Share with under 70% right first try over their first 60 play questions. */
  under70Share: number;
  /** Share of all play questions asked exactly at the child's target level (the level's own wobble). */
  exactShare: number;
  /** Share that settles within the same 6 + 15 with no tolerance at all. */
  settledExactShare: number;
}

/** The gate numbers over `children` seeded children (see {@link SimResult}). */
export function simulate(children: number = S.children, seed: number = S.seed, opts: SimOptions = {}): SimResult {
  const rand = mulberry32(seed);
  let settled = 0;
  let settledExact = 0;
  let under = 0;
  let exact = 0;
  for (let i = 0; i < children; i++) {
    const p = play(makeChild(rand, opts.grades), rand, opts);
    const q = settleQuestion(p);
    if (q !== null && q <= S.settleWithin) settled += 1;
    const q0 = settleQuestion(p, 0);
    if (q0 !== null && q0 <= S.settleWithin) settledExact += 1;
    exact += p.levels.filter((l) => l === p.target).length / p.levels.length;
    const first = p.rights.slice(0, S.accWindow);
    if (first.filter(Boolean).length / first.length < S.under70) under += 1;
  }
  return { settledShare: settled / children, under70Share: under / children, exactShare: exact / children, settledExactShare: settledExact / children };
}

/** A scripted child: the grade picked, six warm-up answers, then counted play answers; `available` = the levels the warm-up has questions at (text), which caps it. */
export interface Script {
  pick: GradePick;
  warmup: boolean[];
  play: Counted[];
  available?: string[];
}

/** Replay a scripted child through the real rules: the level after each warm-up and each play answer, as text. */
export function levelTrace(script: Script): { warmup: string[]; start: string; play: string[] } {
  const available = (script.available ?? []).flatMap((t) => (levelIndex(t) === null ? [] : [levelIndex(t) as LevelIndex]));
  let w = script.available ? cappedWarmupStart(script.pick, available) : warmupStart(script.pick);
  const warm: string[] = [];
  for (const right of script.warmup) {
    w = warmupStep(w, right);
    warm.push(levelText(w.level));
  }
  let level = playStart(w.level);
  const start = levelText(level);
  let window: Counted[] = [];
  const out: string[] = [];
  for (const answer of script.play) {
    const move = levelAfterAnswer(level, window, answer);
    level = move.level;
    window = move.window;
    out.push(levelText(level));
  }
  return { warmup: warm, start, play: out };
}

/** The scripted children the shared cases replay: drawn from the seeded simulation, answers only. */
export function scriptedChildren(n: number = S.traces): Script[] {
  const rand = mulberry32(S.seed);
  return Array.from({ length: n }, () => {
    const child = makeChild(rand);
    let w = cappedWarmupStart(child.pick, S.warmupLevels);
    const warmup: boolean[] = [];
    while (!w.done) {
      const right = rand() < chanceRight(child.truth, askedAt(w));
      warmup.push(right);
      w = warmupStep(w, right);
    }
    let level = playStart(w.level);
    let window: Counted[] = [];
    const answers: Counted[] = [];
    for (let q = 0; q < S.traceAnswers; q++) {
      const answer = { item: `q${q % S.settleHold}`, right: rand() < chanceRight(child.truth, level) };
      answers.push(answer);
      const move = levelAfterAnswer(level, window, answer);
      level = move.level;
      window = move.window;
    }
    return { pick: child.pick, warmup, play: answers, available: S.warmupLevels.map(levelText) };
  });
}
