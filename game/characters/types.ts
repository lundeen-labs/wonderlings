/** The drawn cast: every animal whose sprite frames ship under `public/sprites/<id>/` (the ten jungle animals). */
export const JUNGLE_IDS = ["newton", "beaker", "rhythm", "atlas", "pixel", "palette", "zen", "echo", "sage", "journey"] as const; // the ten drawn BrainBuddies animals (Newton's place is in Rainy Wetlands)
export type JungleId = (typeof JUNGLE_IDS)[number]; // a drawn BrainBuddies animal, described in roster.ts ANIMALS
/** The natives whose frames are drawn, reviewed and packed (`scripts/sprites/ship_animal.sh`), in story order. */
export const DRAWN_NATIVES = [
  "shelly", "otto", "clementine", "inky", // Coral Reef
  "bluebell", "albert", "hummy", "gus", // Sky Isles
  "cammie", "rosie", "finn", "tilly", // Sunny Desert
  "gracie", "marty", "luna", "yuki", // Snowy Mountains
  "mo", "gigi", "ziggy", "leo", // Sunny Savanna
  "frost", "poppy", "bo", "bella", // Polar Ice
  "lumi", "orbit", "nova", "twinkle", // Starlit Space
  "dash", "kip", "paddle", "sal", "ripple", "nell", // Word Waterfall
  "bea", "nutmeg", "inchy", "hazel", "dabble", // Alphabet Orchard
  "penny", "roxie", "millie", "ollie", "mimi", // Storybook Town
  "dottie", "clover", "chip", "rory", // Discovery Grove
  "bruno", "sunny", "ringo", "tucker", "patch", // Tinker Canyon
  "hattie", "moss", "zip", "benny", // Rainy Wetlands
] as const satisfies readonly NativeId[]; // all 57 natives ship 67/67 sprite frames, land by land in story order
export const DRAWN = [...JUNGLE_IDS, ...DRAWN_NATIVES] as const; // the folders under public/sprites (roster.test.ts checks they match)
export type AnimalId = (typeof DRAWN)[number]; // a cast member that can be shown as a sprite

/**
 * The native animals of the thirteen lands beyond the Jungle, four to six per land, in story order. Each one
 * has its own personality and voice (`roster.ts` NATIVES, `scripts/narration/voices.json`) and becomes an
 * `AnimalId` once its frames are drawn and its id moves into DRAWN.
 */
export const NATIVE_IDS = [
  "shelly", "otto", "clementine", "inky", // Coral Reef
  "bluebell", "albert", "hummy", "gus", // Sky Isles
  "cammie", "rosie", "finn", "tilly", // Sunny Desert
  "gracie", "marty", "luna", "yuki", // Snowy Mountains
  "mo", "gigi", "ziggy", "leo", // Sunny Savanna
  "frost", "poppy", "bo", "bella", // Polar Ice
  "lumi", "orbit", "nova", "twinkle", // Starlit Space
  "dash", "kip", "paddle", "sal", "ripple", "nell", // Word Waterfall
  "bea", "nutmeg", "inchy", "hazel", "dabble", // Alphabet Orchard
  "penny", "roxie", "millie", "ollie", "mimi", // Storybook Town
  "dottie", "clover", "chip", "rory", // Discovery Grove
  "bruno", "sunny", "ringo", "tucker", "patch", // Tinker Canyon
  "hattie", "moss", "zip", "benny", // Rainy Wetlands
] as const;
export type NativeId = (typeof NATIVE_IDS)[number]; // an animal of a land beyond the Jungle

/** Every animal in the World: the drawn jungle cast and every land's natives. Each speaks in its own voice. */
export type CastId = AnimalId | NativeId;

/**
 * The human storyteller's voice id (the `narrator` row in `scripts/narration/voices.json`, kept human by
 * `render.py`). There is no companion animal: the narrator speaks the prologue, the land moments, the
 * welcome and the World map, and an activity's hints are spoken by the animal of the place being played.
 */
export const NARRATOR = "narrator" as const;
/** Who speaks a line: the human narrator, or an animal in its own voice. */
export type Speaker = CastId | typeof NARRATOR;

/** Whether a cast member's sprite frames ship, so it can be shown as a Character. Input: a cast id. Returns the type guard. */
export function isDrawn(id: CastId): id is AnimalId {
  return (DRAWN as readonly string[]).includes(id); // drawn when its id is in the drawn list
}

export type CharacterState =
  | "idle"
  | "welcome"
  | "demonstrate"
  | "celebrate1"
  | "celebrate2"
  | "celebrate3"
  | "encourage"
  | "hint"
  | "support"
  | "attention";

/**
 * How long each state plays, exactly as Tyler's BrainBuddies spec sets it ("Animation Trigger
 * System"): welcome 2 s, demonstration 3 s, celebrations 1.5 / 2.5 / 3.5 s, encouragement 2 s,
 * hint gesture 3 s, extended support 4 s, attention-getting 2 s. Idle is the endless 2 s breath.
 */
export const STATE_DURATION_MS: Record<Exclude<CharacterState, "idle">, number> = {
  welcome: 2000,
  demonstrate: 3000,
  celebrate1: 1500,
  celebrate2: 2500,
  celebrate3: 3500,
  encourage: 2000,
  hint: 3000,
  support: 4000,
  attention: 2000,
};

/** The length of one idle breath, from the spec's "continuous breathing animation (2-second loop)". */
export const IDLE_LOOP_MS = 2000;

export const ACTIVE_STATES = Object.keys(STATE_DURATION_MS) as Exclude<CharacterState, "idle">[];

export const ALL_STATES: readonly CharacterState[] = ["idle", ...ACTIVE_STATES];
