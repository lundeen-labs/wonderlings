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
export type ReadAloud = (typeof R.THINK_READ_ALOUD)[ActivityGrade];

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

/** When the place's animal reads the thinking line aloud: always (K-1), when asked (2-3), on a tap (4-5). */
export function thinkingReadAloud(grade: ActivityGrade): ReadAloud {
  return R.THINK_READ_ALOUD[grade];
}

/** The line as asked: the step name, then the row's "child thinks" line. */
export function thinkingLine(step: ThinkStep, childThinks: string): string {
  return `${THINK_NAMES[step]}: ${childThinks}`;
}

/** What a thinking question asks for beyond the board: nothing (tap or move), reasons to pick from, or parts to build. */
export interface ThinkAsk {
  form: ThinkForm;
  /** pick_reason: the 2 or 3 reasons offered; build_reason: the sentence parts, in the order authored. */
  choices?: readonly string[];
}

/**
 * The ask for a grade's form, or null when the row has no content for it yet (step 5 authors reasons and sentence
 * parts): K-1 answer on the board; 2-3 pick from the first 2 or 3 of the row's reasons; 4-5 build the reason from
 * its parts. A form without its content is skipped, so the share stays about 1 in 5 and nothing is forced.
 */
export function thinkingAsk(form: ThinkForm, reasons: readonly string[] | undefined, parts: readonly string[] | undefined): ThinkAsk | null {
  const [fewest, most] = R.THINK_REASON_CHOICES;
  if (form === "tap_or_move") return { form };
  if (form === "pick_reason") return reasons && reasons.length >= fewest ? { form, choices: reasons.slice(0, most) } : null;
  return parts && parts.length >= fewest ? { form, choices: [...parts] } : null;
}
