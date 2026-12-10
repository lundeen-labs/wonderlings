import { describe, it, expect } from "vitest";
import { diagnose, PRODUCIBLE_TAGS } from "./diagnose";
import type { Activity } from "../core/types";
import type { Answer } from "./kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: Activity;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- number_bond (whole 7, parts 3 and ?) ----
  {
    name: "bond: gave the whole for a part",
    activity: { ...base, id: "nb", type: "number_bond", whole: 7, parts: [3, 4], missing: "part" },
    answer: { kind: "count", value: 7 },
    expected: "bond.gave-whole",
  },
  {
    name: "bond: added the whole and the part",
    activity: { ...base, id: "nb", type: "number_bond", whole: 7, parts: [3, 4], missing: "part" },
    answer: { kind: "count", value: 10 },
    expected: "bond.added-parts",
  },
  {
    name: "bond: one off the part",
    activity: { ...base, id: "nb", type: "number_bond", whole: 7, parts: [3, 4], missing: "part" },
    answer: { kind: "count", value: 5 },
    expected: "bond.off-by-one",
  },
  {
    name: "bond: gave one part for the whole",
    activity: { ...base, id: "nbw", type: "number_bond", whole: 8, parts: [2, 6], missing: "whole" },
    answer: { kind: "count", value: 6 },
    expected: "bond.returned-part",
  },
  {
    name: "bond: one off the whole",
    activity: { ...base, id: "nbw", type: "number_bond", whole: 8, parts: [2, 6], missing: "whole" },
    answer: { kind: "count", value: 9 },
    expected: "bond.off-by-one",
  },
  {
    name: "bond: no pattern",
    activity: { ...base, id: "nbw", type: "number_bond", whole: 8, parts: [2, 6], missing: "whole" },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },
  // ---- quick_look (5 on a die: 4 and 1) ----
  {
    name: "quick look: saw only the corners",
    activity: { ...base, id: "ql", type: "quick_look", count: 5, arrangement: "dice", groups: [4, 1] },
    answer: { kind: "count", value: 4 },
    expected: "quicklook.one-group",
  },
  {
    name: "quick look: one over",
    activity: { ...base, id: "ql", type: "quick_look", count: 5, arrangement: "dice", groups: [4, 1] },
    answer: { kind: "count", value: 6 },
    expected: "quicklook.off-by-one",
  },
  {
    name: "quick look: one group of three, one under",
    activity: { ...base, id: "ql3", type: "quick_look", count: 3, arrangement: "scatter", groups: [3] },
    answer: { kind: "count", value: 2 },
    expected: "quicklook.off-by-one",
  },
  // ---- ten_frame_build (target 7) ----
  {
    name: "tenframe off-by-one (6 vs 7)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 6 },
    expected: "tenframe.off-by-one",
  },
  {
    name: "tenframe off-by-one (8 vs 7)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 8 },
    expected: "tenframe.off-by-one",
  },
  {
    name: "tenframe frame-confusion (+10)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 17 },
    expected: "tenframe.frame-confusion",
  },
  {
    name: "tenframe frame-confusion (-10)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 13, frames: 2 },
    answer: { kind: "count", value: 3 },
    expected: "tenframe.frame-confusion",
  },
  {
    name: "tenframe unclassifiable",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 2 },
    expected: undefined,
  },

  // ---- make_ten (addend 7, complement 3) ----
  {
    name: "maketen filled-to-ten-total (answered 10)",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 10 },
    expected: "maketen.filled-to-ten-total",
  },
  {
    name: "maketen repeated-addend (answered the addend)",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 7 },
    expected: "maketen.repeated-addend",
  },
  {
    name: "maketen off-by-one (complement 3, answered 4)",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 4 },
    expected: "maketen.off-by-one",
  },
  {
    name: "maketen unclassifiable",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },

  // ---- compare_quantity ----
  {
    name: "compare chose-fewer (a=8 b=5, chose b)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 8, b: 5 },
    answer: { kind: "choice", value: "b" },
    expected: "compare.chose-fewer",
  },
  {
    name: "compare chose-fewer (a=3 b=9, chose a)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 3, b: 9 },
    answer: { kind: "choice", value: "a" },
    expected: "compare.chose-fewer",
  },
  {
    name: "compare false-equal (a=8 b=5, chose equal)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 8, b: 5 },
    answer: { kind: "choice", value: "equal" },
    expected: "compare.false-equal",
  },
  {
    name: "compare missed-equal (a=5 b=5, chose a)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 5, b: 5 },
    answer: { kind: "choice", value: "a" },
    expected: "compare.missed-equal",
  },

  // ---- number_line_jump ----
  {
    name: "numberline didnt-move (landed on start)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 2 },
    expected: "numberline.didnt-move",
  },
  {
    name: "numberline off-by-one (target 9, landed 10)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 10 },
    expected: "numberline.off-by-one",
  },
  {
    name: "numberline added-not-subtracted (start 8, step -3, landed 11)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 8, target: 5, step: -3 },
    answer: { kind: "position", value: 11 },
    expected: "numberline.added-not-subtracted",
  },
  {
    name: "numberline wrong-direction (forward target, moved backward)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 0 },
    expected: "numberline.wrong-direction",
  },

  // ---- base_ten_compose (value 34) ----
  {
    name: "baseten tens-ones-swapped (3/4 swapped → 43 read as ones*10+tens)",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34 },
    answer: { kind: "compose", tens: 4, ones: 3 },
    expected: "baseten.tens-ones-swapped",
  },
  {
    name: "baseten miscounted-ones (correct tens, wrong ones)",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34 },
    answer: { kind: "compose", tens: 3, ones: 6 },
    expected: "baseten.miscounted-ones",
  },
  {
    name: "baseten miscounted-tens (wrong tens)",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34 },
    answer: { kind: "compose", tens: 5, ones: 4 },
    expected: "baseten.miscounted-tens",
  },

  // ---- fact_recall ----
  {
    name: "fact count-on-error (6+7=13, answered 14)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [6, "+", 7] },
    answer: { kind: "count", value: 14 },
    expected: "fact.count-on-error",
  },
  {
    name: "fact returned-addend (6+7, answered 6)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [6, "+", 7] },
    answer: { kind: "count", value: 6 },
    expected: "fact.returned-addend",
  },
  {
    name: "fact added-not-subtracted (9-4=5, answered 13)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [9, "-", 4] },
    answer: { kind: "count", value: 13 },
    expected: "fact.added-not-subtracted",
  },
  {
    name: "fact off-by-one subtraction (9-4=5, answered 6)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [9, "-", 4] },
    answer: { kind: "count", value: 6 },
    expected: "fact.off-by-one",
  },
  {
    name: "fact unclassifiable",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [6, "+", 7] },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },

  // ---- balance_equation ----
  {
    // "3 + 4 = ? + 5": the full side sums to 7 but the box is 2.
    // Child puts 7 in the box (computed the sum) → operator-on-equals.
    name: "equality operator-on-equals (computed the sum)",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: { left: 2, op: "+", right: 5 },
      missing: "right",
      unknown: "left",
    },
    answer: { kind: "count", value: 7 },
    expected: "equality.operator-on-equals",
  },
  {
    // "3 + 4 = ? + 5" answered 12: every number added up (3 + 4 + 5).
    name: "equality added-all (added every number)",
    activity: {
      ...base,
      id: "be-all",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: { left: 2, op: "+", right: 5 },
      missing: "right",
      unknown: "left",
    },
    answer: { kind: "count", value: 12 },
    expected: "equality.added-all",
  },
  {
    // "? + 3 = 5" answered 8: 5 and 3 added together.
    name: "equality added-all (? + b = c answered b + c)",
    activity: {
      ...base,
      id: "be-l",
      type: "balance_equation",
      left: { left: 2, op: "+", right: 3 },
      right: 5,
      missing: "left",
      unknown: "left",
    },
    answer: { kind: "count", value: 8 },
    expected: "equality.added-all",
  },
  {
    // "7 = 8 − 1" is true; calling it false is the "answer comes next" reading of the equals sign.
    name: "equality operator-on-equals (a true sentence called false)",
    activity: { ...base, id: "tf-t", type: "balance_equation", left: 7, right: { left: 8, op: "-", right: 1 }, missing: "neither" },
    answer: { kind: "truth", value: false },
    expected: "equality.operator-on-equals",
  },
  {
    // "4 + 1 = 3 + 3" is false; calling it true skipped working out a side.
    name: "equality missed-unequal (a false sentence called true)",
    activity: {
      ...base,
      id: "tf-f",
      type: "balance_equation",
      left: { left: 4, op: "+", right: 1 },
      right: { left: 3, op: "+", right: 3 },
      missing: "neither",
    },
    answer: { kind: "truth", value: true },
    expected: "equality.missed-unequal",
  },
  {
    name: "equality true/false answered with a count is not diagnosed",
    activity: { ...base, id: "tf-c", type: "balance_equation", left: 6, right: 6, missing: "neither" },
    answer: { kind: "count", value: 6 },
    expected: undefined,
  },
  {
    name: "equality off-by-one (correct 7, answered 8)",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    },
    answer: { kind: "count", value: 8 },
    expected: "equality.off-by-one",
  },
  {
    name: "balance unclassifiable",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("PRODUCIBLE_TAGS covers every activity type", () => {
    const types: Activity["type"][] = [
      "ten_frame_build",
      "number_line_jump",
      "make_ten",
      "base_ten_compose",
      "balance_equation",
      "compare_quantity",
      "fact_recall",
      "number_path",
      "bar_model",
      "add_three",
      "pattern_strip",
      "sort_bins",
      "number_bond",
      "quick_look",
    ];
    for (const t of types) {
      expect(PRODUCIBLE_TAGS[t]).toBeDefined();
      expect(PRODUCIBLE_TAGS[t].length).toBeGreaterThan(0);
    }
    expect(Object.keys(PRODUCIBLE_TAGS).sort()).toEqual([...types].sort());
  });

  it("every expected tag in the table is declared in PRODUCIBLE_TAGS", () => {
    const all = new Set(Object.values(PRODUCIBLE_TAGS).flat());
    for (const row of rows) {
      if (row.expected) expect(all.has(row.expected)).toBe(true);
    }
  });
});
