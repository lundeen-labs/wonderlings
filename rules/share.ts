/**
 * The shares of a session (step 3, design section 3.8): at most 1 review or check in any 5 questions, oldest due
 * first; a right answer on work that uses an older skill counts as that skill's due question; and at least half of
 * every 10 questions are answered by building, not picking.
 */

import type { Activity, SkillId } from "../core/types";
import { R } from "./constants";
import type { CheckRow } from "./checks";

/** What a served question was, for the shares and for the attempt log (design section 3.13). */
export type ServedKind = "practice" | "review" | "check" | "worked" | "twin" | "thinking" | "round" | "warmup";

/** Kinds that sit in the review space (the 1-in-5). */
const REVIEW_KINDS: ReadonlySet<ServedKind> = new Set(["review", "check"]);
/** Kinds the 1-in-5 window does not count: worked examples and practice rounds. */
const UNCOUNTED: ReadonlySet<ServedKind> = new Set(["worked", "round", "warmup"]);

/** Whether a review or check may be served now: none among the last 4 counted questions. */
export function reviewAllowed(lastServed: readonly ServedKind[]): boolean {
  const counted = lastServed.filter((k) => !UNCOUNTED.has(k));
  const recent = counted.slice(-(R.REVIEW_WINDOW - R.REVIEW_MAX_IN_WINDOW));
  return recent.filter((k) => REVIEW_KINDS.has(k)).length < R.REVIEW_MAX_IN_WINDOW;
}

/**
 * The due skills a question also uses, which a first-try right answer on it passes (sorted): skills the item is
 * tagged with, direct code prerequisites of its primary skill, or its skill underneath. Never the primary itself.
 */
export function implicitReview(
  item: { skills: readonly SkillId[] },
  primary: SkillId,
  due: readonly CheckRow[],
  prerequisitesOf: (s: SkillId) => readonly SkillId[],
  underneath: SkillId | null,
): SkillId[] {
  const uses = new Set<SkillId>([...item.skills, ...prerequisitesOf(primary), ...(underneath ? [underneath] : [])]);
  return due
    .map((r) => r.skill)
    .filter((s) => s !== primary && uses.has(s))
    .sort();
}

/** How a question is answered: by building (placing, moving, typing) or by picking among choices. */
export type AnswerMode = "build" | "pick";

/** Each kind of activity's answer mode; the true-or-false seesaw is decided per item. */
const MODE_BY_TYPE: Readonly<Record<Activity["type"], AnswerMode>> = {
  ten_frame_build: "build",
  number_line_jump: "build",
  make_ten: "build",
  base_ten_compose: "build",
  balance_equation: "build",
  compare_quantity: "pick",
  fact_recall: "build",
  number_path: "build",
  bar_model: "build",
  add_three: "build",
  pattern_strip: "build",
  sort_bins: "build",
  number_bond: "build",
  quick_look: "pick",
};

/** The answer mode of one question. */
export function answerMode(item: Activity): AnswerMode {
  if (item.type === "balance_equation" && item.missing === "neither") return "pick";
  return MODE_BY_TYPE[item.type];
}

/** Whether the next question should be a building one: fewer than half of the last 10 were. */
export function buildPreferred(lastModes: readonly AnswerMode[]): boolean {
  const recent = lastModes.slice(-R.BUILD_WINDOW);
  if (recent.length === 0) return false;
  return recent.filter((m) => m === "build").length / recent.length < R.BUILD_MIN_SHARE;
}
