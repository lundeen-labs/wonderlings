/**
 * The reward catalogue (expansion plan §4 "Rewards and records"): every sticker, character,
 * background and theme a child can own in the live Jungle, each with its earning rule, the rule in
 * plain words, and a picture the app already ships.
 *
 * What is here and why:
 * - Stickers: built from every open land in `story/lands.ts`: one per skill of each live place, one
 *   per live place ("thank-you" from its guide), and one for helping the whole land (the Jungle's
 *   "Jungle helper"; every other land's souvenir, such as the Coral Reef's shell porthole), plus
 *   four milestones for skills mastered in total (1, 3, 5, 7). A place that opens gets its stickers
 *   with no edit here.
 * - Characters: the 10 Wonderlings from `catalog.ts` (Jungle only: they have no art of their own yet), read from `WONDERLINGS` (same ids, so saves that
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
import { LANDS, livePlaces } from "../story/lands"; // open lands build their stickers; names write the rules
import type { Land, Place } from "../story/types"; // the land and place shapes
import { REGION_VARIANT } from "../game/environment/JungleBackdrop"; // which painted scene each Jungle place plays in
import type { AnimalId } from "../game/characters/types"; // the ten cast animals that have sprite frames
import { WONDERLINGS, REGIONS, wonderlingForSkill } from "./catalog"; // the 10 Wonderlings and the 4 Jungle regions
import { PRACTICE } from "./friends"; // each Wonderling's skill as the thing a child practises ("making ten")
import type { ArtRef, EarnRule, RewardItem } from "./rewardTypes"; // the catalogue's shapes

/** The sprite sequences a reward picture may borrow (a subset of `SEQUENCE_FRAMES` in `game/characters/sprites.ts`). */
type SpriteSequence = "idle" | "welcome" | "celebrate1" | "celebrate2" | "celebrate3"; // sequences used as reward pictures

/** The painted jungle scenes (the `JungleVariant` names in `game/environment/JungleBackdrop.tsx`). */
type SceneVariant = "journey" | "grove" | "pond" | "cliffs" | "river"; // the five painted places

/** The first land, whose Wonderlings, backgrounds and "Jungle helper" sticker are older than the other lands' rewards. */
export const LIVE_LAND_ID = "jungle"; // the Jungle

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

/**
 * The open lands, in story order: the lands whose live places a child can play today. Every
 * land- and place-bound sticker is built from these, so a land or an area that opens in
 * `story/lands.ts` gets its stickers with no edit here. Changes nothing.
 */
export function openLands(): Land[] {
  return LANDS.filter((l) => l.status === "open"); // charted lands give nothing until they open
}

/**
 * A land's painted map as an art reference, the same file `landMapUrl` in `world/landMaps.ts`
 * draws. Input: a land id. Returns the art reference. Changes nothing.
 */
export function landPaintingArt(landId: string): ArtRef {
  return { source: "land-painting", file: `sprites/lands/${landId}/map.webp` }; // public/sprites/lands/<land>/map.webp
}

/**
 * A place's guide's frame when the guide is drawn, else the land's painting (never a picture
 * that does not ship). Inputs: the land, the place, the sequence and the frame. Changes nothing.
 */
function guideArt(land: Land, place: Place, sequence: SpriteSequence, frame: number): ArtRef {
  return place.guide.sprite ? spriteArt(place.guide.sprite, sequence, frame) : landPaintingArt(land.id); // the guide, or the land it lives in
}

/**
 * A souvenir as a sticker name: the sentence form from `lands.ts` without its leading article,
 * with a capital ("a shiny shell porthole" becomes "Shiny shell porthole"). Changes nothing.
 */
export function souvenirName(souvenir: string): string {
  const bare = souvenir.replace(/^(a|an|the)\s+/i, ""); // drop "a", "an" or "the"
  return bare.charAt(0).toUpperCase() + bare.slice(1); // capital first letter
}

/** One sticker per skill of a live place, pictured by the place's guide celebrating (a different celebration per skill). */
function skillStickers(land: Land, place: Place): RewardItem[] {
  return place.skills.map((skill, i) => {
    const wonderling = wonderlingForSkill(skill); // a Jungle skill's Wonderling names its sticker, so saved ids stay the same
    return item({
      id: `sticker.skill.${wonderling?.id ?? skill}`, // e.g. "sticker.skill.tenny", "sticker.skill.subtraction.part_whole"
      kind: "sticker", // lives in the sticker book
      name: `${wonderling?.concept ?? SKILL_DAG[skill]?.label ?? skill} sticker`, // e.g. "Make ten sticker", "Parts and whole sticker"
      rule: { type: "skillMastered", skill }, // earned by mastering this skill
      art: guideArt(land, place, SKILL_STICKER_SEQUENCE[i % SKILL_STICKER_SEQUENCE.length], 1), // the place's guide celebrating
    });
  });
}

/** A live place's "thank-you" sticker, pictured by its guide waving; it carries the place's name. */
function placeSticker(land: Land, place: Place): RewardItem {
  return item({
    id: `sticker.place.${place.id}`, // e.g. "sticker.place.number_meadow", "sticker.place.shell_beach"
    kind: "sticker", // lives in the sticker book
    name: `${place.name} thank-you`, // e.g. "Shell Beach thank-you"
    rule: { type: "placeHelped", place: place.id }, // earned by helping the place
    art: guideArt(land, place, "welcome", 6), // the guide's wave, last frame
  });
}

/**
 * The sticker for helping every live place of a land. The Jungle's is "Jungle helper", pictured by
 * Beaker, the Jungle's host (its id is older than the other lands'); every other open land gives its souvenir
 * from `lands.ts` as a sticker, pictured by the land's own painting.
 */
function landSticker(land: Land): RewardItem {
  if (land.id === LIVE_LAND_ID) {
    return item({
      id: "sticker.land.jungle", // the Jungle's land sticker
      kind: "sticker", // lives in the sticker book
      name: "Jungle helper", // process praise: what the child did, not what the child is
      rule: { type: "landHelped", land: LIVE_LAND_ID }, // earned by helping the whole Jungle
      art: spriteArt("beaker", "celebrate3", 8), // Beaker's biggest celebration, last frame
    });
  }
  return item({
    id: `sticker.land.${land.id}`, // e.g. "sticker.land.reef"
    kind: "sticker", // lives in the sticker book
    name: souvenirName(land.souvenir), // e.g. "Shiny shell porthole"
    rule: { type: "landHelped", land: land.id }, // earned by helping every live place of the land
    art: landPaintingArt(land.id), // the land's painted map
  });
}

/** A land's stickers in book order: each live place's skill stickers, then its thank-you, then the land's own. */
function landStickers(land: Land): RewardItem[] {
  const places = livePlaces(land); // charted areas earn nothing until they ship
  if (places.length === 0) return []; // an open land with nothing live has nothing to give yet
  return [...places.flatMap((p) => skillStickers(land, p)), ...places.map((p) => placeSticker(land, p)), landSticker(land)]; // skills, thank-yous, the land
}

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

/** One group of the sticker book: a land's stickers, or the milestones that count skills in every land. */
export interface StickerSection {
  id: string; // a land id, or "milestones"
  name: string; // what the child reads on the section's button ("Coral Reef")
  art: ArtRef; // the section button's small picture: the land's host, or Journey for the milestones
  stickers: readonly RewardItem[]; // the section's stickers in book order
}

/** The sticker book's sections: one per open land with something live, in story order, then the milestones. */
export const STICKER_SECTIONS: readonly StickerSection[] = [
  ...openLands()
    .map((land) => ({ land, stickers: landStickers(land) })) // each open land's stickers
    .filter(({ stickers }) => stickers.length > 0) // a land with nothing live has no section
    .map(({ land, stickers }) => {
      const host = livePlaces(land)[0].guide.sprite; // the land's host: its first place's guide
      return { id: land.id, name: land.name, art: host ? spriteArt(host, "idle", 1) : landPaintingArt(land.id), stickers }; // the host's face, or the land's painting
    }),
  { id: "milestones", name: "Skills grown", art: spriteArt("journey", "idle", 1), stickers: MILESTONE_STICKERS }, // Journey celebrates every skill
];

/** Every sticker, section by section: each open land's skills, places and land sticker, then the milestones. */
export const STICKERS: readonly RewardItem[] = STICKER_SECTIONS.flatMap((s) => s.stickers); // today: Jungle 13 + Coral Reef 7 + milestones 4 = 24

/** The 10 Wonderlings as corner buddies, read from `WONDERLINGS` (same ids, so old saves keep them). */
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
export const REWARD_CATALOGUE: readonly RewardItem[] = [...STICKERS, ...CHARACTERS, ...BACKGROUNDS, ...THEMES]; // today 24 + 8 + 6 + 7 = 45

/**
 * Looks up one catalogue item. Input: an item id. Returns the item, or undefined for an unknown id.
 * Changes nothing.
 */
export function rewardById(id: string): RewardItem | undefined {
  return REWARD_CATALOGUE.find((r) => r.id === id); // linear scan over the catalogue
}
