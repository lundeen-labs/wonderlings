import { describe, it, expect } from "vitest";
import fixture from "./cases.json";
import { R } from "./constants";
import { chanceRight, levelTrace, mulberry32, scriptedChildren, simulate } from "./sim";

const S = R.SIM;
const K2 = { grades: S.placeableGrades }; // K-2: the grades the math warm-up can place and the math content reaches

describe("simulated children (design section 5)", () => {
  const result = simulate(S.children, S.seed, K2);

  it(`settles at least ${S.settleShare * 100}% of ${S.children} K-2 children within ${S.settleWithin} play questions after the 6 warm-up questions`, () => {
    expect(result.settledShare).toBeGreaterThanOrEqual(S.settleShare);
  });

  it(`leaves at most ${S.under70MaxShare * 100}% under 70% first try over their first ${S.accWindow} questions`, () => {
    expect(result.under70Share).toBeLessThanOrEqual(S.under70MaxShare);
  });

  it(`asks at least ${S.exactShareMin * 100}% of play questions at the child's exact target level (the level's wobble stays visible)`, () => {
    expect(result.exactShare).toBeGreaterThanOrEqual(S.exactShareMin);
  });

  it("holds the gates on another seed too", () => {
    const other = simulate(S.children, S.seed + 1, K2);
    expect(other.settledShare).toBeGreaterThanOrEqual(S.settleShare);
    expect(other.under70Share).toBeLessThanOrEqual(S.under70MaxShare);
  });

  for (const steepness of S.steepnessSweep) {
    it(`holds both gates at model steepness ${steepness}`, () => {
      const r = simulate(S.children, S.seed, { ...K2, steepness });
      expect(r.settledShare).toBeGreaterThanOrEqual(S.settleShare);
      expect(r.under70Share).toBeLessThanOrEqual(S.under70MaxShare);
    });
  }

  it("keeps K-5 children out of the under-70% band too (they cannot settle above 2.0: no warm-up or math items there yet)", () => {
    expect(simulate(S.children, S.seed).under70Share).toBeLessThanOrEqual(S.under70MaxShare);
  });

  it("models 80% first try at the child's own level", () => {
    expect(chanceRight(4, 4)).toBeCloseTo(0.8, 10);
    expect(chanceRight(4, 3)).toBeGreaterThan(0.9);
    expect(chanceRight(4, 5)).toBeLessThan(0.6);
  });

  it("is seeded: the same seed gives the same draws", () => {
    const a = mulberry32(5);
    const b = mulberry32(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("shares exactly the scripted children it makes as rule cases, so Godot replays the same ones", () => {
    const traces = fixture.cases.filter((c) => c.fn === "levelTrace" && c.id.startsWith("scripted child"));
    const scripts = scriptedChildren();
    expect(traces.map((c) => c.in)).toEqual(scripts);
    expect(traces.map((c) => c.out)).toEqual(scripts.map(levelTrace));
  });
});
