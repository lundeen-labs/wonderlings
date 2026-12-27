import { describe, it, expect } from "vitest"; // test runner functions
import { HOME_OF, MATERIALS, NEEDS, PROPERTY_VALUES, habitatsCorrect, materialsSorted, needsMet, organismMood } from "./scienceTables"; // the science tables and checks under test

describe("S12 Give It What It Needs (K-LS1-1)", () => { // suite: needs of living things
  it("plants need water and light, never food; animals need food and water", () => { // test: plants and animals need the right things
    for (const plant of ["sunflower", "bean_plant"] as const) { // each plant
      expect(NEEDS[plant]).toContain("water"); // every plant needs water
      expect(NEEDS[plant]).toContain("sunlight"); // and light
      expect(NEEDS[plant]).not.toContain("food"); // plants make their own food
    }
    for (const animal of ["rabbit", "robin", "ladybug"] as const) { // each animal
      expect(NEEDS[animal]).toEqual(expect.arrayContaining(["water", "food"])); // every animal needs food and water
    }
  });

  it("is met only by exactly the needs, in any order, and droops otherwise (never dies)", () => { // test: needs met only by exactly the needs
    expect(needsMet("sunflower", ["sunlight", "water"])).toBe(true); // order does not matter
    expect(needsMet("sunflower", ["water"])).toBe(false); // a need missing
    expect(needsMet("sunflower", ["water", "sunlight", "food"])).toBe(false); // something extra that is not a need
    expect(organismMood("rabbit", [])).toBe("drooping"); // the worst it ever gets
  });
});

describe("S13 Who Lives Where? (K-ESS3-1)", () => { // suite: habitats
  it("accepts every creature in its home and nothing else", () => { // test: every creature in its own home
    expect(habitatsCorrect({ frog: "pond", owl: "forest", mole: "burrow" })).toBe(true); // all right
    expect(habitatsCorrect({ frog: "forest" })).toBe(false); // a frog needs water
    expect(new Set(Object.values(HOME_OF))).toEqual(new Set(["forest", "pond", "burrow"])); // every home has creatures
  });
});

describe("S8 Materials Market (2-PS1-1)", () => { // suite: materials
  it("gives every object one value of each property, from the allowed words", () => { // test: every object has one allowed value per property
    for (const [object, props] of Object.entries(MATERIALS)) { // each object and its properties
      for (const [property, values] of Object.entries(PROPERTY_VALUES)) expect(values, `${object} ${property}`).toContain(props[property as keyof typeof props]); // a known value
    }
  });

  it("checks a sort by the one property asked", () => { // test: a sort is checked by one property
    expect(materialsSorted("hardness", { rock: "hard", pillow: "soft" })).toBe(true); // right bins
    expect(materialsSorted("hardness", { sponge: "hard" })).toBe(false); // a sponge is soft
    expect(materialsSorted("texture", { sponge: "rough", ribbon: "smooth" })).toBe(true); // sorted by feel
  });
});
