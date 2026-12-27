/**
 * The six Wave C science kinds (docs/product/expansion-plan.md §6): their item shapes, their generators and
 * their grading, each a pure function of the fact tables (`content/scienceTables.ts`) and the outcome tables
 * (`scenes/sim/physics.ts`). Nothing here is random or timed: the same item and the same answer always grade
 * the same way, and every item has at least one correct answer (checked in `scienceKinds.test.ts`).
 *
 * | type             | name                    | standard              | the child's answer                        |
 * |------------------|-------------------------|-----------------------|-------------------------------------------|
 * | needs_provider   | Give It What It Needs   | K-LS1-1, K-ESS3-1     | the set of things given                   |
 * | habitat_sort     | Who Lives Where?        | K-ESS3-1              | creature → home                           |
 * | push_pull        | Roll and Push           | K-PS2-1               | the second push (one variable changed)    |
 * | sun_shade        | Sun, Shade and Warm     | K-PS3-1, K-PS3-2      | where the canopy stands                   |
 * | material_sort    | Materials Market        | 2-PS1-1               | object → bin of the property asked        |
 * | light_dark_see   | Dark Cave Torch         | 1-PS4-2               | where the torch points                    |
 */

// fact tables, graders and types for the life and matter kinds
import { HOME_OF, MATERIALS, NEEDS, PROPERTY_VALUES, habitatsCorrect, materialsSorted, needsMet, type Habitat, type Organism, type Property, type Provision } from "./scienceTables";
// outcome tables and graders for the physics kinds
import { GROUND_CELLS, fartherPush, oneVariableChanged, picnicShaded, shadedCells, visibleObjects, type CaveObject, type Push } from "../scenes/sim/physics";

/** One science item: its id, skill and kind, and the data its board needs. */
export type ScienceItem =
  | { id: string; skill: string; type: "needs_provider"; organism: Organism } // give exactly what it needs
  | { id: string; skill: string; type: "habitat_sort"; creatures: string[] } // put each creature in its home
  | { id: string; skill: string; type: "push_pull"; first: Push; goal: "farther" | "other_way" } // change one thing to reach the goal
  | { id: string; skill: string; type: "sun_shade"; picnic: number[]; width: number; sunFrom: "left" | "right" } // shade the picnic
  | { id: string; skill: string; type: "material_sort"; property: Property; objects: string[] } // sort by one property
  | { id: string; skill: string; type: "light_dark_see"; objects: CaveObject[]; find: string }; // point the torch at it

/** What a child commits on a science board, one shape per kind. */
export type ScienceAnswer =
  | { kind: "given"; items: Provision[] } // needs_provider
  | { kind: "placed"; homes: Record<string, string> } // habitat_sort and material_sort: item → bin
  | { kind: "push"; push: Push } // push_pull: the second push
  | { kind: "canopy"; at: number } // sun_shade: the canopy's first cell
  | { kind: "torch"; angle: number }; // light_dark_see: the torch's angle

/**
 * Grade a science answer (pure). Every check is a lookup in the fact or outcome tables, so the answer key is
 * defined once. Returns true for every answer that meets the goal, including different correct setups.
 */
export function gradeScience(item: ScienceItem, answer: ScienceAnswer): boolean {
  switch (item.type) { // pick the grader by item kind
    case "needs_provider": // Give It What It Needs
      return answer.kind === "given" && needsMet(item.organism, answer.items); // exactly its needs, in any order
    case "habitat_sort": // Who Lives Where?
      return answer.kind === "placed" && item.creatures.every((c) => answer.homes[c] !== undefined) && habitatsCorrect(answer.homes as Record<string, Habitat>); // every creature placed, each at home
    case "material_sort": // Materials Market
      return answer.kind === "placed" && item.objects.every((o) => answer.homes[o] !== undefined) && materialsSorted(item.property, answer.homes); // every object placed, each in its bin
    case "push_pull": { // Roll and Push
      if (answer.kind !== "push") return false; // the wrong board
      const changed = oneVariableChanged(item.first, answer.push); // exactly one variable may change (K-PS2-1 boundary)
      if (item.goal === "farther") return changed === "strength" && fartherPush(answer.push, item.first) === "a"; // a stronger push, same way
      return changed === "direction"; // the same strength, the other way
    }
    case "sun_shade": // Sun, Shade and Warm
      return answer.kind === "canopy" && picnicShaded(item.picnic, shadedCells(answer.at, item.width, item.sunFrom)); // every picnic cell cooler
    case "light_dark_see": // Dark Cave Torch
      return answer.kind === "torch" && visibleObjects(item.objects, answer.angle).includes(item.find); // the thing asked for is lit (or glows)
    default: { // unreachable if every kind is handled
      const never: never = item; // every kind is handled
      return never; // never returns at run time
    }
  }
}

/** Give It What It Needs: one item per living thing (K-LS1-1). */
export function needsItems(): ScienceItem[] {
  return (Object.keys(NEEDS) as Organism[]).map((organism) => ({ id: `needs_provider:${organism}`, skill: "science.life.needs", type: "needs_provider", organism })); // plants first, then animals
}

/** Who Lives Where?: three creatures at a time, one per home, in every rotation of the table (K-ESS3-1). */
export function habitatItems(): ScienceItem[] {
  /** Returns the creatures whose home is the given habitat.\nInput: a habitat. Returns the creature names. Changes nothing. */
  const byHome = (h: Habitat) => Object.keys(HOME_OF).filter((c) => HOME_OF[c] === h); // the creatures of one home
  const [forest, pond, burrow] = [byHome("forest"), byHome("pond"), byHome("burrow")]; // three lists of three
  return forest.map((f, i) => ({ id: `habitat_sort:${i}`, skill: "science.life.habitats", type: "habitat_sort", creatures: [f, pond[i], burrow[i]] })); // one of each home per item
}

/** Materials Market: four objects per item, sorted by one property; every property, two object sets (2-PS1-1). */
export function materialItems(): ScienceItem[] {
  const all = Object.keys(MATERIALS); // the eight objects
  const sets = [all.slice(0, 4), all.slice(4, 8)]; // two sets of four
  // one item per property, each over both object sets
  return (Object.keys(PROPERTY_VALUES) as Property[]).flatMap((property) =>
    sets.map((objects, i) => ({ id: `material_sort:${property}-${i}`, skill: "science.matter.properties", type: "material_sort", property, objects }) as ScienceItem), // one item per property and set
  );
}

/** Roll and Push: from every first push, a "go farther" item where possible and an "other way" item (K-PS2-1). */
export function pushItems(): ScienceItem[] {
  const items: ScienceItem[] = []; // the kind's items
  for (const strength of ["small", "medium", "big"] as const) { // every first strength
    for (const direction of ["left", "right"] as const) { // every first direction
      const first = { strength, direction }; // the push shown first
      if (strength !== "big") items.push({ id: `push_pull:farther-${strength}-${direction}`, skill: "science.phys.push_pull", type: "push_pull", first, goal: "farther" }); // a big push cannot be beaten
      items.push({ id: `push_pull:other_way-${strength}-${direction}`, skill: "science.phys.push_pull", type: "push_pull", first, goal: "other_way" }); // send it back the other way
    }
  }
  return items; // hand back the items
}

/** Sun, Shade and Warm: a picnic of two cells in every place a three-cell canopy can shade, sun from either side (K-PS3-2). */
export function shadeItems(): ScienceItem[] {
  const items: ScienceItem[] = []; // the kind's items
  for (const sunFrom of ["left", "right"] as const) { // the sun's side
    for (let start = 1; start + 1 < GROUND_CELLS - 1; start++) { // the picnic's first cell, keeping it off the edges
      items.push({ id: `sun_shade:${sunFrom}-${start}`, skill: "science.phys.sun_warmth", type: "sun_shade", picnic: [start, start + 1], width: 3, sunFrom }); // two picnic cells
    }
  }
  return items; // hand back the items
}

/** Dark Cave Torch: a bat, a crystal and a glow-worm; find each of the two that need the torch, from every layout (1-PS4-2). */
export function torchItems(): ScienceItem[] {
  const layouts: CaveObject[][] = [ // two cave layouts of three objects each
    [{ id: "bat", angle: -60, glows: false }, { id: "crystal", angle: 10, glows: false }, { id: "glowworm", angle: 70, glows: true }], // bat left
    [{ id: "crystal", angle: -50, glows: false }, { id: "glowworm", angle: -10, glows: true }, { id: "bat", angle: 50, glows: false }], // bat right (a multiple of 10, so the torch can point straight at it)
  ];
  return layouts.flatMap((objects, i) => // one item per layout and per object that needs the torch
    objects.filter((o) => !o.glows).map((o) => ({ id: `light_dark_see:${i}-${o.id}`, skill: "science.phys.light", type: "light_dark_see", objects, find: o.id }) as ScienceItem), // only what needs light
  );
}

/** Every Wave C item, kind by kind, in catalogue order. */
export function scienceItems(): ScienceItem[] {
  return [...needsItems(), ...habitatItems(), ...pushItems(), ...shadeItems(), ...materialItems(), ...torchItems()]; // S12, S13, S1, S3, S8, S5
}

/** One correct answer for any item (the worked example's answer, and the test's proof that every item is solvable). */
export function workedAnswer(item: ScienceItem): ScienceAnswer {
  switch (item.type) { // pick the worked answer by item kind
    case "needs_provider": // Give It What It Needs
      return { kind: "given", items: [...NEEDS[item.organism]] }; // exactly its needs
    case "habitat_sort": // Who Lives Where?
      return { kind: "placed", homes: Object.fromEntries(item.creatures.map((c) => [c, HOME_OF[c]])) }; // each at home
    case "material_sort": // Materials Market
      return { kind: "placed", homes: Object.fromEntries(item.objects.map((o) => [o, MATERIALS[o][item.property]])) }; // each in its bin
    case "push_pull": { // Roll and Push
      const stronger = { small: "medium", medium: "big", big: "big" } as const; // one step stronger
      return item.goal === "farther" // goal decides which push is the answer
        ? { kind: "push", push: { strength: stronger[item.first.strength], direction: item.first.direction } } // stronger, same way
        : { kind: "push", push: { strength: item.first.strength, direction: item.first.direction === "left" ? "right" : "left" } }; // same strength, other way
    }
    case "sun_shade": { // Sun, Shade and Warm
      for (let at = -1; at <= GROUND_CELLS; at++) if (picnicShaded(item.picnic, shadedCells(at, item.width, item.sunFrom))) return { kind: "canopy", at }; // the first place that shades it
      throw new Error(`sun_shade item ${item.id} cannot be shaded`); // a broken item fails loudly
    }
    case "light_dark_see": // Dark Cave Torch
      return { kind: "torch", angle: item.objects.find((o) => o.id === item.find)!.angle }; // point straight at it
    default: { // unreachable if every kind is handled
      const never: never = item; // every kind is handled
      return never; // never returns at run time
    }
  }
}
