import { describe, it, expect, vi } from "vitest";
import {
  SIM_CATALOG,
  checkNgssCopy,
  containsDaylightHours,
  containsTemperatureNumber,
  evaluateFairTest,
  simulateScienceRun,
} from "./scienceSim";
import type { ScienceSimKind } from "../../core/types";

const ALL_SIMS: ScienceSimKind[] = [
  "push_pull",
  "ramp_target",
  "sun_shade",
  "heat_change",
  "light_beam",
  "sound_signal",
  "plant_needs",
  "fair_plant_test",
  "weather_forecast",
  "sky_cycle",
  "erosion_defense",
];

describe("scienceSim", () => {
  it("defines metadata for all 11 science sims", () => {
    expect(Object.keys(SIM_CATALOG).sort()).toEqual([...ALL_SIMS].sort());
    for (const sim of ALL_SIMS) {
      expect(SIM_CATALOG[sim].ngss.length).toBeGreaterThan(0);
      expect(SIM_CATALOG[sim].title.length).toBeGreaterThan(0);
    }
  });

  it("is deterministic across repeated calls for all 11 sims", () => {
    const spy = vi.fn(simulateScienceRun);
    for (const sim of ALL_SIMS) {
      const a = spy(sim, "Strong test", "Clear outcome observed");
      const b = spy(sim, "Strong test", "Clear outcome observed");
      expect(a).toEqual(b);
      expect(a.levelPct).toBeGreaterThanOrEqual(0);
      expect(a.levelPct).toBeLessThanOrEqual(100);
    }
    expect(spy).toHaveBeenCalledTimes(ALL_SIMS.length * 2);
  });

  it("enforces NGSS K-2 assessment boundaries on temperature numbers and daylight hours", () => {
    expect(containsTemperatureNumber("It got to 72°F in the sun")).toBe(true);
    expect(containsTemperatureNumber("20 degrees warmer")).toBe(true);
    expect(containsTemperatureNumber("Warmer in sunlight, cooler in shade")).toBe(false);
    expect(checkNgssCopy("sun_shade", "75°F on the rock").ok).toBe(false);
    expect(checkNgssCopy("heat_change", "30 degrees").ok).toBe(false);
    expect(checkNgssCopy("sun_shade", "Cooler under the leaf canopy").ok).toBe(true);

    expect(containsDaylightHours("There are 14 hours of daylight")).toBe(true);
    expect(containsDaylightHours("Longer daylight bar in summer")).toBe(false);
    expect(checkNgssCopy("sky_cycle", "12 hours today").ok).toBe(false);
    expect(checkNgssCopy("sky_cycle", "Stars appear in the night sky").ok).toBe(true);
  });

  it("evaluates fair tests with single-variable control", () => {
    const fair = evaluateFairTest(["water"], ["light", "soil"]);
    expect(fair.fair).toBe(true);
    expect(fair.changedCount).toBe(1);

    const unfair = evaluateFairTest(["water", "light"], ["soil"]);
    expect(unfair.fair).toBe(false);
    expect(unfair.changedCount).toBe(2);

    const none = evaluateFairTest([], ["water", "light"]);
    expect(none.fair).toBe(false);
    expect(none.changedCount).toBe(0);

    const runFair = simulateScienceRun("fair_plant_test", "Water only", "Both pots get equal sunlight");
    expect(runFair.fairTest?.fair).toBe(true);
    const runUnfair = simulateScienceRun("fair_plant_test", "Water and sun", "Changed both variables");
    expect(runUnfair.fairTest?.fair).toBe(false);
  });

  it("returns explicit soil-loss percentages for erosion_defense", () => {
    const bare = simulateScienceRun("erosion_defense", "Bare soil", "No cover during rain");
    const roots = simulateScienceRun("erosion_defense", "Grass roots", "Roots grip the bank");
    const rocks = simulateScienceRun("erosion_defense", "Rock dam", "Stones block runoff");
    expect(bare.soilLossPct).toBeGreaterThan(roots.soilLossPct ?? 0);
    expect(roots.soilLossPct).toBeGreaterThan(rocks.soilLossPct ?? 0);
    expect(rocks.relativeTag).toContain("% soil lost");
  });

  it("models light_beam outcomes across glass, wax paper, and wood", () => {
    expect(simulateScienceRun("light_beam", "Clear glass", "Passes through").visualState).toBe("clear");
    expect(simulateScienceRun("light_beam", "Wax paper", "Soft glow").visualState).toBe("soft");
    expect(simulateScienceRun("light_beam", "Wood board", "Creates shadow").visualState).toBe("blocked");
  });
});
