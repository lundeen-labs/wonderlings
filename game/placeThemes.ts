/**
 * Unified, data-driven place theme registry for all 64 open PK–5 places across all 14 lands.
 * Implements `docs/plans/specs/math-engine-upgrade.md` H1: zero hardcoded `placeGuide => "clam"`
 * branches in `game/guides.ts`, `game/story.ts`, or boards. Every place derives its live host
 * animal and sound straight from `story/lands.ts`, so guide metadata never drifts.
 */

import type { Activity } from "../core/types";
import { openPlaceById } from "../story/lands";
import { regionByType } from "./guides";

export type PlaceSurfaceFamily =
  | "timber"
  | "pond"
  | "cliff"
  | "river"
  | "canopy"
  | "moss"
  | "hammock"
  | "reef"
  | "sky"
  | "desert"
  | "snow"
  | "savanna"
  | "polar"
  | "space"
  | "waterfall"
  | "orchard"
  | "town"
  | "grove"
  | "canyon"
  | "wetlands";

export interface PlaceThemeConfig {
  surface: PlaceSurfaceFamily;
  /** Translucent background tint letting the zoomed painted landmark shine through. */
  cardBg: string;
  /** Border color harmonized with the biome's ink & terrain. */
  border: string;
  /** Warm accent highlight for active selections and rings. */
  accent: string;
  /** Preferred side of the play stage for the live animal host. */
  hostSide: "left" | "right";
  /** Singular/plural habitat teaching-object words for copy & labels. */
  itemOne: string;
  itemMany: string;
  /** Natural container/landmark name for copy & accessible descriptions. */
  container: string;
}

const SURFACE_STYLE: Readonly<Record<PlaceSurfaceFamily, { cardBg: string; border: string; accent: string }>> = {
  timber: { cardBg: "rgba(255, 247, 224, 0.80)", border: "#5B3A1E", accent: "#E69F00" },
  pond: { cardBg: "rgba(232, 251, 242, 0.78)", border: "#265D4B", accent: "#009E73" },
  cliff: { cardBg: "rgba(248, 242, 226, 0.80)", border: "#5B432C", accent: "#009E73" },
  river: { cardBg: "rgba(232, 247, 253, 0.78)", border: "#23495D", accent: "#0072B2" },
  canopy: { cardBg: "rgba(242, 252, 232, 0.80)", border: "#2E5B2D", accent: "#E69F00" },
  moss: { cardBg: "rgba(242, 248, 234, 0.82)", border: "#3B4F32", accent: "#E69F00" },
  hammock: { cardBg: "rgba(254, 244, 230, 0.80)", border: "#6A482A", accent: "#D55E00" },
  reef: { cardBg: "rgba(229, 248, 252, 0.80)", border: "#1C4F63", accent: "#0072B2" },
  sky: { cardBg: "rgba(244, 250, 255, 0.82)", border: "#2B4C7E", accent: "#56B4E9" },
  desert: { cardBg: "rgba(255, 246, 226, 0.82)", border: "#6E4A24", accent: "#E69F00" },
  snow: { cardBg: "rgba(240, 248, 255, 0.84)", border: "#2B4666", accent: "#0072B2" },
  savanna: { cardBg: "rgba(255, 243, 218, 0.82)", border: "#6A421E", accent: "#E69F00" },
  polar: { cardBg: "rgba(235, 248, 255, 0.82)", border: "#214563", accent: "#56B4E9" },
  space: { cardBg: "rgba(238, 242, 255, 0.84)", border: "#2B2340", accent: "#CC79A7" },
  waterfall: { cardBg: "rgba(232, 249, 252, 0.82)", border: "#1F4F5E", accent: "#0072B2" },
  orchard: { cardBg: "rgba(255, 248, 232, 0.82)", border: "#5E3A20", accent: "#009E73" },
  town: { cardBg: "rgba(255, 249, 238, 0.84)", border: "#4A3648", accent: "#CC79A7" },
  grove: { cardBg: "rgba(240, 252, 236, 0.82)", border: "#2D5935", accent: "#009E73" },
  canyon: { cardBg: "rgba(255, 241, 225, 0.82)", border: "#663C24", accent: "#D55E00" },
  wetlands: { cardBg: "rgba(232, 248, 246, 0.82)", border: "#244D4D", accent: "#0072B2" },
};

type CompactSpec = [PlaceSurfaceFamily, "l" | "r", string, string, string];

/** Compact table for all 64 open places: [surface, hostSide, itemOne, itemMany, container]. */
const SPECS: Readonly<Record<string, CompactSpec>> = {
  // 1. Jungle (PK-K)
  jaguar_rocks: ["moss", "l", "stone", "stones", "sunny rock"],
  toucan_treetops: ["canopy", "l", "feather", "feathers", "treetop branch"],
  number_meadow: ["timber", "l", "banana", "bananas", "wooden stage"],
  hammock_hollow: ["hammock", "r", "coconut", "coconuts", "braided hammock"],
  fact_forest: ["pond", "l", "coconut", "coconuts", "giant lily pad"],
  place_valley: ["cliff", "l", "bamboo shoot", "bamboo shoots", "cliff terrace"],
  balance_bay: ["river", "r", "river stone", "river stones", "log seesaw"],
  // 2. Coral Reef (G1)
  shell_beach: ["reef", "l", "shell", "shells", "clam seesaw"],
  kelp_forest: ["reef", "l", "bubble", "bubbles", "kelp bed"],
  coral_garden: ["reef", "l", "fish", "fish", "coral garden"],
  octopus_cave: ["reef", "r", "pearl", "pearls", "pearl ledge"],
  // 3. Sky Isles (G2)
  cloud_meadow: ["sky", "l", "cloud puff", "cloud puffs", "cloud basket"],
  kite_ridge: ["sky", "l", "gust", "gusts", "kite line"],
  balloon_port: ["sky", "r", "sky lantern", "sky lanterns", "balloon basket"],
  sundial_peak: ["sky", "r", "sun chime", "sun chimes", "clock tower"],
  // 4. Sunny Desert (G2)
  oasis: ["desert", "l", "palm date", "palm dates", "oasis tray"],
  cactus_garden: ["desert", "l", "desert tile", "desert tiles", "stone wall"],
  dune_ridge: ["desert", "r", "sand tile", "sand tiles", "dune deck"],
  sunset_tent: ["desert", "r", "flatbread strip", "flatbread strips", "woven rug"],
  // 5. Snowy Mountains (G3)
  switchback_trail: ["snow", "l", "trail block", "trail blocks", "mountain ledge"],
  pine_hollow: ["snow", "l", "pinecone", "pinecones", "pine log"],
  snow_lodge: ["snow", "r", "snowball", "snowballs", "alpine seesaw"],
  summit_market: ["snow", "r", "coin", "coins", "market stall"],
  // 6. Sunny Savanna (G3-4)
  acacia_shade: ["savanna", "l", "acacia seed", "acacia seeds", "root mound"],
  waterhole: ["savanna", "l", "pebble", "pebbles", "waterhole bank"],
  termite_towers: ["savanna", "r", "acacia pod", "acacia pods", "mound step"],
  baobab_bridge: ["savanna", "r", "baobab pod", "baobab pods", "baobab seesaw"],
  // 7. Polar Ice (G4-5)
  igloo_village: ["polar", "l", "ice block", "ice blocks", "igloo deck"],
  puffin_cliffs: ["polar", "l", "fish strip", "fish strips", "sea cliff"],
  aurora_pond: ["polar", "r", "frost mark", "frost marks", "aurora ice"],
  whale_bay: ["polar", "r", "ice strip", "ice strips", "bay dock"],
  // 8. Starlit Space (G5)
  moon_garden: ["space", "l", "star crystal", "star crystals", "moon crater"],
  planet_parade: ["space", "l", "orbit tick", "orbit ticks", "planet dial"],
  comet_slide: ["space", "r", "star", "stars", "star map"],
  star_bridge: ["space", "r", "starlight gem", "starlight gems", "star bridge"],
  // 9. Word Waterfall (PK-K)
  rhyme_rocks: ["waterfall", "l", "river card", "river cards", "flat rock"],
  drum_ledge: ["waterfall", "l", "drum beat", "drum beats", "drum stage"],
  sound_pools: ["waterfall", "r", "sound drop", "sound drops", "sound pool"],
  box_bridge: ["waterfall", "r", "pebble", "pebbles", "plank bridge"],
  slide_rapids: ["waterfall", "l", "word tile", "word tiles", "water slide"],
  swap_spring: ["waterfall", "r", "sound tile", "sound tiles", "spring stone"],
  // 10. Alphabet Orchard (K-2)
  letter_garden: ["orchard", "l", "letter card", "letter cards", "garden bench"],
  tile_workshop: ["orchard", "l", "wood tile", "wood tiles", "barn bench"],
  word_ladder: ["orchard", "r", "ladder rung", "ladder rungs", "apple ladder"],
  vowel_switch: ["orchard", "r", "vowel tile", "vowel tiles", "pond switch"],
  digraph_docks: ["orchard", "r", "dock crate", "dock crates", "wooden dock"],
  // 11. Storybook Town (G1-5)
  sight_word_stones: ["town", "l", "word stone", "word stones", "town path"],
  picture_match_market: ["town", "l", "market sign", "market signs", "market stall"],
  syllable_mill: ["town", "r", "mill beat", "mill beats", "windmill wheel"],
  act_it_out_stage: ["town", "r", "story card", "story cards", "theater stage"],
  echo_library: ["town", "r", "page card", "page cards", "reading nook"],
  // 12. Discovery Grove (K-3)
  needs_garden: ["grove", "l", "garden clue", "garden clues", "flower stage"],
  habitat_hills: ["grove", "l", "habitat card", "habitat cards", "grassy hill"],
  seed_trail: ["grove", "r", "seed pot", "seed pots", "potting bench"],
  family_nest: ["grove", "r", "nest card", "nest cards", "tree branch"],
  // 13. Tinker Canyon (G1-4)
  push_park: ["canyon", "l", "ramp block", "ramp blocks", "curved ramp"],
  warm_ledge: ["canyon", "l", "sun token", "sun tokens", "warm ledge"],
  glow_cave: ["canyon", "r", "lantern glow", "lantern glows", "cave mouth"],
  drum_hollow: ["canyon", "r", "drum pulse", "drum pulses", "hollow drum"],
  materials_market: ["canyon", "r", "sample card", "sample cards", "crate stall"],
  // 14. Rainy Wetlands (G2-5)
  weather_tower: ["wetlands", "l", "weather gauge", "weather gauges", "weather tower"],
  sun_moon_hill: ["wetlands", "l", "sky marker", "sky markers", "hill log"],
  water_map_bay: ["wetlands", "r", "water card", "water cards", "boardwalk"],
  washaway_banks: ["wetlands", "r", "bank sample", "bank samples", "river deck"],
};

export interface PlaceTheme extends PlaceThemeConfig {
  placeId: string;
}

const REGION_DEFAULT_PLACE: Readonly<Record<string, string>> = {
  number_meadow: "number_meadow",
  fact_forest: "fact_forest",
  place_valley: "place_valley",
  balance_bay: "balance_bay",
};

export function placeThemeById(placeId: string): PlaceTheme {
  const spec = SPECS[placeId] ?? SPECS.number_meadow;
  const [surface, side, itemOne, itemMany, container] = spec;
  const style = SURFACE_STYLE[surface];
  return {
    placeId: SPECS[placeId] ? placeId : "number_meadow",
    surface,
    cardBg: style.cardBg,
    border: style.border,
    accent: style.accent,
    hostSide: side === "l" ? "left" : "right",
    itemOne,
    itemMany,
    container,
  };
}

export function placeThemeFor(activity: Activity): PlaceTheme {
  if (activity.place && SPECS[activity.place]) return placeThemeById(activity.place);
  if (activity.place && openPlaceById(activity.place)) return placeThemeById(activity.place);
  return placeThemeById(REGION_DEFAULT_PLACE[regionByType(activity)] ?? "number_meadow");
}

/** All 64 registered place ids for completeness verification. */
export const ALL_PLACE_THEME_IDS: readonly string[] = Object.keys(SPECS);
