import { describe, it, expect } from "vitest";
import fixture from "./cases.json";
import { R } from "./constants";
import { chanceRight, levelTrace, mulberry32, scriptedChildren, simulate } from "./sim";

describe("simulated children (design section 5)", () => {
  const result = simulate();

  it(`settles at least ${R.SIM.settleShare * 100}% of ${R.SIM.children} children within ${R.SIM.settleWithin} questions`, () => {
    expect(result.settledShare).toBeGreaterThanOrEqual(R.SIM.settleShare);
  });

  it(`leaves at most ${R.SIM.under70MaxShare * 100}% under 70% first try over their first ${R.SIM.accWindow} questions`, () => {
    expect(result.under70Share).toBeLessThanOrEqual(R.SIM.under70MaxShare);
  });

  it("holds the gates on another seed too", () => {
    const other = simulate(R.SIM.children, R.SIM.seed + 1);
    expect(other.settledShare).toBeGreaterThanOrEqual(R.SIM.settleShare);
    expect(other.under70Share).toBeLessThanOrEqual(R.SIM.under70MaxShare);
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
    const traces = fixture.cases.filter((c) => c.fn === "levelTrace");
    const scripts = scriptedChildren();
    expect(traces.map((c) => c.in)).toEqual(scripts);
    expect(traces.map((c) => c.out)).toEqual(scripts.map(levelTrace));
  });
});
