import { describe, it, expect } from "vitest";
import { MASTERY_THRESHOLD } from "../core/constants";
import { pKnownAfterFailedCheck, probablyRow, stepOneHeld } from "./checks";
import { halfOfLevel, levelIndex, peakAfter } from "./level";
import { roundSummary } from "./rounds";
import { thinkingLine } from "./thinking";

describe("rule helpers the session and later steps call", () => {
  it("plays x.0 on the easier half of a skill's questions and x.5 on the harder half", () => {
    expect(halfOfLevel(levelIndex("2.0") ?? -1)).toBe("first");
    expect(halfOfLevel(levelIndex("2.5") ?? -1)).toBe("second");
  });

  it("keeps the peak when a level drops, and raises it when a level climbs", () => {
    expect(peakAfter({ level: "2.0", peak: "2.5" }, levelIndex("1.5") ?? -1)).toBe("2.5");
    expect(peakAfter({ level: "2.0" }, levelIndex("2.5") ?? -1)).toBe("2.5");
    expect(peakAfter(undefined, levelIndex("1.0") ?? -1)).toBe("1.0");
  });

  it("holds step one to the web rule: 95% and the range shown", () => {
    const ladders = new Map([["s", ["a", "b", "c", "d"]]]);
    const all = new Map([["s", new Set(["a", "b", "c", "d"])]]);
    expect(stepOneHeld("s", 0.96, all, ladders, new Map())).toBe(true);
    expect(stepOneHeld("s", 0.9, all, ladders, new Map())).toBe(false);
    expect(stepOneHeld("s", 0.96, new Map([["s", new Set(["a"])]]), ladders, new Map())).toBe(false);
  });

  it("gives a probably-known skill one spot question now, never held", () => {
    expect(probablyRow("s", 5)).toEqual({ skill: "s", stage: "probably", dueAt: 5, right: 0, wrong: 0, everHeld: false, from: "warmup" });
  });

  it("drops a failed check just under step one, so the skill is learned again", () => {
    expect(pKnownAfterFailedCheck(0.97)).toBeLessThan(MASTERY_THRESHOLD);
    expect(pKnownAfterFailedCheck(0.5)).toBe(0.5);
  });

  it("shows only the round's own count, and frames the thinking line by its step", () => {
    expect(roundSummary(12)).toEqual({ count: 12 });
    expect(thinkingLine("guess_first", "Which basket will have more?")).toBe("Guess first: Which basket will have more?");
  });
});
