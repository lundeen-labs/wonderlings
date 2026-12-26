import type { SkillId } from "../core/types";
import type { JungleId } from "../game/characters/types"; // a drawn jungle animal (the region guides and friends are all from the Jungle)

/**
 * A collectible creature. Each Wonderling is bound 1:1 to a skill in the DAG and
 * is earned when that skill is mastered — the reward is *contingent on genuine
 * progress*, never random. Gateway skills yield the rarer "guardian" Wonderlings
 * that anchor each world-map region (spec §12). The collection is a currency
 * sink: deliberately the only persistent reward, with no variable-ratio
 * mechanics, to avoid the overjustification effect in children.
 */
export interface Wonderling {
  /** Stable id (persisted in the `collection` store). */
  id: string;
  /** Display name. */
  name: string;
  /** The skill whose mastery unlocks this Wonderling. */
  skill: SkillId;
  /** Short concept label for the card. */
  concept: string;
  /** World-map region (≈ skill cluster) this creature belongs to. */
  region: string;
  /** True for gateway-skill guardians (the region anchors). */
  gateway: boolean;
}

/**
 * A world-map region — a cluster of related skills (spec §12 "regions ≈ skill clusters"), shown
 * on the jungle journey map as a station with its guide from Tyler's jungle cast
 * (`docs/plans/2026-10-16-jungle-revamp.md`). The ids are stable (saved progress and the Godot
 * build key on them); the names are what the child reads.
 */
export interface Region {
  id: string;
  name: string;
  skills: SkillId[];
  /** The jungle animal who guides this station. */
  guide: JungleId;
}

export const REGIONS: Region[] = [
  { id: "number_meadow", name: "Banana Grove", guide: "beaker", skills: ["number_sense.count", "number_sense.one_more_less", "number_sense.cardinality", "number_sense.compare"] },
  { id: "fact_forest", name: "Lily Pond", guide: "rhythm", skills: ["fluency.make_ten", "fluency.add_within_20"] },
  { id: "place_valley", name: "Tower Cliffs", guide: "atlas", skills: ["place_value.teen", "place_value.two_digit"] },
  { id: "balance_bay", name: "Seesaw River", guide: "pixel", skills: ["equality.relation", "equality.unknown_position"] },
];

/**
 * One Wonderling per skill node. Names are warm and concept-themed; `gateway`
 * mirrors the DAG's gateway flags so the catalog and the skill graph can't drift
 * (the catalog test asserts this).
 */
export const WONDERLINGS: Wonderling[] = [
  { id: "tally", name: "Tally", skill: "number_sense.count", concept: "Counting", region: "number_meadow", gateway: true },
  { id: "nextdoor", name: "Nextdoor", skill: "number_sense.one_more_less", concept: "One more, one less", region: "number_meadow", gateway: false },
  { id: "howmany", name: "Howmany", skill: "number_sense.cardinality", concept: "How many in all", region: "number_meadow", gateway: false },
  { id: "moreless", name: "Moreless", skill: "number_sense.compare", concept: "More & less", region: "number_meadow", gateway: false },
  { id: "tenny", name: "Tenny", skill: "fluency.make_ten", concept: "Make ten", region: "fact_forest", gateway: false },
  { id: "sumo", name: "Sumo", skill: "fluency.add_within_20", concept: "Adding within 20", region: "fact_forest", gateway: true },
  { id: "teenie", name: "Teenie", skill: "place_value.teen", concept: "Teen numbers", region: "place_valley", gateway: false },
  { id: "rodney", name: "Rodney", skill: "place_value.two_digit", concept: "Tens & ones", region: "place_valley", gateway: true },
  { id: "equa", name: "Equa", skill: "equality.relation", concept: "The equals sign", region: "balance_bay", gateway: true },
  { id: "boxy", name: "Boxy", skill: "equality.unknown_position", concept: "The missing number", region: "balance_bay", gateway: false },
];

/** Look up the Wonderling bound to a skill, if any. */
export function wonderlingForSkill(skill: SkillId): Wonderling | undefined {
  return WONDERLINGS.find((m) => m.skill === skill);
}
