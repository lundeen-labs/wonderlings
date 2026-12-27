import { describe, it, expect } from "vitest";
import {
  MAX_ENDLESS_TIER,
  computeLadderState,
  cpaForTier,
  endlessLevel,
  formatEndlessId,
  parseEndlessId,
} from "./ladder";
import type { Attempt } from "../core/types";

function makeAttempt(activityId: string, correct: boolean, ts: number, skills = ["fluency.add_within_20"]): Attempt {
  return { activityId, skills, correct, predicted: 0.8, ts };
}

describe("mastery/ladder (Kaernbach 80% staircase)", () => {
  it("parses and formats procedural endless ids deterministically", () => {
    const id = formatEndlessId("fact_forest/fact_recall", 4, "17+5");
    expect(id).toBe("endless:fact_forest/fact_recall:t4:17+5");
    expect(parseEndlessId(id)).toEqual({
      slotKey: "fact_forest/fact_recall",
      regionId: "fact_forest",
      kindSlug: "fact_recall",
      tier: 4,
      signature: "17+5",
    });
    expect(parseEndlessId("fact:3+5")).toBeNull();
  });

  it("keeps level monotone non-decreasing even when the learner misses", () => {
    const attempts: Attempt[] = [
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "a"), true, 1),
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "b"), true, 2),
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "c"), true, 3),
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "d"), true, 4),
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "e"), true, 5), // finishes level 1 -> level 2
    ];
    const atL2 = computeLadderState("fact_forest", ["fluency.add_within_20"], attempts, {});
    expect(atL2.level).toBe(2);

    // Three consecutive misses lower hidden tier rating, NEVER visible level.
    attempts.push(
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "f"), false, 6),
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "g"), false, 7),
      makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, "h"), false, 8),
    );
    const afterMisses = computeLadderState("fact_forest", ["fluency.add_within_20"], attempts, {});
    expect(afterMisses.level).toBe(2);
    expect(afterMisses.rating).toBeLessThan(atL2.rating);
  });

  it("converges difficulty near ~80% equilibrium and caps tiers in 1..MAX_ENDLESS_TIER", () => {
    const attempts: Attempt[] = [];
    for (let i = 0; i < 40; i++) {
      attempts.push(makeAttempt(formatEndlessId("fact_forest/fact_recall", 5, `x${i}`), true, i + 1));
    }
    const top = computeLadderState("fact_forest", ["fluency.add_within_20"], attempts, {
      "fluency.add_within_20": { pKnown: 0.99 },
    });
    expect(top.baseTier).toBe(MAX_ENDLESS_TIER);
    expect(top.cpa).toBe("abstract");

    // 4-hit + 1-miss cycle keeps rating balanced (zero net drift per 5 trials at 80%).
    const balanced: Attempt[] = [];
    for (let i = 0; i < 20; i++) {
      const ok = i % 5 !== 4;
      balanced.push(makeAttempt(formatEndlessId("fact_forest/fact_recall", 3, `b${i}`), ok, i + 1));
    }
    const mid = computeLadderState("fact_forest", ["fluency.add_within_20"], balanced, {
      "fluency.add_within_20": { pKnown: 0.96 },
    });
    expect(mid.baseTier).toBe(4);
  });

  it("maps tiers cleanly to concrete, pictorial, abstract", () => {
    expect(cpaForTier(1)).toBe("concrete");
    expect(cpaForTier(2)).toBe("concrete");
    expect(cpaForTier(3)).toBe("pictorial");
    expect(cpaForTier(5)).toBe("pictorial");
    expect(cpaForTier(6)).toBe("abstract");
    expect(endlessLevel(0)).toBe(1);
    expect(endlessLevel(5)).toBe(2);
  });
});
