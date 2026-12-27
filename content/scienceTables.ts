/**
 * The science strand's fact tables (docs/product/expansion-plan.md §6, Wave C). Every science kind is
 * graded by a fixed rule applied to the child's final setup, using these lookup tables rather than a
 * physics engine, so each outcome replays exactly the same. The NGSS assessment boundaries are built
 * in: warmer and cooler only (no degrees), one variable changed at a time, and living things that droop
 * but never die. Pure data plus tiny lookups; no state, no I/O.
 */

// ---- S12 Give It What It Needs (K-LS1-1, K-ESS3-1) ----

/** Something a living thing can be given. Only some of them are needs; the rest are friendly distractors. */
export type Provision = "water" | "sunlight" | "food" | "shelter" | "toy" | "hat" | "music";

/** Every provision, in the order the tray shows them. */
export const PROVISIONS: readonly Provision[] = ["water", "sunlight", "food", "shelter", "toy", "hat", "music"]; // the tray, left to right

/** A living thing in Needs Garden: a plant, or an animal from Discovery Grove. */
export type Organism = "sunflower" | "bean_plant" | "rabbit" | "robin" | "ladybug";

/**
 * What each living thing needs to stay healthy, the K-LS1-1 pattern: plants need water and light;
 * animals need food and water (and a safe place, K-ESS3-1). Plants make their own food, so a plant given
 * food is not helped (the classic misconception "plants eat food from the soil").
 */
export const NEEDS: Readonly<Record<Organism, readonly Provision[]>> = {
  sunflower: ["water", "sunlight"], // a plant: water and light
  bean_plant: ["water", "sunlight"], // a plant: water and light
  rabbit: ["water", "food", "shelter"], // an animal: food, water and a safe burrow
  robin: ["water", "food", "shelter"], // an animal: food, water and a nest
  ladybug: ["water", "food", "shelter"], // an animal: food (aphids), water and a leaf to hide under
};

/** True when the given set holds exactly the organism's needs: every need, and nothing that is not one. */
export function needsMet(organism: Organism, given: readonly Provision[]): boolean {
  const want = new Set(NEEDS[organism]); // what it needs
  const got = new Set(given); // what the child gave
  return want.size === got.size && [...want].every((p) => got.has(p)); // the same set, order ignored
}

/**
 * How a living thing looks after the child's choices: "thriving" when every need is met, "drooping"
 * otherwise. Never "dead", and nothing decays over real time (the expansion plan's no-timer rule).
 */
export function organismMood(organism: Organism, given: readonly Provision[]): "thriving" | "drooping" {
  return needsMet(organism, given) ? "thriving" : "drooping"; // droops, never dies
}

// ---- S13 Who Lives Where? (K-ESS3-1) ----

/** A home in Habitat Hills. */
export type Habitat = "forest" | "pond" | "burrow";

/** Every habitat, in the order the board shows them. */
export const HABITATS: readonly Habitat[] = ["forest", "pond", "burrow"]; // left to right

/** Where each creature lives: its needs are met there (food, water, shelter). */
export const HOME_OF: Readonly<Record<string, Habitat>> = {
  owl: "forest", // nests in trees
  squirrel: "forest", // nests in trees, eats nuts
  deer: "forest", // shelters among the trees
  frog: "pond", // lays eggs in water
  duck: "pond", // swims and feeds in water
  fish: "pond", // breathes in water
  rabbit: "burrow", // digs a burrow
  mole: "burrow", // lives underground
  prairie_dog: "burrow", // lives in tunnels
};

/** True when every creature is placed in its own home. Input: creature → the habitat the child chose. */
export function habitatsCorrect(placed: Readonly<Record<string, Habitat>>): boolean {
  return Object.entries(placed).every(([creature, home]) => HOME_OF[creature] === home); // each in its home
}

// ---- S8 Materials Market (2-PS1-1) ----

/** A property pair children sort by. Each object has exactly one value of each pair. */
export type Property = "hardness" | "texture" | "flexibility";

/** The two values of each property, as the child-facing words. */
export const PROPERTY_VALUES: Readonly<Record<Property, readonly [string, string]>> = {
  hardness: ["hard", "soft"], // press it
  texture: ["rough", "smooth"], // feel it
  flexibility: ["bendy", "stiff"], // bend it
};

/** The objects of Materials Market and their observable properties (2-PS1-1: classify by observable properties). */
export const MATERIALS: Readonly<Record<string, Readonly<Record<Property, string>>>> = {
  rock: { hardness: "hard", texture: "rough", flexibility: "stiff" }, // a grey rock
  spoon: { hardness: "hard", texture: "smooth", flexibility: "stiff" }, // a metal spoon
  pillow: { hardness: "soft", texture: "smooth", flexibility: "bendy" }, // a cushion
  sponge: { hardness: "soft", texture: "rough", flexibility: "bendy" }, // a kitchen sponge
  rope: { hardness: "soft", texture: "rough", flexibility: "bendy" }, // a rope
  ribbon: { hardness: "soft", texture: "smooth", flexibility: "bendy" }, // a satin ribbon
  brick: { hardness: "hard", texture: "rough", flexibility: "stiff" }, // a clay brick
  marble: { hardness: "hard", texture: "smooth", flexibility: "stiff" }, // a glass marble
};

/** True when every object is in the bin of its own value for the property being sorted. */
export function materialsSorted(property: Property, placed: Readonly<Record<string, string>>): boolean {
  return Object.entries(placed).every(([object, bin]) => MATERIALS[object]?.[property] === bin); // each in its value's bin
}
