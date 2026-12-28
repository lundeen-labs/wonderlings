import { describe, expect, it } from "vitest";
import { acknowledgePlayer, ANIMAL_PROFILES, createAnimalBrain, stepAnimalBrain } from "./animalBehavior";

describe("per-animal autonomous AI behavior loops", () => {
  it("staggers independent animal clocks rather than triggering in lockstep", () => {
    const t0 = 10_000;
    const beaker = createAnimalBrain("beaker", t0);
    const atlas = createAnimalBrain("atlas", t0);
    expect(beaker.nextAtMs).not.toBe(atlas.nextAtMs);
  });

  it("cycles non-repeating autonomous actions from each animal's own repertoire", () => {
    expect(ANIMAL_PROFILES.beaker.minIdleMs).toBeGreaterThanOrEqual(14_000);
    let brain = createAnimalBrain("beaker", 0);
    const seen: string[] = [];
    for (let t = 500; t <= 90_000; t += 500) {
      const { brain: next, action } = stepAnimalBrain(brain, t, false);
      brain = next;
      if (action) seen.push(action);
    }
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(new Set(seen).size).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]).not.toBe(seen[i - 1]);
    }
  });

  it("holds cooldowns while busy and resets autonomously when player greets", () => {
    const brain = createAnimalBrain("rhythm", 1000);
    const busyStep = stepAnimalBrain(brain, 9999, true);
    expect(busyStep.action).toBeNull();

    const greet = acknowledgePlayer(brain, 2000);
    expect(greet.action).toBe("welcome");
    expect(greet.brain.nextAtMs).toBe(2000 + ANIMAL_PROFILES.rhythm.maxIdleMs);
  });
});
