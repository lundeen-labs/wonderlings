import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";
import { gatedPKnown, rangeShown, rungCost, skillLadders, solvedFromAttempts } from "./evidence";

const items = Array.from({ length: 9 }, (_, i) => ({
  id: `t:${i + 1}`,
  type: "ten_frame_build",
  target: i + 1,
  frames: 1,
  skills: ["number_sense.count"],
  cpa: "concrete",
  promptAudio: "a",
})) as Activity[];
const ladders = skillLadders(items);
const solved = (...ids: number[]) =>
  solvedFromAttempts(ids.map((n) => ({ activityId: `t:${n}`, skills: ["number_sense.count"] as const, correct: true })));

describe("mastery evidence", () => {
  it("three right answers on the easiest items are not range", () => {
    expect(rangeShown("number_sense.count", solved(1, 2, 1), ladders)).toBe(false);
  });

  it("four different items reaching the hardest third are range", () => {
    expect(rangeShown("number_sense.count", solved(1, 3, 6, 9), ladders)).toBe(true);
    expect(rangeShown("number_sense.count", solved(1, 2, 3, 4), ladders)).toBe(false);
  });

  it("counts only items still on the skill's ladder: a save's retagged or removed ids are no evidence", () => {
    const stale = solvedFromAttempts(
      ["fact:7-3", "fact:9-4", "fact:12-5", "t:9"].map((activityId) => ({ activityId, skills: ["number_sense.count"], correct: true })),
    );
    expect(rangeShown("number_sense.count", stale, ladders)).toBe(false); // one current item, not four
    expect(rungCost(items[0], stale, ladders)).toBe(rungCost(items[0], solved(9), ladders)); // the rung is set by t:9 alone
  });

  it("counts a kept (no longer served) item a save solved toward the range, but never as the hardest third", () => {
    const kept = new Map([["number_sense.count", ["old:1", "old:2", "old:3"]]]);
    const withOld = solvedFromAttempts(
      ["old:1", "old:2", "old:3", "t:2"].map((activityId) => ({ activityId, skills: ["number_sense.count"], correct: true })),
    );
    expect(rangeShown("number_sense.count", withOld, ladders)).toBe(false); // without the kept list: one current item
    expect(rangeShown("number_sense.count", withOld, ladders, kept)).toBe(false); // four items, none from the hardest third
    withOld.get("number_sense.count")?.add("t:9");
    expect(rangeShown("number_sense.count", withOld, ladders, kept)).toBe(true);
    expect(rungCost(items[8], withOld, ladders, kept)).toBeLessThan(rungCost(items[8], withOld, ladders)); // the old solves move the rung up
  });

  it("holds P(known) just under the threshold until the range is shown, and never un-masters", () => {
    expect(gatedPKnown(0.9, 0.98, false)).toBeLessThan(MASTERY_THRESHOLD);
    expect(gatedPKnown(0.9, 0.98, true)).toBe(0.98);
    expect(gatedPKnown(0.97, 0.98, false)).toBe(0.98);
  });

  it("ranks the next rung up the ladder ahead of the solved easiest item", () => {
    const s = solved(1);
    expect(rungCost(items[3], s, ladders)).toBeLessThan(rungCost(items[0], s, ladders));
  });
});
