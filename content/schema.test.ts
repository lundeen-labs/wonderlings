import { describe, it, expect } from "vitest";
import { parseActivity, safeParseActivity, type ActivityParsed } from "./schema";
import type { Activity } from "../core/types";

const base = {
  skills: ["fluency.make_ten"],
  cpa: "bridge" as const,
  promptAudio: "a",
};

const validMakeTen = {
  ...base,
  id: "make_ten:7",
  type: "make_ten",
  addend: 7,
  cpa: "concrete",
};

describe("activitySchema", () => {
  it("accepts a valid make_ten activity", () => {
    expect(() => parseActivity(validMakeTen)).not.toThrow();
  });

  it("rejects an unknown activity type", () => {
    expect(safeParseActivity({ ...validMakeTen, type: "nope" }).success).toBe(false);
  });

  it("rejects a make_ten with addend out of range", () => {
    expect(safeParseActivity({ ...validMakeTen, addend: 99 }).success).toBe(false);
  });

  it("rejects an activity with no skills", () => {
    expect(safeParseActivity({ ...validMakeTen, skills: [] }).success).toBe(false);
  });

  it("rejects an activity with an unknown/misspelled key (strict)", () => {
    expect(() => parseActivity({ ...validMakeTen, addnd: 3 })).toThrow();
  });

  it("accepts extended math, bridge CPA, multiplication/division, and decimals", () => {
    expect(parseActivity({ ...base, id: "bal:1", type: "balance_equation", left: { left: 3, op: "*", right: 4 }, right: 12, missing: "right", judge: true }).type).toBe("balance_equation");
    expect(parseActivity({ ...base, id: "dec:1", type: "base_ten_compose", value: 12.34, mode: "decimals", grade: "5" }).type).toBe("base_ten_compose");
    expect(parseActivity({ ...base, id: "fact:1", type: "fact_recall", fact: [24, "/", 6] }).type).toBe("fact_recall");
  });

  it("accepts all 14 new Math, Reading, and Science activity types", () => {
    const samples: unknown[] = [
      { ...base, id: "clk:1", type: "clock_time", hour: 3, minute: 15, mode: "read", stepMinutes: 5 },
      { ...base, id: "shp:1", type: "shape_forge", mode: "sides", shapes: ["triangle", "square"], target: 4 },
      { ...base, id: "arr:1", type: "array_grid", rows: 3, cols: 4, mode: "area" },
      { ...base, id: "frc:1", type: "fraction_bar", mode: "add_unlike", numerator: 1, denominator: 2, otherNumerator: 1, otherDenominator: 4 },
      { ...base, id: "cn:1", type: "coin_tray", targetCents: 35, mode: "make", allowed: ["quarter", "dime", "nickel"] },
      { ...base, id: "crd:1", type: "coordinate_grid", mode: "plot", gridMax: 10, targetX: 3, targetY: 7 },
      { ...base, id: "rhy:1", type: "rhyme_match", mode: "rhyme", cue: "cat", choices: [{ id: "hat", label: "hat" }, { id: "sun", label: "sun" }], answerId: "hat" },
      { ...base, id: "syl:1", type: "syllable_drum", mode: "clap", word: "apple", syllables: ["ap", "ple"] },
      { ...base, id: "snd:1", type: "sound_sort", mode: "initial", bins: ["/b/", "/m/"], items: [{ id: "1", word: "bat", bin: "/b/" }] },
      { ...base, id: "box:1", type: "sound_boxes", word: "cat", phonemes: ["k", "a", "t"], boxCount: 3 },
      { ...base, id: "wrd:1", type: "word_build", mode: "cvc", targetWord: "cat", tiles: ["c", "a", "t", "m"] },
      { ...base, id: "snt:1", type: "sentence_build", mode: "build", tokens: ["naps.", "The", "cat"], answerTokens: ["The", "cat", "naps."] },
      {
        ...base,
        id: "lab:1",
        type: "science_lab",
        sim: "push_pull",
        controlLabel: "Force",
        options: [
          { id: "soft", label: "Soft push", effect: "Short roll" },
          { id: "hard", label: "Big push", effect: "Reaches flag" },
        ],
        targetOptionId: "hard",
        predictQuestion: "Which push reaches the flag?",
        observeFact: "A bigger push moves the cart farther.",
        explainOptions: [
          { id: "e1", label: "More force makes a longer roll." },
          { id: "e2", label: "Less force makes a longer roll." },
        ],
        explainAnswerId: "e1",
      },
      { ...base, id: "srt:1", type: "science_sort", domain: "habitats", bins: ["pond", "desert"], items: [{ id: "f1", label: "frog", bin: "pond" }] },
    ];
    for (const s of samples) {
      expect(safeParseActivity(s).success, JSON.stringify(s)).toBe(true);
    }
  });

  it("inferred schema type and the hand-written Activity union are mutually assignable", () => {
    const fromSchema: Activity = {} as ActivityParsed;
    const toSchema: ActivityParsed = {} as Activity;
    void fromSchema;
    void toSchema;
    expect(true).toBe(true);
  });
});
