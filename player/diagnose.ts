import type { Activity } from "../core/types";
import { balanceHolds, balanceKey, exprValue, givenOnPan, isJudgeItem, shownSide } from "../core/balance";
import type { Answer } from "./kernel";

/**
 * Infer a misconception id from a WRONG answer by comparing the answer's shape
 * against the activity's parameters. PURE — no side effects, no I/O. Returns
 * `undefined` when the wrong answer matches no diagnostic pattern (the engine
 * falls back to generic encouragement). Checks within each type are ordered so
 * the most specific / conceptually diagnostic pattern wins.
 *
 * Only ever called on answers already graded wrong (spec §8): on a correct
 * answer the value coincides with the target and several branches would
 * spuriously fire, so the kernel gates this behind `!correct`.
 */
export function diagnose(activity: Activity, answer: Answer): string | undefined {
  switch (activity.type) {
    case "ten_frame_build": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const target = activity.target;
      if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
      if (value === target + 10 || value === target - 10) return "tenframe.frame-confusion";
      return undefined;
    }

    case "make_ten": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const addend = activity.addend;
      const complement = 10 - addend;
      // Order: the two conceptual reversals first, then the count slip.
      if (value === 10) return "maketen.filled-to-ten-total";
      if (value === addend) return "maketen.repeated-addend";
      if (Math.abs(value - complement) === 1) return "maketen.off-by-one";
      return undefined;
    }

    case "compare_quantity": {
      if (answer.kind !== "choice") return undefined;
      const { a, b } = activity;
      const chose = answer.value;
      if (a === b) {
        // Equal quantities but the child picked a side.
        return chose !== "equal" ? "compare.missed-equal" : undefined;
      }
      if (chose === "equal") return "compare.false-equal";
      // Unequal quantities: did the child pick the side with FEWER?
      const fewer = a < b ? "a" : "b";
      if (chose === fewer) return "compare.chose-fewer";
      return undefined;
    }

    case "number_line_jump": {
      if (answer.kind !== "position") return undefined;
      const { value } = answer;
      const { start, target, step } = activity;
      if (value === start) return "numberline.didnt-move";
      if (value === target + 1 || value === target - 1) return "numberline.off-by-one";
      if (step != null && step < 0 && value === start + Math.abs(step)) {
        return "numberline.added-not-subtracted";
      }
      // Moved the wrong way relative to the intended direction of travel.
      const intendedForward = target >= start;
      const movedForward = value > start;
      const movedBackward = value < start;
      if ((intendedForward && movedBackward) || (!intendedForward && movedForward)) {
        return "numberline.wrong-direction";
      }
      return undefined;
    }

    case "base_ten_compose": {
      if (answer.kind !== "compose") return undefined;
      const { tens, ones } = answer;
      const value = activity.value;
      if (ones * 10 + tens === value) return "baseten.tens-ones-swapped";
      if (tens === Math.floor(value / 10)) return "baseten.miscounted-ones";
      return "baseten.miscounted-tens";
    }

    case "fact_recall": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const [a, op, b] = activity.fact;
      if (op === "+") {
        if (value === a + b + 1 || value === a + b - 1) return "fact.count-on-error";
        if (value === a || value === b) return "fact.returned-addend";
        return undefined;
      }
      // op === "-"
      if (value === a + b) return "fact.added-not-subtracted";
      if (Math.abs(value - (a - b)) === 1) return "fact.off-by-one";
      return undefined;
    }

    case "balance_equation": {
      if (isJudgeItem(activity)) {
        if (answer.kind !== "truth") return undefined;
        // Calling a true equation false ("7 = 8 − 1", "6 = 6"): the equals sign read as "the answer
        // comes next", so a sentence not shaped "a + b = c" looks wrong.
        if (balanceHolds(activity) && answer.value === false) return "equality.operator-on-equals";
        // Calling a false equation true: the two sides were not each worked out and compared.
        if (!balanceHolds(activity) && answer.value === true) return "equality.missed-unequal";
        return undefined;
      }
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const key = balanceKey(activity);
      const shown = exprValue(activity[shownSide(activity)]);
      const given = givenOnPan(activity);
      // Putting the other side's total in the box ("3 + 5 = ? + 6" answered 8) is the "= means the
      // answer goes here" misconception; adding every number ("? + 3 = 5" answered 8, "3 + 5 = ? + 6"
      // answered 14) is its companion.
      if (value === shown && shown !== key) return "equality.operator-on-equals";
      if (given > 0 && value === shown + given) return "equality.added-all";
      if (Math.abs(value - key) === 1) return "equality.off-by-one";
      return undefined;
    }

    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * Every tag `diagnose` can EVER emit for a given activity type. Drives content
 * invariants and the closure check that `CORRECTIONS` maps every producible tag.
 */
export const PRODUCIBLE_TAGS: Record<Activity["type"], string[]> = {
  ten_frame_build: ["tenframe.off-by-one", "tenframe.frame-confusion"],
  make_ten: [
    "maketen.filled-to-ten-total",
    "maketen.repeated-addend",
    "maketen.off-by-one",
  ],
  compare_quantity: [
    "compare.chose-fewer",
    "compare.false-equal",
    "compare.missed-equal",
  ],
  number_line_jump: [
    "numberline.didnt-move",
    "numberline.off-by-one",
    "numberline.added-not-subtracted",
    "numberline.wrong-direction",
  ],
  base_ten_compose: [
    "baseten.tens-ones-swapped",
    "baseten.miscounted-ones",
    "baseten.miscounted-tens",
  ],
  fact_recall: [
    "fact.count-on-error",
    "fact.returned-addend",
    "fact.added-not-subtracted",
    "fact.off-by-one",
  ],
  balance_equation: [
    "equality.operator-on-equals",
    "equality.added-all",
    "equality.off-by-one",
    "equality.missed-unequal",
  ],
};
