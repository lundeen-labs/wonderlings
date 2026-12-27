/**
 * How the activity table's names become the list's ids. Read only by
 * `import-activities.ts`. Rules, in order: keep an id that exists; reuse an existing id that teaches the same
 * standard (`REUSE`); rename a retired id (`RENAME`); give a brand-new id in a reading or science land its
 * subject prefix; otherwise keep the proposed id. A shipped id is never changed or dropped.
 */

/** The table's land names and the land ids of `story/lands.ts`. */
export const LAND_IDS: Readonly<Record<string, string>> = {
  Jungle: "jungle",
  Reef: "reef",
  "Sky Isles": "sky",
  Desert: "desert",
  Mountains: "mountains",
  Savanna: "savanna",
  "Polar Ice": "polar",
  "Starlit Space": "space",
  "Word Waterfall": "waterfall",
  "Alphabet Orchard": "orchard",
  "Storybook Town": "town",
  "Discovery Grove": "grove",
  "Tinker Canyon": "canyon",
  "Rainy Wetlands": "wetlands",
};

/** Row id to the existing id it reuses: the same standard and idea, and not a home at that grade elsewhere. */
export const REUSE: Readonly<Record<string, string>> = {
  "hammock_hollow.g1": "operations.properties", // proposed operations.regroup_add; 1.OA.3, live at Coral Garden today
  "cactus_garden.g3": "geometry.quadrilateral_kinds", // proposed geometry.families; 3.G.1, same place
  "coral_garden.g3": "multiplication.story_problems", // proposed stories.times_divide; 3.OA.3
  "warm_ledge.g2": "science.matter.heat_change", // proposed matter.undo; 2-PS1-4
  "balance_bay.g3": "division.missing_factor", // proposed equality.times_unknown; 3.OA.4; a judgment call: the row frames it as an equation with a box, the charted id as division
};

/** Proposed ids that are retired ids: a retired id never comes back with a new meaning. */
export const RENAME: Readonly<Record<string, string>> = {
  "base_ten.add_subtract_1000": "base_ten.fluency_1000", // retired 2026-12-25 (story.test.ts REMOVED); here 3.NBT.2
};

/** Existing finer skills a row's activity also serves, so every id a save may hold has a home (55 ids). */
export const COVERS: Readonly<Record<string, readonly string[]>> = {
  "number_meadow.gK": ["number_sense.one_more_less", "number_sense.cardinality"],
  "jaguar_rocks.gK": ["number_sense.subitize"],
  "toucan_treetops.gK": ["number_sense.match", "patterns.repeat", "patterns.extend_create", "patterns.growing"],
  "hammock_hollow.gK": ["operations.story_problems_10", "operations.number_bonds_10", "fluency.within_5"],
  "balance_bay.g1": ["equality.unknown_position"],
  "shell_beach.gK": ["subtraction.part_whole"],
  "coral_garden.g1": ["operations.add_three"],
  "octopus_cave.g1": ["place_value.ten_more_less", "base_ten.subtract_tens"],
  "coral_garden.g3": ["operations.two_step_four_ops"],
  "kite_ridge.g2": ["measurement.two_units", "measurement.estimate"],
  "balloon_port.g2": ["measurement.length_problems", "skip_count.hundreds"],
  "cloud_meadow.g2": ["data.line_plot_whole"],
  "sundial_peak.g3": ["time.one_minute"],
  "cloud_meadow.g3": ["data.scaled_graph"],
  "oasis.gK": ["geometry.shapes_3d"],
  "switchback_trail.g2": ["place_value.expanded_form", "place_value.compare_three_digit", "place_value.mental_ten_hundred"],
  "pine_hollow.g2": ["base_ten.add_several"],
  "snow_lodge.g2": ["base_ten.add_1000", "base_ten.subtract_1000"],
  "summit_market.g2": ["money.amounts"],
  "acacia_shade.g2": ["multiplication.odd_even"],
  "baobab_bridge.g3": [
    "multiplication.facts_2_5_10",
    "multiplication.facts_3_4_6",
    "multiplication.distributive",
    "multiplication.facts_7_8_9",
    "multiplication.tens",
  ],
  "puffin_cliffs.g3": ["fractions.build"],
  "whale_bay.g3": ["fractions.compare", "fractions.whole_numbers"],
  "igloo_village.g3": ["area.tile", "area.perimeter", "area.decompose"],
  "sound_pools.gK": ["reading.pa.final", "reading.pa.medial"],
  "letter_garden.gK": ["reading.print.letters"],
  "vowel_switch.g1": ["reading.phon.vowel_teams"],
  "habitat_hills.gK": ["science.life.change_home"],
  "family_nest.g1": ["science.life.body_parts"],
  "seed_trail.g2": ["science.life.seeds_pollen"],
  "push_park.gK": ["science.phys.ramps"],
  "glow_cave.g1": ["science.phys.light_materials"],
  "drum_hollow.g1": ["science.phys.signals"],
  "materials_market.g2": ["science.matter.choose", "science.matter.rebuild"],
};

/** Getting-ready rows: their own `ready.*` id, and the skill whose own home is another place at that grade. */
export const HOME_SKILL: Readonly<Record<string, string>> = {
  "ready.equal_groups": "number_sense.count",
  "ready.doubles": "fluency.add_within_20",
  "ready.cover": "geometry.compose",
  "ready.fair_shares": "fractions.halves_quarters",
  "ready.tiles": "geometry.rows_columns",
};

/** The file each land's rows are written to, and the constant's name. The Jungle's 26 rows are two files. */
export const LAND_FILES: readonly { land: string; file: string; constant: string; grades?: readonly string[] }[] = [
  { land: "jungle", file: "jungleK2.ts", constant: "JUNGLE_K2", grades: ["K", "1", "2"] },
  { land: "jungle", file: "jungle35.ts", constant: "JUNGLE_3_5", grades: ["3", "4", "5"] },
  { land: "reef", file: "reef.ts", constant: "REEF" },
  { land: "sky", file: "sky.ts", constant: "SKY" },
  { land: "desert", file: "desert.ts", constant: "DESERT" },
  { land: "mountains", file: "mountains.ts", constant: "MOUNTAINS" },
  { land: "savanna", file: "savanna.ts", constant: "SAVANNA" },
  { land: "polar", file: "polar.ts", constant: "POLAR" },
  { land: "space", file: "space.ts", constant: "SPACE" },
  { land: "waterfall", file: "waterfall.ts", constant: "WATERFALL" },
  { land: "orchard", file: "orchard.ts", constant: "ORCHARD" },
  { land: "town", file: "town.ts", constant: "TOWN" },
  { land: "grove", file: "grove.ts", constant: "GROVE" },
  { land: "canyon", file: "canyon.ts", constant: "CANYON" },
  { land: "wetlands", file: "wetlands.ts", constant: "WETLANDS" },
];
