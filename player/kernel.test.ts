import { describe, it, expect } from "vitest";
import { gradeAnswer } from "./kernel";
import type { Activity } from "../core/types";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

describe("gradeAnswer", () => {
  it("grades ten_frame_build by count == target", () => {
    const a: Activity = { ...base, id: "1", type: "ten_frame_build", target: 7, frames: 1 };
    expect(gradeAnswer(a, { kind: "count", value: 7 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 6 }).correct).toBe(false);
    expect(gradeAnswer(a, { kind: "position", value: 7 }).correct).toBe(false);
  });

  it("grades make_ten as the complement of the addend", () => {
    const a: Activity = { ...base, id: "2", type: "make_ten", addend: 7 };
    expect(gradeAnswer(a, { kind: "count", value: 3 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 7 }).correct).toBe(false);
  });

  it("grades compare_quantity choice", () => {
    const a: Activity = { ...base, id: "3", type: "compare_quantity", a: 8, b: 5 };
    expect(gradeAnswer(a, { kind: "choice", value: "a" }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "choice", value: "b" }).correct).toBe(false);
    const eq: Activity = { ...base, id: "4", type: "compare_quantity", a: 5, b: 5 };
    expect(gradeAnswer(eq, { kind: "choice", value: "equal" }).correct).toBe(true);
  });

  it("grades base_ten_compose including hundreds and decimals", () => {
    const a: Activity = { ...base, id: "5", type: "base_ten_compose", value: 34 };
    expect(gradeAnswer(a, { kind: "compose", tens: 3, ones: 4 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "compose", tens: 4, ones: 3 }).correct).toBe(false);

    const d: Activity = { ...base, id: "5d", type: "base_ten_compose", value: 12.34, mode: "decimals" };
    expect(gradeAnswer(d, { kind: "compose", tens: 1, ones: 2, tenths: 3, hundredths: 4 }).correct).toBe(true);
  });

  it("grades number_line_jump by landing position", () => {
    const a: Activity = { ...base, id: "6", type: "number_line_jump", start: 2, target: 9 };
    expect(gradeAnswer(a, { kind: "position", value: 9 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "position", value: 8 }).correct).toBe(false);
  });

  it("grades fact_recall for +, -, *, and /", () => {
    expect(gradeAnswer({ ...base, id: "7", type: "fact_recall", fact: [6, "+", 7] }, { kind: "count", value: 13 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "8", type: "fact_recall", fact: [9, "-", 4] }, { kind: "count", value: 5 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "8m", type: "fact_recall", fact: [6, "*", 7] }, { kind: "count", value: 42 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "8d", type: "fact_recall", fact: [24, "/", 6] }, { kind: "count", value: 4 }).correct).toBe(true);
  });

  it("grades balance_equation fill-in and true/false judge mode", () => {
    const a: Activity = {
      ...base,
      id: "9",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    };
    expect(gradeAnswer(a, { kind: "count", value: 7 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 8 }).correct).toBe(false);

    const j: Activity = { ...a, id: "9j", right: 8, judge: true };
    expect(gradeAnswer(j, { kind: "choice", value: "false" }).correct).toBe(true);
    expect(gradeAnswer(j, { kind: "choice", value: "true" })).toEqual({ correct: false, misconceptionTag: "equality.false-judgment" });
  });

  it("grades all 14 new Math, Reading, and Science activity types", () => {
    expect(gradeAnswer({ ...base, id: "clk", type: "clock_time", hour: 3, minute: 30, mode: "read" }, { kind: "time", hour: 3, minute: 30 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "clk2", type: "clock_time", hour: 2, minute: 0, mode: "elapsed", elapsedMinutes: 45 }, { kind: "count", value: 45 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "shp", type: "shape_forge", mode: "sides", shapes: ["triangle", "square"], target: 4 }, { kind: "count", value: 4 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "arr", type: "array_grid", rows: 3, cols: 4, mode: "perimeter" }, { kind: "count", value: 14 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "vol", type: "array_grid", rows: 2, cols: 3, layers: 4, mode: "volume" }, { kind: "count", value: 24 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "frc", type: "fraction_bar", mode: "equivalent", numerator: 1, denominator: 2 }, { kind: "fraction", numerator: 2, denominator: 4 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "frc2", type: "fraction_bar", mode: "add_unlike", numerator: 1, denominator: 2, otherNumerator: 1, otherDenominator: 4 }, { kind: "fraction", numerator: 3, denominator: 4 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "cn", type: "coin_tray", targetCents: 35, mode: "make" }, { kind: "count", value: 35 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "crd", type: "coordinate_grid", mode: "plot", gridMax: 10, targetX: 4, targetY: 2 }, { kind: "coords", x: 4, y: 2 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "rhy", type: "rhyme_match", mode: "rhyme", cue: "cat", choices: [{ id: "hat", label: "hat" }, { id: "sun", label: "sun" }], answerId: "hat" }, { kind: "choice", value: "hat" }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "syl", type: "syllable_drum", mode: "clap", word: "apple", syllables: ["ap", "ple"] }, { kind: "count", value: 2 }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "snd", type: "sound_sort", mode: "initial", bins: ["/b/", "/m/"], items: [{ id: "1", word: "bat", bin: "/b/" }, { id: "2", word: "mat", bin: "/m/" }] }, { kind: "sort", bins: [["1"], ["2"]], counts: [1, 1] }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "box", type: "sound_boxes", word: "cat", phonemes: ["k", "a", "t"], boxCount: 3 }, { kind: "sequence", value: ["k", "a", "t"] }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "wrd", type: "word_build", mode: "cvc", targetWord: "cat", tiles: ["c", "a", "t"] }, { kind: "sequence", value: ["c", "a", "t"] }).correct).toBe(true);
    expect(gradeAnswer({ ...base, id: "snt", type: "sentence_build", mode: "build", tokens: ["naps.", "The", "cat"], answerTokens: ["The", "cat", "naps."] }, { kind: "sequence", value: ["The", "cat", "naps."] }).correct).toBe(true);
    expect(
      gradeAnswer(
        {
          ...base,
          id: "lab",
          type: "science_lab",
          sim: "push_pull",
          controlLabel: "Push",
          options: [
            { id: "soft", label: "Soft", effect: "Short" },
            { id: "hard", label: "Hard", effect: "Far" },
          ],
          targetOptionId: "hard",
          predictQuestion: "Which?",
          observeFact: "Farther.",
          explainOptions: [
            { id: "a", label: "More force" },
            { id: "b", label: "Less force" },
          ],
          explainAnswerId: "a",
        },
        { kind: "simRun", optionId: "hard", explainId: "a" },
      ).correct,
    ).toBe(true);
    expect(
      gradeAnswer(
        { ...base, id: "srt", type: "science_sort", domain: "habitats", bins: ["pond", "desert"], items: [{ id: "f", label: "frog", bin: "pond" }] },
        { kind: "sort", bins: [["f"], []], counts: [1, 0] },
      ).correct,
    ).toBe(true);
  });

  it("attaches a misconception tag to a wrong answer (and none to a correct one)", () => {
    const tf: Activity = { ...base, id: "10", type: "ten_frame_build", target: 7, frames: 1 };
    expect(gradeAnswer(tf, { kind: "count", value: 6 })).toEqual({
      correct: false,
      misconceptionTag: "tenframe.off-by-one",
    });
    expect(gradeAnswer(tf, { kind: "count", value: 7 }).misconceptionTag).toBeUndefined();

    const bt: Activity = { ...base, id: "11", type: "base_ten_compose", value: 34 };
    expect(gradeAnswer(bt, { kind: "compose", tens: 4, ones: 3 }).misconceptionTag).toBe("baseten.tens-ones-swapped");

    const fr: Activity = { ...base, id: "12", type: "fact_recall", fact: [9, "-", 4] };
    expect(gradeAnswer(fr, { kind: "count", value: 13 }).misconceptionTag).toBe("fact.added-not-subtracted");
    expect(gradeAnswer(fr, { kind: "count", value: 5 }).misconceptionTag).toBeUndefined();
  });
});
