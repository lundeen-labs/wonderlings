import { describe, it, expect } from "vitest";
import { prerequisitesOf } from "../mastery/dag";
import { ACTIVITIES, activitiesFor } from "../story/activities/index";
import { underneathSkill } from "./miss";

/** Rows above kindergarten with no skill underneath even after the same-place fallback (Tyler to name one each). */
const NONE_UNDERNEATH = (
  "sundial_peak.g1 balloon_port.g2 cactus_garden.g1 dune_ridge.g1 sunset_tent.g1 pine_hollow.g1 snow_lodge.g2 summit_market.g2 " +
  "termite_towers.g3 baobab_bridge.g3 puffin_cliffs.g1 aurora_pond.g3 whale_bay.g3 moon_garden.g1 box_bridge.g1 vowel_switch.g1 " +
  "digraph_docks.g1 word_ladder.g1 picture_match_market.g1 syllable_mill.g1 echo_library.g1 family_nest.g1 glow_cave.g1 " +
  "drum_hollow.g1 materials_market.g2 sun_moon_hill.g1 water_map_bay.g2 washaway_banks.g2"
).split(" ");

describe("the skill underneath every activity row", () => {
  const missing = ACTIVITIES.filter((row) => row.grade !== "K").filter(
    (row) => underneathSkill(row, prerequisitesOf, activitiesFor({ place: row.place })) === null,
  );

  it("leaves only the 28 known rows above K with none, and the list never grows", () => {
    for (const row of missing) expect(NONE_UNDERNEATH, row.id).toContain(row.id);
  });

  it("names a skill that is not the row's own", () => {
    for (const row of ACTIVITIES) {
      const under = underneathSkill(row, prerequisitesOf, activitiesFor({ place: row.place }));
      if (under !== null) expect(under, row.id).not.toBe(row.skill);
    }
  });
});
