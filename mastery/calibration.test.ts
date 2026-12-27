import { describe, it, expect } from "vitest";
import { initElo, updateElo, expectedSuccess, fromAttempts, calibrationKey, eloTierNudge } from "./calibration";
import type { Attempt } from "../core/types";

const attempt = (activityId: string, correct: boolean, ts: number): Attempt => ({
  activityId,
  skills: ["s"],
  correct,
  predicted: 0.5,
  ts,
});

describe("mastery/calibration (Elo)", () => {
  it("an unseen item predicts 50% for a fresh learner", () => {
    const m = initElo();
    expect(expectedSuccess(m, "x")).toBeCloseTo(0.5, 6);
  });

  it("a correct answer raises ability and makes that item predict higher next time", () => {
    const m0 = initElo();
    const before = expectedSuccess(m0, "a");
    const m1 = updateElo(m0, "a", true);
    expect(m1.ability).toBeGreaterThan(m0.ability);
    expect(expectedSuccess(m1, "a")).toBeGreaterThan(before);
  });

  it("a wrong answer lowers ability and raises the item's difficulty", () => {
    const m1 = updateElo(initElo(), "a", false);
    expect(m1.ability).toBeLessThan(0);
    expect(m1.difficulty.get("a")).toBeGreaterThan(0); // item got harder
    expect(expectedSuccess(m1, "a")).toBeLessThan(0.5);
  });

  it("replays an attempts trace deterministically in timestamp order", () => {
    const trace: Attempt[] = [
      attempt("easy", true, 3),
      attempt("hard", false, 1),
      attempt("easy", true, 2),
      attempt("hard", false, 4),
    ];
    const m = fromAttempts(trace);
    // The consistently-missed item ends up harder than the consistently-passed one.
    expect(m.difficulty.get("hard")!).toBeGreaterThan(m.difficulty.get("easy")!);
    // Order-independent of array order: same trace shuffled gives the same model.
    const shuffled = [trace[2], trace[0], trace[3], trace[1]];
    const m2 = fromAttempts(shuffled);
    expect(m2.ability).toBeCloseTo(m.ability, 10);
    expect(m2.difficulty.get("hard")!).toBeCloseTo(m.difficulty.get("hard")!, 10);
  });

  it("expected success stays within (0,1)", () => {
    let m = initElo();
    for (let i = 0; i < 50; i++) m = updateElo(m, "a", true);
    expect(expectedSuccess(m, "a")).toBeGreaterThan(0);
    expect(expectedSuccess(m, "a")).toBeLessThan(1);
  });

  it("buckets endless procedural ids into region/kind/tier keys and computes tier nudges", () => {
    expect(calibrationKey("ten_frame_build:5")).toBe("ten_frame_build:5");
    expect(calibrationKey("endless:fact_forest/fact_recall:t4:24+15")).toBe("endless:fact_forest/fact_recall:t4");
    let m = initElo();
    for (let i = 0; i < 6; i++) m = updateElo(m, `endless:fact_forest/fact_recall:t4:${i}+${i + 1}`, false);
    expect(m.difficulty.size).toBe(1);
    expect(eloTierNudge(m, "fact_forest/fact_recall", 4)).toBe(-1);
    expect(eloTierNudge(m, "fact_forest/fact_recall", 7)).toBe(0);
  });
});
