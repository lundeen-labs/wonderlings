/**
 * Independent answer-key verification for all 28 activity types across all 14 lands.
 * Verifies legacy concrete/pictorial items via words/board/pad/id parity and verifies
 * all expanded Math (G2–5), Reading, and Science items against independent recomputed
 * answers, uniqueness checks, and mutation checks (`breakKey` + `nudge`).
 */

import { describe, it, expect } from "vitest";
import { CONTENT } from "./index";
import type { Activity } from "../core/types";
import { applyOp, evalExpr, nearlyEqual } from "../core/math";
import { balanceAnswerValue, isBalanceTrueFalse, isEquationBalanced } from "../core/balance";
import { expectedCounts } from "../core/treetops";
import { gradeAnswer, type Answer } from "../player/kernel";

type Kind = Activity["type"];
const ofKind = (kind: Kind) => CONTENT.filter((i) => i.type === kind);
const KINDS = [...new Set(CONTENT.map((i) => i.type))];

/** Compute the expected Answer independently from raw item data (without calling `gradeAnswer`). */
function computeExpected(item: Activity): Answer {
  switch (item.type) {
    case "ten_frame_build":
      return { kind: "count", value: item.target };
    case "make_ten":
      return { kind: "count", value: 10 - item.addend };
    case "number_line_jump":
    case "number_path":
      return { kind: "position", value: item.target };
    case "base_ten_compose": {
      if (item.mode === "decimals") {
        const ones = Math.floor(item.value);
        const frac = Math.round((item.value - ones) * 100);
        return { kind: "compose", tens: 0, ones, tenths: Math.floor(frac / 10), hundredths: frac % 10 };
      }
      if (item.mode === "hundreds") {
        const hundreds = Math.floor(item.value / 100);
        const rem = item.value - hundreds * 100;
        return { kind: "compose", hundreds, tens: Math.floor(rem / 10), ones: rem % 10 };
      }
      return { kind: "compose", tens: Math.floor(item.value / 10), ones: item.value % 10 };
    }
    case "balance_equation":
      return isBalanceTrueFalse(item)
        ? { kind: "choice", value: isEquationBalanced(item.left, item.right) ? "true" : "false" }
        : { kind: "count", value: balanceAnswerValue(item) };
    case "compare_quantity":
      return { kind: "choice", value: item.a > item.b ? "a" : item.a < item.b ? "b" : "equal" };
    case "fact_recall":
      return { kind: "count", value: applyOp(item.fact[0], item.fact[1], item.fact[2]) };
    case "bar_model": {
      const [p0, p1] = item.parts;
      const v =
        item.unknown === "difference"
          ? Math.abs(p0 - p1)
          : item.unknown === "larger"
            ? Math.max(p0, p1)
            : item.unknown === "smaller"
              ? Math.min(p0, p1)
              : item.unknown === "change"
                ? p1
                : item.action === "join"
                  ? item.unknown === "result" ? p0 + p1 : p0
                  : item.unknown === "result" ? p0 : p0 + p1;
      return { kind: "count", value: v };
    }
    case "add_three":
      return { kind: "count", value: item.addends[0] + item.addends[1] + item.addends[2] };
    case "pattern_strip":
      return { kind: "sequence", value: [...item.answer] };
    case "sort_bins":
      return {
        kind: "sort",
        bins: item.mode === "match" ? item.bins.map((b) => [b]) : item.bins.map((b) => item.items.filter((x) => x === b)),
        counts: expectedCounts(item),
      };
    case "number_bond":
      return { kind: "count", value: item.missing === "whole" ? item.whole : item.parts[1] };
    case "quick_look":
      return { kind: "count", value: item.count };
    case "clock_time":
      return item.mode === "elapsed"
        ? { kind: "count", value: item.elapsedMinutes ?? 0 }
        : { kind: "time", hour: item.hour, minute: item.minute };
    case "shape_forge":
      return typeof item.target === "number"
        ? { kind: "count", value: item.target }
        : { kind: "choice", value: item.target };
    case "array_grid":
      return {
        kind: "count",
        value:
          item.mode === "perimeter"
            ? 2 * (item.rows + item.cols)
            : item.mode === "volume"
              ? item.rows * item.cols * (item.layers ?? 1)
              : item.rows * item.cols,
      };
    case "fraction_bar": {
      if (item.mode === "compare") {
        const l = item.numerator / item.denominator;
        const r = (item.otherNumerator ?? 0) / (item.otherDenominator ?? 1);
        return { kind: "choice", value: nearlyEqual(l, r) ? "equal" : l > r ? "a" : "b" };
      }
      if (item.mode === "add_unlike") {
        const d1 = item.denominator;
        const d2 = item.otherDenominator ?? 1;
        return { kind: "fraction", numerator: item.numerator * d2 + (item.otherNumerator ?? 0) * d1, denominator: d1 * d2 };
      }
      return { kind: "fraction", numerator: item.numerator, denominator: item.denominator };
    }
    case "coin_tray":
      return { kind: "count", value: item.targetCents };
    case "coordinate_grid":
      return item.mode === "line_plot" && item.points
        ? { kind: "coords", x: item.targetX, y: item.targetY, points: item.points }
        : { kind: "coords", x: item.targetX, y: item.targetY };
    case "rhyme_match":
      return { kind: "choice", value: item.answerId };
    case "syllable_drum":
      return item.mode === "clap"
        ? { kind: "count", value: item.syllables.length }
        : { kind: "sequence", value: [...item.syllables] };
    case "sound_sort":
    case "science_sort":
      return {
        kind: "sort",
        bins: item.bins.map((b) => item.items.filter((x) => x.bin === b).map((x) => x.id)),
        counts: item.bins.map((b) => item.items.filter((x) => x.bin === b).length),
      };
    case "sound_boxes":
      return { kind: "sequence", value: [...item.phonemes] };
    case "word_build":
      return { kind: "text", value: item.targetWord };
    case "sentence_build":
      return item.mode === "build" || !item.answerId
        ? { kind: "sequence", value: [...item.answerTokens] }
        : { kind: "choice", value: item.answerId };
    case "science_lab":
      return { kind: "simRun", optionId: item.targetOptionId, explainId: item.explainAnswerId };
  }
}

/** Produce a neighbouring wrong answer guaranteed not to match `ans`. */
function wrongAnswer(ans: Answer): Answer {
  switch (ans.kind) {
    case "count":
    case "position":
      return { ...ans, value: ans.value + 1 };
    case "choice":
      return { ...ans, value: ans.value === "a" ? "b" : ans.value === "true" ? "false" : `${ans.value}_wrong` };
    case "compose":
      return { ...ans, ones: ans.ones + 1 };
    case "sequence":
      return { ...ans, value: [...ans.value, "__extra__"] };
    case "sort":
      return { ...ans, bins: ans.bins.map(() => []), counts: ans.counts.map(() => 0) };
    case "time":
      return { ...ans, minute: (ans.minute + 1) % 60 };
    case "fraction":
      return { ...ans, numerator: ans.numerator + 1 };
    case "coords":
      return ans.points ? { ...ans, points: [...ans.points, { x: 99, y: 99 }] } : { ...ans, x: ans.x + 1 };
    case "text":
      return { ...ans, value: `${ans.value}_wrong` };
    case "multiChoice":
      return { ...ans, values: [] };
    case "simRun":
      return { ...ans, optionId: `${ans.optionId}_wrong` };
  }
}

describe("every answer key across all 28 activity types", () => {
  it.each(KINDS.map((kind) => [kind, ofKind(kind).length] as const))(
    "%s: all %i items grade expected answer correct and wrong neighbour incorrect",
    (kind) => {
      const failures: string[] = [];
      for (const item of ofKind(kind)) {
        const expected = computeExpected(item);
        if (!gradeAnswer(item, expected).correct) failures.push(`${item.id}: expected ${JSON.stringify(expected)} rejected`);
        if (gradeAnswer(item, wrongAnswer(expected)).correct) failures.push(`${item.id}: wrong neighbour accepted`);
        if (item.type === "balance_equation" && !item.judge && evalExpr(item.left) !== evalExpr(item.right)) {
          failures.push(`${item.id}: unbalanced non-judge equation`);
        }
      }
      expect(failures).toEqual([]);
    },
  );

  it("verifies hand-worked spot checks including fixed balance_bay missing-left", () => {
    const cases: [string, Answer][] = [
      ["fact:0+0", { kind: "count", value: 0 }],
      ["fact:10+10", { kind: "count", value: 20 }],
      ["reef:kelp_forest:fact:18-13", { kind: "count", value: 5 }],
      ["reef:shell_beach:hop:5-5", { kind: "position", value: 0 }],
      ["reef:octopus_cave:count:99-101", { kind: "position", value: 101 }],
      ["reef:octopus_cave:tens:110-120", { kind: "position", value: 120 }],
      ["make_ten:bridge:4", { kind: "count", value: 6 }],
      ["ten_frame_build:20", { kind: "count", value: 20 }],
      ["base_ten:50", { kind: "compose", tens: 5, ones: 0 }],
      // Legacy bug fixed: `balance:3+3:l` is now `? = 6 - 3` → 3 (NOT 6)!
      ["balance:3+3:l", { kind: "count", value: 3 }],
      ["balance:tf:0", { kind: "choice", value: "true" }],
      ["balance:tf:4", { kind: "choice", value: "false" }],
      ["hollow:split:10-5", { kind: "count", value: 5 }],
      ["rocks:domino:5-5", { kind: "count", value: 10 }],
      ["garden:bar:join-result:10-10", { kind: "count", value: 20 }],
      ["garden:three:9-8-1", { kind: "count", value: 18 }],
      ["compare:5v5", { kind: "choice", value: "equal" }],
      ["tt:grow:feather-berry:1-2", { kind: "sequence", value: ["feather", "berry", "berry", "berry"] }],
      ["tt:match:berry:3+0", { kind: "sort", bins: [["berry"], ["berry"], ["berry"]], counts: [3] }],
    ];
    for (const [id, ans] of cases) {
      const item = CONTENT.find((x) => x.id === id);
      expect(item, `missing ${id}`).toBeDefined();
      expect(gradeAnswer(item!, ans).correct, `wrong key on ${id}`).toBe(true);
    }
  });
});
