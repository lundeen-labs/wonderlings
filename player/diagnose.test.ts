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
    // missing left; visible Expr side sums to 7 but relational answer is 2.
    // Child types 7 (computed the sum) → operator-on-equals.
    name: "equality operator-on-equals (computed the sum)",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 2,
      missing: "left",
    },
    answer: { kind: "count", value: 7 },
    expected: "equality.operator-on-equals",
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
      "clock_time",
      "shape_forge",
      "array_grid",
      "fraction_bar",
      "coin_tray",
      "coordinate_grid",
      "rhyme_match",
      "syllable_drum",
      "sound_sort",
      "sound_boxes",
      "word_build",
      "sentence_build",
      "science_lab",
      "science_sort",
    ];
    for (const t of types) {
      expect(PRODUCIBLE_TAGS[t]).toBeDefined();
      expect(PRODUCIBLE_TAGS[t].length).toBeGreaterThan(0);
    }
    expect(Object.keys(PRODUCIBLE_TAGS).sort()).toEqual([...types].sort());
  });

  it("diagnoses new math, reading, and science misconceptions", () => {
    expect(diagnose({ ...base, id: "m", type: "fact_recall", fact: [3, "*", 4] }, { kind: "count", value: 7 })).toBe("fact.added-not-multiplied");
    expect(diagnose({ ...base, id: "c", type: "coordinate_grid", mode: "plot", gridMax: 10, targetX: 2, targetY: 7 }, { kind: "coords", x: 7, y: 2 })).toBe("coord.swapped-xy");
    expect(diagnose({ ...base, id: "p", type: "array_grid", rows: 3, cols: 4, mode: "perimeter" }, { kind: "count", value: 12 })).toBe("array.area-for-perimeter");
    expect(diagnose({ ...base, id: "w", type: "word_build", mode: "cvc", targetWord: "cat", tiles: ["c", "a", "t"] }, { kind: "text", value: "ca" })).toBe("word.wrong-length");
    expect(
      diagnose(
        {
          ...base,
          id: "l",
          type: "science_lab",
          sim: "push_pull",
          controlLabel: "Push",
          options: [
            { id: "a", label: "A", effect: "e" },
            { id: "b", label: "B", effect: "f" },
          ],
          targetOptionId: "b",
          predictQuestion: "Q",
          observeFact: "O",
          explainOptions: [
            { id: "x", label: "X" },
            { id: "y", label: "Y" },
          ],
          explainAnswerId: "x",
        },
        { kind: "simRun", optionId: "a", explainId: "x" },
      ),
    ).toBe("science.wrong-variable");
  });

  it("every expected tag in the table is declared in PRODUCIBLE_TAGS", () => {
    const all = new Set(Object.values(PRODUCIBLE_TAGS).flat());
    for (const row of rows) {
      if (row.expected) expect(all.has(row.expected)).toBe(true);
    }
  });
});
