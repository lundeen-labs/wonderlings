/**
 * Lazy per-land content loader so production bundles only pull the active land's
 * chunk when entered, while maintaining a synchronous cache for tests and replays.
 */

import type { Activity } from "../core/types";

const JUNGLE_PLACES = new Set([
  "jaguar_rocks",
  "toucan_treetops",
  "number_meadow",
  "hammock_hollow",
  "fact_forest",
  "place_valley",
  "balance_bay",
]);

const REEF_PLACES = new Set([
  "shell_beach",
  "kelp_forest",
  "coral_garden",
  "octopus_cave",
]);

const landCache = new Map<string, Activity[]>();

/** Synchronously return cached activities for a land if already loaded, else null. */
export function getLandContentSync(landId: string): Activity[] | null {
  return landCache.get(landId) ?? null;
}

/** Dynamically load and cache all activities belonging to a single land. */
export async function loadLandContent(landId: string): Promise<Activity[]> {
  const cached = landCache.get(landId);
  if (cached) return cached;

  let items: Activity[] = [];
  switch (landId) {
    case "jungle": {
      const [gen, tree] = await Promise.all([
        import("./generators"),
        import("./treetopsItems"),
      ]);
      items = [
        ...gen.tenFrameBuildItems(),
        ...gen.makeTenItems(),
        ...gen.baseTenItems(),
        ...gen.balanceEquationItems(),
        ...gen.jungleAreaItems(),
        ...tree.patternStripItems(),
      ].filter((a) => a.place != null && JUNGLE_PLACES.has(a.place));
      break;
    }
    case "reef": {
      const [gen, garden] = await Promise.all([
        import("./generators"),
        import("./gardenGenerators"),
      ]);
      items = [
        ...gen.numberLineJumpItems(),
        ...gen.leapFrogItems(),
        ...gen.factRecallItems(),
        ...gen.reefItems(),
        ...gen.octopusCaveItems(),
        ...garden.gardenItems(),
      ].filter((a) => a.place != null && REEF_PLACES.has(a.place));
      break;
    }
    case "sky": {
      const [mid, gen, garden] = await Promise.all([
        import("./mathMid"),
        import("./treetopsItems"),
        import("./gardenGenerators"),
      ]);
      items = [...mid.skyIslesItems(), ...gen.sortBinsItems(), ...garden.balloonPortAddThreeItems()];
      break;
    }
    case "desert": {
      const [mid, gen] = await Promise.all([import("./mathMid"), import("./generators")]);
      items = [...mid.sunnyDesertItems(), ...gen.compareQuantityItems()];
      break;
    }
    case "mountains": {
      const mid = await import("./mathMid");
      items = mid.snowyMountainsItems();
      break;
    }
    case "savanna": {
      const adv = await import("./mathAdv");
      items = adv.sunnySavannaItems();
      break;
    }
    case "polar": {
      const adv = await import("./mathAdv");
      items = adv.polarIceItems();
      break;
    }
    case "space": {
      const adv = await import("./mathAdv");
      items = adv.starlitSpaceItems();
      break;
    }
    case "waterfall": {
      const reading = await import("./readingItems");
      items = reading.wordWaterfallItems();
      break;
    }
    case "orchard": {
      const reading = await import("./readingItems");
      items = reading.alphabetOrchardItems();
      break;
    }
    case "town": {
      const reading = await import("./readingItems");
      items = reading.storybookTownItems();
      break;
    }
    case "grove": {
      const sci = await import("./scienceItems");
      items = sci.discoveryGroveItems();
      break;
    }
    case "canyon": {
      const sci = await import("./scienceItems");
      items = sci.tinkerCanyonItems();
      break;
    }
    case "wetlands": {
      const sci = await import("./scienceItems");
      items = sci.rainyWetlandsItems();
      break;
    }
    default:
      items = [];
  }

  landCache.set(landId, items);
  return items;
}
