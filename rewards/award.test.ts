import { describe, it, expect } from "vitest";
import { earnedWonderlings, newlyEarned } from "./award";
import type { MasteryState } from "../mastery/select";
import { MASTERY_THRESHOLD } from "../core/constants";

const MASTERED = { pKnown: MASTERY_THRESHOLD };
const LEARNING = { pKnown: MASTERY_THRESHOLD - 0.01 };

describe("rewards/award", () => {
  it("earns nothing from empty mastery state", () => {
    expect(earnedWonderlings({})).toEqual([]);
  });

  it("earns a Wonderling exactly when its skill crosses the mastery threshold", () => {
    const justBelow: MasteryState = { "number_sense.count": LEARNING };
    expect(earnedWonderlings(justBelow)).toEqual([]);

    const atThreshold: MasteryState = { "number_sense.count": MASTERED };
    const earned = earnedWonderlings(atThreshold);
    expect(earned.map((m) => m.id)).toEqual(["tally"]);
  });

  it("earns multiple Wonderlings as multiple skills are mastered", () => {
    const mastery: MasteryState = {
      "number_sense.count": MASTERED,
      "fluency.add_within_20": MASTERED,
      "place_value.teen": LEARNING,
    };
    expect(earnedWonderlings(mastery).map((m) => m.id).sort()).toEqual(["sumo", "tally"]);
  });

  it("newlyEarned excludes already-owned Wonderlings", () => {
    const mastery: MasteryState = {
      "number_sense.count": MASTERED,
      "fluency.add_within_20": MASTERED,
    };
    const owned = new Set(["tally"]);
    const fresh = newlyEarned(mastery, owned);
    expect(fresh.map((m) => m.id)).toEqual(["sumo"]);
  });

  it("newlyEarned returns nothing once everything earned is owned", () => {
    const mastery: MasteryState = { "number_sense.count": MASTERED };
    expect(newlyEarned(mastery, new Set(["tally"]))).toEqual([]);
  });
});
