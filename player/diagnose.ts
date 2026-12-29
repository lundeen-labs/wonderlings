/**
 * Pure misconception diagnoser covering all 28 activity types.
 * Only called by `player/kernel.ts` when an answer is already graded wrong.
 */

import type { Activity, Expr } from "../core/types";
import { balanceAnswerValue, isBalanceTrueFalse } from "../core/balance";
import { addThreeTotal, barKey, barUnknownSlot, barWhole } from "../core/garden";
import { evalExpr, nearlyEqual } from "../core/math";
import { lastRun } from "../core/treetops";
import type { Answer } from "./kernel";

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export function diagnose(activity: Activity, answer: Answer): string | undefined {
  switch (activity.type) {
    case "ten_frame_build": {
      if (answer.kind !== "count") return undefined;
      if (Math.abs(answer.value - activity.target) === 1) return "tenframe.off-by-one";
      if (answer.value === activity.target + 10 || answer.value === activity.target - 10) return "tenframe.frame-confusion";
      return undefined;
    }
    case "make_ten": {
      if (answer.kind !== "count") return undefined;
      const complement = 10 - activity.addend;
      if (answer.value === 10) return "maketen.filled-to-ten-total";
      if (answer.value === activity.addend) return "maketen.repeated-addend";
      if (Math.abs(answer.value - complement) === 1) return "maketen.off-by-one";
      return undefined;
    }
    case "compare_quantity": {
      if (answer.kind !== "choice") return undefined;
      if (activity.a === activity.b) return answer.value !== "equal" ? "compare.missed-equal" : undefined;
      if (answer.value === "equal") return "compare.false-equal";
      return answer.value === (activity.a < activity.b ? "a" : "b") ? "compare.chose-fewer" : undefined;
    }
    case "number_line_jump": {
      if (answer.kind !== "position") return undefined;
      const { value } = answer;
      const { start, target, step } = activity;
      if (nearlyEqual(value, start)) return "numberline.didnt-move";
      if (nearlyEqual(Math.abs(value - target), 1)) return "numberline.off-by-one";
      if (step != null && step < 0 && nearlyEqual(value, start + Math.abs(step))) return "numberline.added-not-subtracted";
      if ((target >= start && value < start) || (target < start && value > start)) return "numberline.wrong-direction";
      return undefined;
    }
    case "base_ten_compose": {
      if (answer.kind !== "compose") return undefined;
      const { tens, ones } = answer;
      if (ones * 10 + tens === activity.value) return "baseten.tens-ones-swapped";
      if (tens === Math.floor(activity.value / 10)) return "baseten.miscounted-ones";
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
      if (op === "-") {
        if (value === a + b) return "fact.added-not-subtracted";
        if (Math.abs(value - (a - b)) === 1) return "fact.off-by-one";
        return undefined;
      }
      if (op === "*") {
        if (value === a + b) return "fact.added-not-multiplied";
        if (Math.abs(value - a * b) === a || Math.abs(value - a * b) === b) return "fact.off-by-one-group";
        return undefined;
      }
      if (value === a * b) return "fact.multiplied-not-divided";
      if (b !== 0 && Math.abs(value - a / b) === 1) return "fact.off-by-one";
      return undefined;
    }
    case "balance_equation": {
      if (isBalanceTrueFalse(activity)) return "equality.false-judgment";
      if (answer.kind !== "count") return undefined;
      const correct = balanceAnswerValue(activity);
      const exprSide: Expr = typeof activity.left === "number" ? activity.right : activity.left;
      if (answer.value === evalExpr(exprSide)) return "equality.operator-on-equals";
      if (Math.abs(answer.value - correct) === 1) return "equality.off-by-one";
      return undefined;
    }
    case "number_path": {
      if (answer.kind !== "position") return undefined;
      const { value } = answer;
      const { start, target, step } = activity;
      if (value === start) return "pearlpath.didnt-move";
      if ((target > start && value < start) || (target < start && value > start)) return "pearlpath.wrong-direction";
      if (step === 10 && Math.abs(value - start) === 1) return "pearlpath.one-not-ten";
      if (Math.abs(value - target) === 1) return "pearlpath.off-by-one";
      if (Math.abs(value - target) === 10) return "pearlpath.wrong-string";
      return undefined;
    }
    case "bar_model": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      if (activity.unknown === "difference" || activity.unknown === "larger" || activity.unknown === "smaller") {
        if (value === activity.parts[0] + activity.parts[1]) return "barmodel.added-the-numbers";
        const expected =
          activity.unknown === "difference"
            ? Math.abs(activity.parts[0] - activity.parts[1])
            : activity.unknown === "larger"
              ? Math.max(...activity.parts)
              : Math.min(...activity.parts);
        return Math.abs(value - expected) === 1 ? "barmodel.off-by-one" : undefined;
      }
      const slot = barUnknownSlot(activity);
      const whole = barWhole(activity);
      if (slot === "whole") {
        if (value === activity.parts[0] || value === activity.parts[1]) return "barmodel.one-part-only";
      } else {
        const known = activity.parts[slot === 0 ? 1 : 0];
        if (value === whole + known) return "barmodel.added-the-numbers";
        if (value === whole) return "barmodel.gave-the-whole";
      }
      return Math.abs(value - barKey(activity)) === 1 ? "barmodel.off-by-one" : undefined;
    }
    case "add_three": {
      if (answer.kind !== "count") return undefined;
      const [a, b, c] = activity.addends;
      if (answer.value === a + b || answer.value === a + c || answer.value === b + c) return "addthree.missed-a-school";
      return Math.abs(answer.value - addThreeTotal(activity)) === 1 ? "addthree.off-by-one" : undefined;
    }
    case "pattern_strip": {
      if (answer.kind !== "sequence") return undefined;
      if (activity.mode === "grow") {
        const grower = activity.unit[1];
        if (grower && answer.value.filter((p) => p === grower).length === lastRun(activity)) return "pattern.no-growth";
      }
      if (answer.value.some((p) => p === "")) return "pattern.incomplete";
      if (new Set(activity.answer).size > 1 && new Set(answer.value).size === 1) return "pattern.one-kind";
      if ([...answer.value].sort().join() === [...activity.answer].sort().join()) return "pattern.out-of-order";
      return undefined;
    }
    case "sort_bins": {
      if (answer.kind !== "sort") return undefined;
      const placed = answer.bins.reduce((n, bin) => n + bin.length, 0);
      const missing = activity.mode === "match" ? answer.bins.some((bin) => bin.length === 0) : placed < activity.items.length;
      if (missing) return "sort.left-out";
      if (answer.bins.some((bin, i) => bin.some((p) => p !== activity.bins[i]))) return "sort.wrong-bin";
      return "sort.miscounted";
    }
    case "number_bond": {
      if (answer.kind !== "count") return undefined;
      const [known, other] = activity.parts;
      if (activity.missing === "part") {
        if (answer.value === activity.whole) return "bond.gave-whole";
        if (answer.value === activity.whole + known) return "bond.added-parts";
        return Math.abs(answer.value - other) === 1 ? "bond.off-by-one" : undefined;
      }
      if (answer.value === known || answer.value === other) return "bond.returned-part";
      return Math.abs(answer.value - activity.whole) === 1 ? "bond.off-by-one" : undefined;
    }
    case "quick_look": {
      if (answer.kind !== "count") return undefined;
      if (activity.groups.length > 1 && activity.groups.includes(answer.value)) return "quicklook.one-group";
      return Math.abs(answer.value - activity.count) === 1 ? "quicklook.off-by-one" : undefined;
    }
    case "clock_time": {
      if (activity.mode === "elapsed") {
        if (answer.kind === "count" && activity.elapsedMinutes != null && Math.abs(answer.value - activity.elapsedMinutes) <= 5) {
          return "clock.off-by-minutes";
        }
        return "clock.elapsed-error";
      }
      if (answer.kind !== "time") return undefined;
      if (answer.hour % 12 === activity.minute % 12 && answer.minute === activity.hour) return "clock.swapped-hands";
      if (answer.hour % 12 !== activity.hour % 12) return "clock.wrong-hour";
      return "clock.wrong-minute";
    }
    case "shape_forge":
      return typeof activity.target === "number" ? "shape.wrong-count" : "shape.wrong-category";
    case "array_grid": {
      if (answer.kind !== "count") return undefined;
      if (activity.mode === "perimeter" && answer.value === activity.rows * activity.cols) return "array.area-for-perimeter";
      if (activity.mode === "area" && answer.value === 2 * (activity.rows + activity.cols)) return "array.perimeter-for-area";
      if (answer.value === activity.rows + activity.cols) return "array.added-dimensions";
      return "array.miscounted";
    }
    case "fraction_bar": {
      if (activity.mode === "compare") return "fraction.wrong-comparison";
      if (answer.kind !== "fraction") return undefined;
      if (answer.denominator !== activity.denominator && activity.mode === "build") return "fraction.wrong-denominator";
      return "fraction.wrong-numerator";
    }
    case "coin_tray": {
      if (answer.kind !== "count") return undefined;
      if (Math.abs(answer.value - activity.targetCents) <= 5) return "coin.off-by-small";
      return answer.value > activity.targetCents ? "coin.overpaid" : "coin.underpaid";
    }
    case "coordinate_grid": {
      if (answer.kind !== "coords") return undefined;
      if (nearlyEqual(answer.x, activity.targetY) && nearlyEqual(answer.y, activity.targetX)) return "coord.swapped-xy";
      return "coord.off-point";
    }
    case "rhyme_match":
      return activity.mode === "rhyme" ? "reading.not-rhyme" : "reading.wrong-match";
    case "syllable_drum": {
      if (activity.mode === "clap") {
        return answer.kind === "count" && Math.abs(answer.value - activity.syllables.length) === 1
          ? "syllable.off-by-one"
          : "syllable.wrong-count";
      }
      return "syllable.wrong-split";
    }
    case "sound_sort":
      return answer.kind === "sort" && answer.bins.reduce((n, b) => n + b.length, 0) < activity.items.length
        ? "sound.left-out"
        : "sound.wrong-bin";
    case "sound_boxes":
      if (answer.kind === "count" && Math.abs(answer.value - activity.phonemes.length) === 1) return "phoneme.off-by-one";
      return answer.kind === "sequence" && answer.value.length !== activity.phonemes.length
        ? "phoneme.wrong-count"
        : "phoneme.wrong-sound";
    case "word_build": {
      const built = answer.kind === "text" ? norm(answer.value) : answer.kind === "sequence" ? norm(answer.value.join("")) : "";
      const want = norm(activity.targetWord);
      if (built.length !== want.length) return "word.wrong-length";
      return "word.wrong-letter";
    }
    case "sentence_build":
      return activity.mode === "build" ? "sentence.wrong-order" : "sentence.wrong-choice";
    case "science_lab":
      if (answer.kind !== "simRun") return undefined;
      if (answer.optionId !== activity.targetOptionId) return "science.wrong-variable";
      return "science.wrong-explanation";
    case "science_sort":
      return answer.kind === "sort" && answer.bins.reduce((n, b) => n + b.length, 0) < activity.items.length
        ? "science.left-out"
        : "science.wrong-bin";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** Every tag `diagnose` can emit for each of the 28 activity types. */
export const PRODUCIBLE_TAGS: Record<Activity["type"], string[]> = {
  ten_frame_build: ["tenframe.off-by-one", "tenframe.frame-confusion"],
  make_ten: ["maketen.filled-to-ten-total", "maketen.repeated-addend", "maketen.off-by-one"],
  compare_quantity: ["compare.chose-fewer", "compare.false-equal", "compare.missed-equal"],
  number_line_jump: ["numberline.didnt-move", "numberline.off-by-one", "numberline.added-not-subtracted", "numberline.wrong-direction"],
  base_ten_compose: ["baseten.tens-ones-swapped", "baseten.miscounted-ones", "baseten.miscounted-tens"],
  fact_recall: ["fact.count-on-error", "fact.returned-addend", "fact.added-not-subtracted", "fact.added-not-multiplied", "fact.off-by-one-group", "fact.multiplied-not-divided", "fact.off-by-one"],
  balance_equation: ["equality.operator-on-equals", "equality.off-by-one", "equality.false-judgment"],
  number_path: ["pearlpath.didnt-move", "pearlpath.wrong-direction", "pearlpath.one-not-ten", "pearlpath.off-by-one", "pearlpath.wrong-string"],
  bar_model: ["barmodel.one-part-only", "barmodel.added-the-numbers", "barmodel.gave-the-whole", "barmodel.off-by-one"],
  add_three: ["addthree.missed-a-school", "addthree.off-by-one"],
  pattern_strip: ["pattern.no-growth", "pattern.incomplete", "pattern.one-kind", "pattern.out-of-order"],
  sort_bins: ["sort.left-out", "sort.wrong-bin", "sort.miscounted"],
  number_bond: ["bond.gave-whole", "bond.added-parts", "bond.returned-part", "bond.off-by-one"],
  quick_look: ["quicklook.one-group", "quicklook.off-by-one"],
  clock_time: ["clock.off-by-minutes", "clock.elapsed-error", "clock.swapped-hands", "clock.wrong-hour", "clock.wrong-minute"],
  shape_forge: ["shape.wrong-count", "shape.wrong-category"],
  array_grid: ["array.area-for-perimeter", "array.perimeter-for-area", "array.added-dimensions", "array.miscounted"],
  fraction_bar: ["fraction.wrong-comparison", "fraction.wrong-denominator", "fraction.wrong-numerator"],
  coin_tray: ["coin.off-by-small", "coin.overpaid", "coin.underpaid"],
  coordinate_grid: ["coord.swapped-xy", "coord.off-point"],
  rhyme_match: ["reading.not-rhyme", "reading.wrong-match"],
  syllable_drum: ["syllable.off-by-one", "syllable.wrong-count", "syllable.wrong-split"],
  sound_sort: ["sound.left-out", "sound.wrong-bin"],
  sound_boxes: ["phoneme.off-by-one", "phoneme.wrong-count", "phoneme.wrong-sound"],
  word_build: ["word.wrong-length", "word.wrong-letter"],
  sentence_build: ["sentence.wrong-order", "sentence.wrong-choice"],
  science_lab: ["science.wrong-variable", "science.wrong-explanation"],
  science_sort: ["science.left-out", "science.wrong-bin"],
};
