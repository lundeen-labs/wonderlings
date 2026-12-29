import { describe, it, expect } from "vitest";
import { predictSuccess, selectNextItem, type MasteryState } from "./select";
import type { Activity, SkillId } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";

const item = (id: string, skill: string, skills?: SkillId[]): Activity => ({
  id,
  type: "make_ten",
  addend: 5,
  skills: skills ?? [skill],
  cpa: "concrete",
  promptAudio: "a",
});

describe("item selection", () => {
  it("predictSuccess increases with pKnown", () => {
    const low = predictSuccess({ pKnown: 0.1 });
    const high = predictSuccess({ pKnown: 0.9 });
    expect(high).toBeGreaterThan(low);
  });

  it("returns null when there are no candidates", () => {
    expect(selectNextItem([], {})).toBeNull();
  });

  it("picks the item whose predicted success is closest to the band midpoint (0.8)", () => {
    const candidates = [item("easy", "s_easy"), item("target", "s_target"), item("hard", "s_hard")];
    // pKnown chosen so predicted success is ~0.99 / ~0.80 / ~0.30
    const mastery: MasteryState = {
      s_easy: { pKnown: 0.99 },
      s_target: { pKnown: 0.857 },
      s_hard: { pKnown: 0.15 },
    };
    const chosen = selectNextItem(candidates, mastery);
    expect(chosen?.id).toBe("target");
  });

  it("blends in observed item difficulty (Elo) when a predictor is supplied", () => {
    // Two candidates on the same skill (identical BKT prediction). The Elo
    // predictor says "near" is right at the band midpoint and "far" is too easy,
    // so the difficulty-aware selector must prefer "near".
    const candidates = [item("near", "number_sense.count"), item("far", "number_sense.count")];
    candidates[0].skills = ["number_sense.count"];
    candidates[1].skills = ["number_sense.cardinality"];
    const elo = (a: Activity) => (a.id === "near" ? 0.8 : 0.99);
    const chosen = selectNextItem(candidates, {}, undefined, elo);
    expect(chosen?.id).toBe("near");
  });

  it("uses the BKT prior for skills with no recorded state", () => {
    const chosen = selectNextItem([item("x", "unseen")], {});
    expect(chosen?.id).toBe("x");
  });

  it("never selects an item whose skill is locked (prereqs unmastered)", () => {
    // Nothing mastered => only root skills (no prereqs) are unlocked.
    // place_value.two_digit has a prereq chain, so it is locked.
    const candidates = [
      item("locked", "place_value.two_digit"),
      item("root", "number_sense.count"),
    ];
    const chosen = selectNextItem(candidates, {});
    expect(chosen?.id).toBe("root");
  });

  it("never selects an item all of whose skills are already mastered", () => {
    // Both skills are unlocked roots; one is mastered, the other is not.
    const candidates = [
      item("mastered", "number_sense.count"),
      item("fresh", "number_sense.count"),
    ];
    // Distinct skills so only one is in the mastered set.
    candidates[0].skills = ["number_sense.count"];
    candidates[1].skills = ["number_sense.cardinality"];
    const mastery: MasteryState = {
      "number_sense.count": { pKnown: MASTERY_THRESHOLD },
    };
    const chosen = selectNextItem(candidates, mastery);
    expect(chosen?.id).toBe("fresh");
  });

  it("returns null when every candidate's skills are already mastered", () => {
    const candidates = [
      item("a", "number_sense.count"),
      item("b", "number_sense.cardinality"),
    ];
    const mastery: MasteryState = {
      "number_sense.count": { pKnown: 1 },
      "number_sense.cardinality": { pKnown: 1 },
    };
    expect(selectNextItem(candidates, mastery)).toBeNull();
  });

  it("enforces intraPlaceSkills prerequisites even when bypassLocks is true", () => {
    const intra = new Set(["subtraction.take_away_10", "subtraction.part_whole"]);
    const candidates = [
      item("part_whole", "subtraction.part_whole"),
      item("take_away", "subtraction.take_away_10"),
    ];
    // Cross-place prereq `number_sense.cardinality` is bypassed, but intra-place prereq
    // `subtraction.take_away_10` must be mastered before `subtraction.part_whole`.
    expect(selectNextItem(candidates, {}, undefined, undefined, true, undefined, intra)?.id).toBe("take_away");

    const afterFirst: MasteryState = { "subtraction.take_away_10": { pKnown: MASTERY_THRESHOLD } };
    expect(selectNextItem(candidates, afterFirst, undefined, undefined, true, undefined, intra)?.id).toBe("part_whole");
  });
});
