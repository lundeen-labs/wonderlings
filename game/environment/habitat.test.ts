import { describe, expect, it } from "vitest";
import { JUNGLE_IDS, NATIVE_IDS } from "../characters/types";
import {
  ANIMAL_HABITATS,
  habitatFor,
  habitatPoseStyle,
  isAquaticHabitat,
  reactionForDisturbance,
} from "./habitat";

const ALL_CAST = [...JUNGLE_IDS, ...NATIVE_IDS];

describe("ecological animal-habitat engine", () => {
  it("defines habitat locomotion and water profiles for all 67 cast animals", () => {
    for (const id of ALL_CAST) {
      expect(ANIMAL_HABITATS[id], `missing habitat for ${id}`).toBeDefined();
    }
    expect(Object.keys(ANIMAL_HABITATS)).toHaveLength(67);
    expect(habitatFor("unknown").move).toBe("walk");
  });

  it("identifies aquatic inhabitants correctly across biomes", () => {
    expect(isAquaticHabitat("clementine", "reef")).toBe(true);
    expect(isAquaticHabitat("shelly", "reef")).toBe(true);
    expect(isAquaticHabitat("rhythm", "jungle")).toBe(true);
    expect(isAquaticHabitat("bella", "polar")).toBe(true);
    expect(isAquaticHabitat("palette", "jungle")).toBe(false);
    expect(isAquaticHabitat("rosie", "desert")).toBe(false);
  });

  it("keeps pose completely stationary under reduced motion / calm mode", () => {
    for (const id of ["rhythm", "bluebell", "zen", "newton", "lumi"]) {
      expect(habitatPoseStyle(id, "jungle", 5.2, 1.2, true)).toEqual({
        dx: 0,
        dy: 0,
        rotDeg: 0,
        scaleX: 1,
        scaleY: 1,
      });
    }
  });

  it("holds grounded neutral pose across all gaits and biomes without motion-sickness transforms", () => {
    for (const [id, biome, inviting] of [
      ["inky", "reef", false],
      ["newton", "jungle", false],
      ["newton", "jungle", true],
      ["orbit", "space", false],
      ["bluebell", "sky", true],
    ] as const) {
      expect(habitatPoseStyle(id, biome, 1.1, 0.5, false, 0, inviting)).toEqual({
        dx: 0,
        dy: 0,
        rotDeg: 0,
        scaleX: 1,
        scaleY: 1,
      });
    }
  });

  it("selects ecological disturbance reactions within radius and ignores far taps", () => {
    expect(reactionForDisturbance("newton", "jungle", 0.6, "tap")).toBeNull();
    expect(reactionForDisturbance("newton", "jungle", 0.04, "tap")?.state).toBe("welcome");
    expect(reactionForDisturbance("rhythm", "jungle", 0.2, "tap")?.state).toBe("celebrate1");
    expect(reactionForDisturbance("palette", "jungle", 0.2, "tap")?.state).toBe("hint");
    expect(reactionForDisturbance("rosie", "desert", 0.2, "tap")?.state).toBe("attention");
    expect(reactionForDisturbance("bluebell", "sky", 0.5, "gust")?.state).toBe("hint");
    expect(reactionForDisturbance("rosie", "desert", 0.5, "gust")).toBeNull();
  });
});
