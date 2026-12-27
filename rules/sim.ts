/**
 * Simulated children (step 3, design section 5): made-up children with a true level, played through the real
 * warm-up and level rules, to check that 9 in 10 settle within about 15 questions and few fall under 70% right
 * first try. Pure and seeded (mulberry32), so the numbers are the same on every run. `levelTrace` replays one
 * scripted child; twenty of them, made here, are shared rule cases Godot replays without needing this generator.
 */

import { ACTIVITY_GRADES } from "../core/grade";
import { R } from "./constants";
import { clampLevel, type Counted, gradeOfLevel, type LevelIndex, levelAfterAnswer, levelText } from "./level";
import { type GradePick, playStart, warmupStart, warmupStep } from "./warmup";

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
export function chanceRight(truth: number, at: LevelIndex): number {
  return 1 / (1 + Math.exp(-(Math.log(S.successAtLevel) + S.steepness * (truth - at))));
}

/** One made-up child: the true level, and the grade a grown-up picked. */
interface Child {
  truth: number;
  pick: GradePick;
}

function makeChild(rand: () => number): Child {
  const grade = Math.floor(rand() * ACTIVITY_GRADES.length);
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

/** Play one child: the warm-up, then play questions with two worked rounds each time the level enters a grade. */
function play(child: Child, rand: () => number): Played {
  let w = warmupStart(child.pick);
  while (!w.done) w = warmupStep(w, rand() < chanceRight(child.truth, w.level));
  let level = playStart(w.level);
  let window: Counted[] = [];
  let twins = R.NEW_SKILL_WORKED_ROUNDS;
  const levels: LevelIndex[] = [];
  const rights: boolean[] = [];
  for (let q = 0; levels.length < S.playQuestions; q++) {
    const right = rand() < chanceRight(child.truth, level);
    rights.push(right);
    if (twins > 0) twins -= 1; // a worked example's twin: a question, not in the level window
    else {
      const grade = gradeOfLevel(level);
      const move = levelAfterAnswer(level, window, { item: `q${q}`, right });
      level = move.level;
      window = move.window;
      if (gradeOfLevel(level) !== grade) twins = R.NEW_SKILL_WORKED_ROUNDS;
    }
    levels.push(level);
  }
  return { target: clampLevel(child.truth), levels, rights };
}

/** The first play question (1-based) from which the level stays within half a grade of the target for 15 questions. */
function settleQuestion(p: Played): number | null {
  for (let q = 0; q + S.settleHold <= p.levels.length; q++) {
    if (p.levels.slice(q, q + S.settleHold).every((l) => Math.abs(l - p.target) <= S.settleTolerance)) return q + 1;
  }
  return null;
}

/** The two gate numbers over `children` seeded children: share settled within 15, share under 70% first try. */
export function simulate(children: number = S.children, seed: number = S.seed): { settledShare: number; under70Share: number } {
  const rand = mulberry32(seed);
  let settled = 0;
  let under = 0;
  for (let i = 0; i < children; i++) {
    const p = play(makeChild(rand), rand);
    const q = settleQuestion(p);
    if (q !== null && q <= S.settleWithin) settled += 1;
    const first = p.rights.slice(0, S.accWindow);
    if (first.filter(Boolean).length / first.length < S.under70) under += 1;
  }
  return { settledShare: settled / children, under70Share: under / children };
}

/** A scripted child: the grade picked, six warm-up answers, then counted play answers. */
export interface Script {
  pick: GradePick;
  warmup: boolean[];
  play: Counted[];
}

/** Replay a scripted child through the real rules: the level after each warm-up and each play answer, as text. */
export function levelTrace(script: Script): { warmup: string[]; start: string; play: string[] } {
  let w = warmupStart(script.pick);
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
    let w = warmupStart(child.pick);
    const warmup: boolean[] = [];
    while (!w.done) {
      const right = rand() < chanceRight(child.truth, w.level);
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
    return { pick: child.pick, warmup, play: answers };
  });
}
