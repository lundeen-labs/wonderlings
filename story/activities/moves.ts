/**
 * What the activity list asks the code to change later, written down so it is not forgotten and checked so it
 * stays true (`consistency.test.ts`). Step 1 moves nothing: these wait for the build step of the land that
 * receives them (the Jungle's is step 5). Skill ids never change, so a child's progress follows the skill.
 * When a move is done in `story/lands.ts`, its entry here must be deleted, or the test fails.
 */

import type { SkillId } from "../../core/types";
import type { LandSubject } from "./types";

export interface PendingMove {
  skill: SkillId;
  /** The place whose `skills` hold it today. */
  from: string;
  /** The place the activity list gives it to. */
  to: string;
  /** The land whose build step makes the move. */
  land: string;
}

/** 19 skills sit at another place than the table's home. Two play today: `number_sense.compare` and `operations.properties`. */
export const PENDING_MOVES: readonly PendingMove[] = [
  { skill: "number_sense.compare", from: "number_meadow", to: "jaguar_rocks", land: "jungle" },
  { skill: "operations.properties", from: "coral_garden", to: "hammock_hollow", land: "jungle" },
  { skill: "operations.patterns", from: "star_bridge", to: "toucan_treetops", land: "jungle" },
  { skill: "base_ten.subtract_tens", from: "snow_lodge", to: "octopus_cave", land: "reef" },
  { skill: "operations.two_step", from: "summit_market", to: "coral_garden", land: "reef" },
  { skill: "multiplication.story_problems", from: "termite_towers", to: "coral_garden", land: "reef" },
  { skill: "operations.two_step_four_ops", from: "baobab_bridge", to: "coral_garden", land: "reef" },
  { skill: "measurement.length_problems", from: "kite_ridge", to: "balloon_port", land: "sky" },
  { skill: "skip_count.hundreds", from: "switchback_trail", to: "balloon_port", land: "sky" },
  { skill: "data.line_plot_whole", from: "comet_slide", to: "cloud_meadow", land: "sky" },
  { skill: "time.elapsed", from: "planet_parade", to: "sundial_peak", land: "sky" },
  { skill: "data.line_plot", from: "comet_slide", to: "cloud_meadow", land: "sky" },
  { skill: "data.scaled_graph", from: "comet_slide", to: "cloud_meadow", land: "sky" },
  { skill: "base_ten.add_1000", from: "pine_hollow", to: "snow_lodge", land: "mountains" },
  { skill: "base_ten.round", from: "moon_garden", to: "switchback_trail", land: "mountains" },
  { skill: "multiplication.facts_2_5_10", from: "waterhole", to: "baobab_bridge", land: "savanna" },
  { skill: "fractions.compare", from: "aurora_pond", to: "whale_bay", land: "polar" },
  { skill: "science.space.sky_patterns", from: "sun_moon_hill", to: "moon_garden", land: "space" },
  { skill: "science.matter.heat_change", from: "materials_market", to: "warm_ledge", land: "canyon" },
];

/**
 * Lands whose subject in the table differs from `world/graph.ts`. Starlit Space teaches science in the table
 * (Tyler, Dec 26: "Science"); its math moves to Mountains, Sky Isles and the Jungle first, then the subject flips.
 */
export const PENDING_SUBJECT: Readonly<Record<string, { from: LandSubject; to: LandSubject }>> = {
  space: { from: "math", to: "science" },
};

/**
 * Roster roles (`game/characters/roster.ts`) that still name a land's old content while its subject change is
 * pending: the four Starlit Space animals teach science in the table, but their roles name math places. The land's
 * build step rewrites them with the subject flip and deletes these entries (`consistency.test.ts` checks both).
 */
export const PENDING_ROLES: Readonly<Record<string, { land: string; role: string }>> = {
  lumi: { land: "space", role: "Rounding in the Moon Garden" },
  orbit: { land: "space", role: "Elapsed time at the Planet Parade" },
  nova: { land: "space", role: "Line plots on Comet Slide" },
  twinkle: { land: "space", role: "Number patterns on the Star Bridge" },
};
