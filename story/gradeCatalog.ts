/**
 * Authoritative PK–5 grade bands for all 14 lands and the exact 64-place grade,
 * cast, and activity-type catalog (strict 1-animal = 1-activity-type invariant).
 * Extracted from `story/lands.ts` to respect the legacy SRP ceiling on that file.
 */

import type { Activity, GradeLevel } from "../core/types";
import type { Land, Place } from "./types";

export interface PlaceCatalogMeta {
  grade: GradeLevel;
  cast: string;
  activityType: Activity["type"];
}

export const GRADE_ORDER: Readonly<Record<GradeLevel, number>> = {
  PK: 0,
  K: 1,
  "1": 2,
  "2": 3,
  "3": 4,
  "4": 5,
  "5": 6,
};

/** Compact badge label for place cards and map headers ("PK", "K", "G1".."G5"). */
export function gradeBadgeLabel(grade: GradeLevel): string {
  return grade === "PK" || grade === "K" ? grade : `G${grade}`;
}

export const LAND_GRADE_BANDS: Readonly<Record<string, string>> = {
  jungle: "PK–K",
  reef: "Grade 1",
  sky: "Grade 2",
  desert: "Grade 2",
  mountains: "Grade 3",
  savanna: "Grade 3–4",
  polar: "Grade 4–5",
  space: "Grade 5",
  waterfall: "PK–K",
  orchard: "K–2",
  town: "Grade 1–5",
  grove: "K–3",
  canyon: "Grade 1–4",
  wetlands: "Grade 2–5",
};

export const PLACE_GRADE_CATALOG: Readonly<Record<string, PlaceCatalogMeta>> = {
  // 1. Wonderlings Jungle (PK–K)
  jaguar_rocks: { grade: "PK", cast: "sage", activityType: "quick_look" },
  toucan_treetops: { grade: "PK", cast: "palette", activityType: "pattern_strip" },
  number_meadow: { grade: "K", cast: "beaker", activityType: "ten_frame_build" },
  hammock_hollow: { grade: "K", cast: "zen", activityType: "number_bond" },
  fact_forest: { grade: "K", cast: "rhythm", activityType: "make_ten" },
  place_valley: { grade: "K", cast: "atlas", activityType: "base_ten_compose" },
  balance_bay: { grade: "K", cast: "pixel", activityType: "balance_equation" },

  // 2. Coral Reef (Grade 1)
  shell_beach: { grade: "1", cast: "shelly", activityType: "number_line_jump" },
  kelp_forest: { grade: "1", cast: "otto", activityType: "fact_recall" },
  coral_garden: { grade: "1", cast: "clementine", activityType: "bar_model" },
  octopus_cave: { grade: "1", cast: "inky", activityType: "number_path" },

  // 3. Sky Isles (Grade 2)
  cloud_meadow: { grade: "2", cast: "bluebell", activityType: "sort_bins" },
  kite_ridge: { grade: "2", cast: "albert", activityType: "number_line_jump" },
  balloon_port: { grade: "2", cast: "hummy", activityType: "add_three" },
  sundial_peak: { grade: "2", cast: "gus", activityType: "clock_time" },

  // 4. Sunny Desert (Grade 2)
  oasis: { grade: "2", cast: "cammie", activityType: "compare_quantity" },
  cactus_garden: { grade: "2", cast: "rosie", activityType: "shape_forge" },
  dune_ridge: { grade: "2", cast: "finn", activityType: "array_grid" },
  sunset_tent: { grade: "2", cast: "tilly", activityType: "fraction_bar" },

  // 5. Snowy Mountains (Grade 3)
  switchback_trail: { grade: "3", cast: "gracie", activityType: "base_ten_compose" },
  pine_hollow: { grade: "3", cast: "marty", activityType: "bar_model" },
  snow_lodge: { grade: "3", cast: "luna", activityType: "balance_equation" },
  summit_market: { grade: "3", cast: "yuki", activityType: "coin_tray" },

  // 6. Sunny Savanna (Grade 3–4)
  acacia_shade: { grade: "3", cast: "mo", activityType: "array_grid" },
  waterhole: { grade: "3", cast: "gigi", activityType: "fact_recall" },
  termite_towers: { grade: "4", cast: "ziggy", activityType: "bar_model" },
  baobab_bridge: { grade: "4", cast: "leo", activityType: "balance_equation" },

  // 7. Polar Ice (Grade 4–5)
  igloo_village: { grade: "4", cast: "frost", activityType: "array_grid" },
  puffin_cliffs: { grade: "4", cast: "poppy", activityType: "fraction_bar" },
  aurora_pond: { grade: "5", cast: "bo", activityType: "number_line_jump" },
  whale_bay: { grade: "5", cast: "bella", activityType: "fraction_bar" },

  // 8. Starlit Space (Grade 5)
  moon_garden: { grade: "5", cast: "lumi", activityType: "base_ten_compose" },
  planet_parade: { grade: "5", cast: "orbit", activityType: "clock_time" },
  comet_slide: { grade: "5", cast: "nova", activityType: "coordinate_grid" },
  star_bridge: { grade: "5", cast: "twinkle", activityType: "pattern_strip" },

  // 9. Word Waterfall (PK–K)
  rhyme_rocks: { grade: "PK", cast: "dash", activityType: "rhyme_match" },
  drum_ledge: { grade: "PK", cast: "kip", activityType: "syllable_drum" },
  sound_pools: { grade: "K", cast: "paddle", activityType: "sound_sort" },
  box_bridge: { grade: "K", cast: "sal", activityType: "sound_boxes" },
  slide_rapids: { grade: "K", cast: "ripple", activityType: "word_build" },
  swap_spring: { grade: "K", cast: "nell", activityType: "word_build" },

  // 10. Alphabet Orchard (K–2)
  letter_garden: { grade: "K", cast: "bea", activityType: "rhyme_match" },
  tile_workshop: { grade: "1", cast: "nutmeg", activityType: "word_build" },
  word_ladder: { grade: "1", cast: "inchy", activityType: "word_build" },
  vowel_switch: { grade: "2", cast: "hazel", activityType: "word_build" },
  digraph_docks: { grade: "2", cast: "dabble", activityType: "sound_sort" },

  // 11. Storybook Town (Grade 1–5)
  sight_word_stones: { grade: "1", cast: "penny", activityType: "rhyme_match" },
  picture_match_market: { grade: "2", cast: "roxie", activityType: "rhyme_match" },
  syllable_mill: { grade: "3", cast: "millie", activityType: "syllable_drum" },
  act_it_out_stage: { grade: "4", cast: "ollie", activityType: "sentence_build" },
  echo_library: { grade: "5", cast: "mimi", activityType: "sentence_build" },

  // 12. Discovery Grove (K–3)
  needs_garden: { grade: "K", cast: "dottie", activityType: "science_lab" },
  habitat_hills: { grade: "1", cast: "clover", activityType: "science_sort" },
  seed_trail: { grade: "2", cast: "chip", activityType: "science_lab" },
  family_nest: { grade: "3", cast: "rory", activityType: "science_sort" },

  // 13. Tinker Canyon (Grade 1–4)
  push_park: { grade: "1", cast: "bruno", activityType: "science_lab" },
  warm_ledge: { grade: "2", cast: "sunny", activityType: "science_lab" },
  glow_cave: { grade: "3", cast: "ringo", activityType: "science_lab" },
  drum_hollow: { grade: "3", cast: "tucker", activityType: "science_lab" },
  materials_market: { grade: "4", cast: "patch", activityType: "science_sort" },

  // 14. Rainy Wetlands (Grade 2–5)
  weather_tower: { grade: "2", cast: "hattie", activityType: "science_lab" },
  sun_moon_hill: { grade: "3", cast: "moss", activityType: "science_lab" },
  water_map_bay: { grade: "4", cast: "zip", activityType: "science_sort" },
  washaway_banks: { grade: "5", cast: "benny", activityType: "science_lab" },
};

export type RawPlace = Omit<Place, "grade" | "activityType">;
export type RawLand = Omit<Land, "gradeBand" | "places"> & { places: readonly RawPlace[] };

/** Look up the authoritative grade and activity-type metadata for a place. */
export function placeGradeMeta(placeId: string): PlaceCatalogMeta {
  const meta = PLACE_GRADE_CATALOG[placeId];
  if (!meta) throw new Error(`gradeCatalog: missing metadata for place ${placeId}`);
  return meta;
}

/** Hydrate raw land definitions with `gradeBand`, `grade`, and `activityType`. */
export function applyGradeCatalog(lands: readonly RawLand[]): readonly Land[] {
  return lands.map((land) => {
    const gradeBand = LAND_GRADE_BANDS[land.id];
    if (!gradeBand) throw new Error(`gradeCatalog: missing gradeBand for land ${land.id}`);
    return {
      ...land,
      gradeBand,
      places: land.places.map((p) => {
        const meta = placeGradeMeta(p.id);
        return { ...p, grade: meta.grade, activityType: meta.activityType };
      }),
    };
  });
}
