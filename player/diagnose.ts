import type { Activity } from "../core/types";
import { balanceHolds, balanceKey, exprValue, givenOnPan, isJudgeItem, shownSide } from "../content/balance";
import type { Answer } from "./kernel";
import { addThreeTotal, barKey, barUnknownSlot, barWhole } from "../core/garden";
import { lastRun } from "../core/treetops"; // how long a growing pattern's last group is
import { bondAnswer, composeParts, factNumbers, missingPart } from "../core/answerKey"; // the expected numbers, defined once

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
      const complement = missingPart(activity); // the number the child should have added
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
      if (tens === composeParts(activity).tens) return "baseten.miscounted-ones"; // the tens are right, so the ones are off
      return "baseten.miscounted-tens";
    }

    case "fact_recall": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const [a, b, result] = factNumbers(activity); // a op b = result
      if (activity.fact[1] === "+") {
        if (Math.abs(value - result) === 1) return "fact.count-on-error";
        if (value === a || value === b) return "fact.returned-addend";
        return undefined;
      }
      // op === "-"
      if (value === a + b) return "fact.added-not-subtracted";
      if (Math.abs(value - result) === 1) return "fact.off-by-one";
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

    case "number_path": {
      if (answer.kind !== "position") return undefined;
      const { value } = answer;
      const { start, target, step } = activity;
      if (value === start) return "pearlpath.didnt-move";
      // Went the other way from the start (on instead of back, or down a string instead of up).
      if ((target > start && value < start) || (target < start && value > start)) return "pearlpath.wrong-direction";
      // Ten more or less is one string down or up; one pearl along is one more or less.
      if (step === 10 && Math.abs(value - start) === 1) return "pearlpath.one-not-ten";
      if (Math.abs(value - target) === 1) return "pearlpath.off-by-one";
      // The right place in the wrong string of ten: the decade slipped (often crossing a ten or 100).
      if (Math.abs(value - target) === 10) return "pearlpath.wrong-string";
      return undefined;
    }

    case "bar_model": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const slot = barUnknownSlot(activity);
      const whole = barWhole(activity);
      if (slot === "whole") {
        // Gave one school instead of putting both together.
        if (value === activity.parts[0] || value === activity.parts[1]) return "barmodel.one-part-only";
      } else {
        const known = activity.parts[slot === 0 ? 1 : 0];
        // A part is missing: adding the two numbers shown is the classic story-problem slip.
        if (value === whole + known) return "barmodel.added-the-numbers";
        // Gave the whole (the number the story ended or started with) as the part.
        if (value === whole) return "barmodel.gave-the-whole";
      }
      if (Math.abs(value - barKey(activity)) === 1) return "barmodel.off-by-one";
      return undefined;
    }

    case "add_three": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const [a, b, c] = activity.addends;
      // Added two of the schools and forgot the third.
      if (value === a + b || value === a + c || value === b + c) return "addthree.missed-a-school";
      if (Math.abs(value - addThreeTotal(activity)) === 1) return "addthree.off-by-one";
      return undefined;
    }

    case "pattern_strip": {
      if (answer.kind !== "sequence") return undefined;
      const { value } = answer;
      const want = activity.answer;
      // A growing pattern copied without growing: the same number of the growing piece as last time.
      if (activity.mode === "grow") {
        const grower = activity.unit[1];
        if (value.filter((p) => p === grower).length === lastRun(activity)) return "pattern.no-growth";
      }
      if (value.some((p) => p === "")) return "pattern.incomplete";
      if (new Set(want).size > 1 && new Set(value).size === 1) return "pattern.one-kind";
      if ([...value].sort().join() === [...want].sort().join()) return "pattern.out-of-order";
      return undefined;
    }

    case "sort_bins": {
      if (answer.kind !== "sort") return undefined;
      const placed = answer.bins.reduce((n, bin) => n + bin.length, 0);
      const missing =
        activity.mode === "match" ? answer.bins.some((bin) => bin.length === 0) : placed < activity.items.length;
      if (missing) return "sort.left-out";
      if (answer.bins.some((bin, i) => bin.some((p) => p !== activity.bins[i]))) return "sort.wrong-bin";
      return "sort.miscounted"; // everything is in its place, so a count is what is off
    }

    case "number_bond": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const [known, other] = activity.parts;
      const key = bondAnswer(activity); // the number in the empty circle
      if (activity.missing === "part") {
        // The whole is shown: giving it back, or adding it to the part, misses that a part is smaller.
        if (value === activity.whole) return "bond.gave-whole";
        if (value === activity.whole + known) return "bond.added-parts";
        if (Math.abs(value - key) === 1) return "bond.off-by-one";
        return undefined;
      }
      // Both parts are shown: one part alone is not the whole.
      if (value === known || value === other) return "bond.returned-part";
      if (Math.abs(value - key) === 1) return "bond.off-by-one";
      return undefined;
    }

    case "quick_look": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      // Saw one group and stopped: 5 on a die read as the 4 corners.
      if (activity.groups.length > 1 && activity.groups.includes(value)) return "quicklook.one-group";
      if (Math.abs(value - activity.count) === 1) return "quicklook.off-by-one";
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
  number_path: [
    "pearlpath.didnt-move",
    "pearlpath.wrong-direction",
    "pearlpath.one-not-ten",
    "pearlpath.off-by-one",
    "pearlpath.wrong-string",
  ],
  bar_model: ["barmodel.one-part-only", "barmodel.added-the-numbers", "barmodel.gave-the-whole", "barmodel.off-by-one"],
  add_three: ["addthree.missed-a-school", "addthree.off-by-one"],
  pattern_strip: ["pattern.no-growth", "pattern.incomplete", "pattern.one-kind", "pattern.out-of-order"],
  sort_bins: ["sort.left-out", "sort.wrong-bin", "sort.miscounted"],
  number_bond: ["bond.gave-whole", "bond.added-parts", "bond.returned-part", "bond.off-by-one"],
  quick_look: ["quicklook.one-group", "quicklook.off-by-one"],
};

