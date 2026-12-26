/**
 * The reward catalogue (expansion plan §4 "Rewards and records"): every sticker, character,
 * background and theme a child can own in the live Jungle, each with its earning rule, the rule in
 * plain words, and a picture the app already ships.
 *
 * What is here and why:
 * - Stickers: one per Jungle skill, one per Jungle place ("thank-you" from its guide), one for
 *   helping the whole Jungle, and four milestones for skills mastered in total (1, 3, 5, 7).
 * - Characters: the Wonderlings from `catalog.ts`, read from `WONDERLINGS` (same ids, so saves that
 *   copied the old `collection` into `rewardsOwned` keep them), each earned by mastering its skill.
 * - Backgrounds: the jungle path (always yours, the starting scenery), one per Jungle place earned
 *   by helping it, and the whole jungle map earned by helping the Jungle.
 * - Themes: the default, calm and high-contrast themes are always yours and never locked;
 *   four decorative themes are earned as the count of mastered skills grows (2, 4, 6, 8).
 *
 * Art: every picture is a file under `public/` that the app already draws: an animal's sprite frame
 * (`public/sprites/<animal>/`) or a painted jungle scene (`public/sprites/jungle/`). Items without
 * their own art yet (stickers, Wonderlings, decorative themes) borrow the matching guide's frame or a
 * scene painting as their preview until dedicated art ships.
 */

import { SKILL_DAG } from "../mastery/dag"; // the skill graph: labels for skills a Wonderling does not name
import { LANDS } from "../story/lands"; // places and lands: their names for the plain-words rules
import { REGION_VARIANT } from "../game/environment/JungleBackdrop"; // which painted scene each Jungle place plays in
import type { AnimalId } from "../game/characters/types"; // the ten cast animals that have sprite frames
import { WONDERLINGS, REGIONS, wonderlingForSkill } from "./catalog"; // the Wonderlings (one per skill) and the 4 Jungle regions
import { PRACTICE } from "./friends"; // each Wonderling's skill as the thing a child practises ("making ten")
import type { ArtRef, EarnRule, RewardItem } from "./rewardTypes"; // the catalogue's shapes

/** The sprite sequences a reward picture may borrow (a subset of `SEQUENCE_FRAMES` in `game/characters/sprites.ts`). */
type SpriteSequence = "idle" | "welcome" | "celebrate1" | "celebrate2" | "celebrate3"; // sequences used as reward pictures

/** The painted jungle scenes (the `JungleVariant` names in `game/environment/JungleBackdrop.tsx`). */
type SceneVariant = "journey" | "grove" | "pond" | "cliffs" | "river"; // the five painted places

/** The land whose places are live today: the Jungle. */
export const LIVE_LAND_ID = "jungle"; // the only land with status "open"

/** Skill-count milestones that earn a milestone sticker. */
export const STICKER_MILESTONES: readonly number[] = [1, 3, 5, 7]; // 8 is covered by the "helped the Jungle" sticker

/** Skill-count milestones that earn the four decorative themes, in order. */
export const THEME_MILESTONES: readonly number[] = [2, 4, 6, 8]; // Rainy Season, Starry Night, Festival, Autumn

/**
 * A sprite frame as an art reference, built with the same file naming as `frameUrl` in
 * `game/characters/sprites.ts`. Inputs: the animal, the sequence and the frame number (from 1).
 * Returns the art reference. Changes nothing.
 */
export function spriteArt(animal: AnimalId, sequence: SpriteSequence, frame: number): ArtRef {
  const n = String(frame).padStart(2, "0"); // frame numbers are two digits on disk ("01")
  return { source: "character-sprite", file: `sprites/${animal}/${sequence}_${n}.webp` }; // public/sprites/<animal>/<sequence>_NN.webp
}

/**
 * A painted jungle scene as an art reference, built with the same file naming as `sceneUrl` in
 * `game/environment/JungleBackdrop.tsx`. Inputs: the scene and its light phase (1 to 4).
 * Returns the art reference. Changes nothing.
 */
export function sceneArt(variant: SceneVariant, phase: number): ArtRef {
  const n = String(phase).padStart(2, "0"); // light phases are two digits on disk ("01")
  return { source: "jungle-scene", file: `sprites/jungle/${variant}_${n}.webp` }; // public/sprites/jungle/<scene>_NN.webp
}

/**
 * The words a child practises for one skill: the Wonderling's practice phrase when the skill has a
 * Wonderling, else the skill's DAG label in lower case, else the raw id. Input: a skill id.
 * Returns the phrase. Changes nothing.
 */
function skillWords(skill: string): string {
  const wonderling = wonderlingForSkill(skill); // the Wonderling bound to this skill, if any
  if (wonderling && PRACTICE[wonderling.id]) return PRACTICE[wonderling.id]; // "making ten", "tens and ones"
  return SKILL_DAG[skill]?.label.toLowerCase() ?? skill; // fall back to the graph's label, then the id itself
}

/**
 * The display name of a place in any land. Input: a place id. Returns its name, or the id when the
 * place is not in `LANDS` (the catalogue test fails on that case). Changes nothing.
 */
function placeName(placeId: string): string {
  for (const land of LANDS) { // search every land in story order
    const place = land.places.find((p) => p.id === placeId); // look for the place in this land
    if (place) return place.name; // "Banana Grove"
  }
  return placeId; // unknown place: show the id rather than invent a name
}

/**
 * The display name of a land. Input: a land id. Returns its name, or the id when the land is not in
 * `LANDS`. Changes nothing.
 */
function landName(landId: string): string {
  return LANDS.find((l) => l.id === landId)?.name ?? landId; // "Wonderlings Jungle"
}

/**
 * An earning rule in plain words a grown-up reads ("Earned by mastering making ten").
 * Input: a rule. Returns one sentence without a full stop. Changes nothing.
 */
export function describeRule(rule: EarnRule): string {
  switch (rule.type) { // one branch per rule type
    case "alwaysOwned":
      return "Always yours, from the very start"; // never locked
    case "skillMastered":
      return `Earned by mastering ${skillWords(rule.skill)}`; // one skill
    case "placeHelped":
      return `Earned by helping ${placeName(rule.place)} (mastering all of its skills)`; // every skill of one place
    case "landHelped":
      return `Earned by helping every place in ${landName(rule.land)}`; // every live place of one land
    case "skillsMasteredCount":
      return `Earned by mastering ${rule.count} ${rule.count === 1 ? "skill" : "skills"} in all`; // a running total, never reset
  }
}

/**
 * Builds one catalogue item with its plain-words rule written from its rule, so the two can never
 * disagree. Input: the item without `ruleText`. Returns the full item. Changes nothing.
 */
function item(fields: Omit<RewardItem, "ruleText">): RewardItem {
  return { ...fields, ruleText: describeRule(fields.rule) }; // attach the sentence made from the rule
}

/** The Jungle region a place id belongs to; throws at load if the catalogue names an unknown region. */
function region(placeId: string) {
  const found = REGIONS.find((r) => r.id === placeId); // the region with this id
  if (!found) throw new Error(`rewardCatalog: unknown Jungle region ${placeId}`); // a typo fails loudly at import
  return found; // the region: its name, skills and guide
}

/** Celebration sequences used for a place's skill stickers, by the skill's position in its place. */
const SKILL_STICKER_SEQUENCE: readonly SpriteSequence[] = ["celebrate1", "celebrate2", "celebrate3"]; // first, second, third skill

/** One sticker per Jungle skill, pictured by its place's guide celebrating. */
const SKILL_STICKERS: RewardItem[] = REGIONS.flatMap((r) =>
  r.skills.map((skill, i) => {
    const wonderling = wonderlingForSkill(skill); // the Wonderling whose concept names the sticker
    return item({
      id: `sticker.skill.${wonderling?.id ?? skill}`, // e.g. "sticker.skill.tenny"
      kind: "sticker", // lives in the sticker book
      name: `${wonderling?.concept ?? SKILL_DAG[skill]?.label ?? skill} sticker`, // e.g. "Make ten sticker"
      rule: { type: "skillMastered", skill }, // earned by mastering this skill
      art: spriteArt(r.guide, SKILL_STICKER_SEQUENCE[i % SKILL_STICKER_SEQUENCE.length], 1), // the place's guide, a different celebration per skill
    });
  }),
);

/** One "thank-you" sticker per Jungle place, pictured by its guide waving. */
const PLACE_STICKERS: RewardItem[] = REGIONS.map((r) =>
  item({
    id: `sticker.place.${r.id}`, // e.g. "sticker.place.number_meadow"
    kind: "sticker", // lives in the sticker book
    name: `${r.name} thank-you`, // e.g. "Banana Grove thank-you"
    rule: { type: "placeHelped", place: r.id }, // earned by helping the place
    art: spriteArt(r.guide, "welcome", 6), // the guide's wave, last frame
  }),
);

/** The sticker for helping every live place in the Jungle, pictured by Beaker, the Jungle's host. */
const LAND_STICKER: RewardItem = item({
  id: "sticker.land.jungle", // the Jungle's land sticker
  kind: "sticker", // lives in the sticker book
  name: "Jungle helper", // process praise: what the child did, not what the child is
  rule: { type: "landHelped", land: LIVE_LAND_ID }, // earned by helping the whole Jungle
  art: spriteArt("beaker", "celebrate3", 8), // Beaker's biggest celebration, last frame
});

/** Journey the Butterfly's frames for the milestone stickers, in milestone order (collectible art: she celebrates only in Butterfly Meadow). */
const MILESTONE_ART: readonly ArtRef[] = [
  spriteArt("journey", "celebrate1", 4), // 1 skill
  spriteArt("journey", "celebrate2", 6), // 3 skills
  spriteArt("journey", "celebrate3", 8), // 5 skills
  spriteArt("journey", "welcome", 6), // 7 skills
];

/** Child-facing words for each milestone count. */
const COUNT_WORDS: Readonly<Record<number, string>> = { 1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight" }; // counts spelled out for pre-readers' grown-ups

/** One sticker per skill-count milestone. */
const MILESTONE_STICKERS: RewardItem[] = STICKER_MILESTONES.map((count, i) =>
  item({
    id: `sticker.milestone.${count}`, // e.g. "sticker.milestone.3"
    kind: "sticker", // lives in the sticker book
    name: `${COUNT_WORDS[count] ?? String(count)} ${count === 1 ? "skill" : "skills"} grown`, // e.g. "Three skills grown"
    rule: { type: "skillsMasteredCount", count }, // earned when this many skills are mastered
    art: MILESTONE_ART[i], // Journey's frame for this milestone
  }),
);

/** Every sticker: skills, places, the Jungle, milestones. */
export const STICKERS: readonly RewardItem[] = [...SKILL_STICKERS, ...PLACE_STICKERS, LAND_STICKER, ...MILESTONE_STICKERS]; // 10 + 4 + 1 + 4 = 19

/** The Wonderlings (one per skill) as corner buddies, read from `WONDERLINGS` (same ids, so old saves keep them). */
export const CHARACTERS: readonly RewardItem[] = WONDERLINGS.map((m) =>
  item({
    id: m.id, // the Wonderling's own id ("tally"), as stored by the old `collection` store
    kind: "character", // a corner buddy
    name: m.name, // "Tally"
    rule: { type: "skillMastered", skill: m.skill }, // earned by mastering its skill, as `award.ts` always did
    art: spriteArt(region(m.region).guide, "idle", 1), // its region's guide, until Wonderling art ships
  }),
);

/** The scenery behind the map and the play screen. */
export const BACKGROUNDS: readonly RewardItem[] = [
  item({
    id: "background.journey", // the starting scenery
    kind: "background", // shown behind the map and Stage
    name: "Jungle path", // the journey map's painting
    rule: { type: "alwaysOwned" }, // a starting choice is never locked
    art: sceneArt("journey", 1), // the journey painting, first light phase
  }),
  ...REGIONS.map((r) =>
    item({
      id: `background.${r.id}`, // e.g. "background.fact_forest"
      kind: "background", // shown behind the map and Stage
      name: r.name, // "Lily Pond"
      rule: { type: "placeHelped", place: r.id }, // earned by helping that place
      art: sceneArt(REGION_VARIANT[r.id] as SceneVariant, 1), // the place's own painting
    }),
  ),
  item({
    id: "background.jungle_map", // the whole jungle as one picture
    kind: "background", // shown behind the map and Stage
    name: "Whole jungle map", // the wide painted map
    rule: { type: "landHelped", land: LIVE_LAND_ID }, // earned by helping the whole Jungle
    art: { source: "jungle-scene", file: "sprites/jungle/map_landscape_wide.webp" }, // the wide landscape map painting
  }),
];

/** The ids of the themes that are always available; accessibility is never a reward. */
export const ALWAYS_OWNED_THEME_IDS: readonly string[] = ["theme.default", "theme.calm", "theme.high_contrast"]; // default, calm, high contrast

/** The four decorative themes, in milestone order, with each one's preview painting. */
const DECORATIVE_THEMES: readonly { id: string; name: string; art: ArtRef }[] = [
  { id: "theme.rainy_season", name: "Rainy Season", art: sceneArt("pond", 2) }, // the pond painting as its preview
  { id: "theme.starry_night", name: "Starry Night", art: sceneArt("river", 3) }, // the river painting as its preview
  { id: "theme.festival", name: "Festival", art: sceneArt("grove", 3) }, // the grove painting as its preview
  { id: "theme.autumn", name: "Autumn", art: sceneArt("cliffs", 2) }, // the cliffs painting as its preview
];

/** Colour and particle sets for the whole app. */
export const THEMES: readonly RewardItem[] = [
  item({ id: "theme.default", kind: "theme", name: "Jungle", rule: { type: "alwaysOwned" }, art: sceneArt("journey", 1) }), // the app's own colours, always yours
  item({ id: "theme.calm", kind: "theme", name: "Calm", rule: { type: "alwaysOwned" }, art: sceneArt("journey", 4) }), // calm colours, pictured by the jungle path painting, no animal (Zen lives in Hammock Hollow only), always yours
  item({ id: "theme.high_contrast", kind: "theme", name: "High contrast", rule: { type: "alwaysOwned" }, art: sceneArt("journey", 2) }), // strong contrast, pictured by the jungle path painting, no animal (Newton lives in Clean-Up Creek only), always yours
  ...DECORATIVE_THEMES.map((t, i) =>
    item({
      id: t.id, // e.g. "theme.autumn"
      kind: "theme", // a colour and particle set
      name: t.name, // "Autumn"
      rule: { type: "skillsMasteredCount", count: THEME_MILESTONES[i] }, // earned as mastered skills add up
      art: t.art, // its preview painting
    }),
  ),
];

/** The whole catalogue, in tab order: stickers, characters, backgrounds, themes. */
export const REWARD_CATALOGUE: readonly RewardItem[] = [...STICKERS, ...CHARACTERS, ...BACKGROUNDS, ...THEMES]; // 19 + 10 + 6 + 7 = 42

/**
 * Looks up one catalogue item. Input: an item id. Returns the item, or undefined for an unknown id.
 * Changes nothing.
 */
export function rewardById(id: string): RewardItem | undefined {
  return REWARD_CATALOGUE.find((r) => r.id === id); // linear scan over 42 items
}
