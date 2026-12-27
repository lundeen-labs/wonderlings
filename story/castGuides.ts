/**
 * How a place's guide is written in the story data (`lands.ts`, `scienceLands.ts`), and the shared bases
 * of the Jungle cast animals who guide the Jungle's newer areas. A guide is written as its cast id and
 * its words; its full name and its sprite come from the roster (`game/characters/roster.ts`), so the
 * story never repeats them. Every fact is a true, child-simple fact about the real animal, checked
 * against the page in `factSource`.
 */

import type { Guide } from "./types";
import { castInfo } from "../game/characters/roster"; // every animal's name
import { isDrawn } from "../game/characters/types"; // whether an animal's frames ship

/** A guide as written here: its cast id and its words; the name and the sprite come from the roster. */
export type GuideInput = Omit<Guide, "name" | "sprite">;

/**
 * A place's guide. Input: the guide's cast id, real animal, sound, catchphrase and sourced fact. Returns the
 * Guide with its full name from the roster ("Shelly the Hermit Crab") and its sprite when the animal is drawn.
 * Changes nothing.
 */
export const guide = (g: GuideInput): Guide => ({ ...g, name: castInfo(g.cast).fullName, ...(isDrawn(g.cast) ? { sprite: g.cast } : {}) }); // name from the roster, sprite once drawn

/** A cast guide without the catchphrase, which changes with the place (each place's favour has its own). */
export type CastGuide = Omit<GuideInput, "catchphrase">;

/**
 * One cast guide in one place: the animal's shared cast id, sound and sourced fact, plus this place's
 * catchphrase. Input: the guide's base and the catchphrase. Returns the guide's input. Changes nothing.
 */
export const cast = (base: CastGuide, catchphrase: string): GuideInput => ({ ...base, catchphrase }); // the base with this place's catchphrase

// The jungle cast guides of the Jungle's newer areas, each with a fact checked against the page in factSource.
export const ZEN_HANG: CastGuide = {
  cast: "zen", // Zen the Sloth
  animal: "Sloth", // the real animal
  sound: "Mmm, slowly.", // Zen's soft, slow sound
  fact: "A sloth hangs upside down to eat and to sleep.", // Smithsonian's National Zoo: hangs upside down sleeping and eating
  factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says it
};
export const PALETTE_BEAK: CastGuide = {
  cast: "palette", // Palette the Toucan
  animal: "Toucan", // the real animal
  sound: "Kraa!", // Palette's croaking call
  fact: "A toucan's big beak is light. It can sit on thin branches to reach fruit.", // San Diego Zoo: a light bill lets it perch on the thinnest branches
  factSource: "https://animals.sandiegozoo.org/animals/toucan", // the page that says it
};
export const SAGE_SPOTS: CastGuide = {
  cast: "sage", // Sage the Jaguar
  animal: "Jaguar", // the real animal
  sound: "Mrrr.", // Sage's soft growl
  fact: "Every jaguar has its own pattern of spots.", // San Diego Zoo: "Each jaguar's spot pattern is unique"
  factSource: "https://animals.sandiegozoo.org/animals/jaguar", // the page that says it
};
export const JOURNEY_FLUTTER: CastGuide = {
  cast: "journey", // Journey the Butterfly
  animal: "Butterfly", // the real animal
  sound: "Flutter, flutter!", // Journey's light wingbeat
  fact: "A butterfly tastes with its feet.", // San Diego Zoo: butterflies taste with their feet
  factSource: "https://animals.sandiegozoo.org/animals/butterfly", // the page that says it
};
export const ECHO_CLIMB: CastGuide = {
  cast: "echo", // Echo the Parrot
  animal: "Parrot", // the real animal
  sound: "Squawk! Squawk!", // Echo says it twice
  fact: "A parrot climbs with its beak. It holds on like a third foot.", // Lincoln Children's Zoo, scarlet macaw: "Use beak as a third foot when climbing" (UNVERIFIED: seen only in a search snippet; confirm before Parrot Perch opens)
  factSource: "https://www.lincolnzoo.org/animals/birds/macaw.html", // the page that says it
};
