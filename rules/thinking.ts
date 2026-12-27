/**
 * Thinking questions (step 3, design section 3.10): about 1 question in 5 asks the child to think, using the row's
 * "child thinks" line framed by one of the five step names. K-1 answer by tapping or moving, 2-3 pick a reason,
 * 4-5 build the reason. Find the mistake only in 4-5 once the skill is held (K-3 only on a board with a visible
 * mistake). A thinking answer never touches level, BKT or checks.
 */

import type { ActivityGrade } from "../core/grade";
import { R } from "./constants";
import type { ServedKind } from "./share";

export type ThinkStep = (typeof R.THINK_STEPS)[number];
export type ThinkForm = (typeof R.THINK_FORMS)[ActivityGrade];

/** The step names, the same words in every land. */
export const THINK_NAMES: Readonly<Record<ThinkStep, string>> = {
  guess_first: "Guess first",
  show_why: "Show why",
  compare_two: "Compare two",
  change_one: "Change one thing",
  find_mistake: "Find the mistake",
};

/** Kinds a thinking question may ride on: practice only. */
const CARRIES_THINKING: ReadonlySet<ServedKind> = new Set(["practice"]);

/** Whether this question is a thinking one: at least 4 questions since the last, and a practice question. */
export function thinkingSlot(servedSinceThinking: number, kind: ServedKind): boolean {
  return CARRIES_THINKING.has(kind) && servedSinceThinking >= R.THINK_EVERY - 1;
}

/** The next step in order after the ones used, skipping find-the-mistake unless allowed; starts over when all are used. */
export function thinkingStep(grade: ActivityGrade, held: boolean, used: readonly ThinkStep[], visibleMistake: boolean): ThinkStep {
  const mistakeGrade = (R.FIND_MISTAKE_GRADES as readonly string[]).includes(grade);
  const mistakeOk = (mistakeGrade && held) || (!mistakeGrade && visibleMistake);
  const steps = R.THINK_STEPS.filter((s) => s !== "find_mistake" || mistakeOk);
  const last = used[used.length - 1];
  const at = last === undefined ? -1 : steps.indexOf(last);
  return steps[(at + 1) % steps.length];
}

/** How a grade answers a thinking question. */
export function thinkingForm(grade: ActivityGrade): ThinkForm {
  return R.THINK_FORMS[grade];
}

/** The line as asked: the step name, then the row's "child thinks" line. */
export function thinkingLine(step: ThinkStep, childThinks: string): string {
  return `${THINK_NAMES[step]}: ${childThinks}`;
}
