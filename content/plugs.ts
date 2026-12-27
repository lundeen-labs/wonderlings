/**
 * Kind plugs (the model- and analytics-agnostic rule: "a new kind is a new file, never an edit elsewhere").
 * Each strand that adds activity kinds of its own (reading, Wave B; science, Wave C) registers ONE plug here:
 * its items, its grading, what its guide says, its hint ladder and where each item lives in the World. The
 * shared code (grader, story, hints, narration lines, session, map) asks the plug instead of growing a
 * `case` per kind, so a later strand adds a module and a line in {@link PLUGS}, and nothing else.
 *
 * Pure: every function is a lookup over the strand's own module (`readingKinds`/`readingCopy`,
 * `scienceKinds`/`scienceCopy`), which read the word bank and the science tables.
 */

import type { HintStep } from "../core/types"; // the hint step names
import { gradeReading, readingItems, type ReadingAnswer, type ReadingItem } from "./readingKinds"; // reading items, grader and types
import { readingAsk, readingHints, readingPraise } from "./readingCopy"; // reading ask, hints and praise
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer, type ScienceItem } from "./scienceKinds"; // science items, grader, answer key and types
import { scienceAsk, scienceHints, sciencePraise } from "./scienceCopy"; // science ask, hints and praise

/** An item a plug owns: a reading or a science item (each carries its own `type`). */
export type PlugItem = ReadingItem | ScienceItem;
/** An answer a plug grades. */
export type PlugAnswer = ReadingAnswer | ScienceAnswer;

/** One strand's plug: everything shared code needs to serve, grade and voice its kinds. */
export interface KindPlug<I extends PlugItem = PlugItem, A extends PlugAnswer = PlugAnswer> {
  /** The strand's subject, as the World's topic cards say it. */
  subject: "reading" | "science";
  /** The item types this plug owns. */
  types: readonly I["type"][];
  /** Every item the strand serves, in teaching order. */
  items(): I[];
  /** True when the answer meets the item's goal. */
  grade(item: I, answer: A): boolean;
  /** The guide's ask. */
  ask(item: I): string;
  /** Process praise after a correct answer. */
  praise(item: I, firstTry: boolean): string;
  /** The four-rung hint ladder. */
  hints(item: I): Record<HintStep, { speech: string; caption: string }>;
  /** The id of the place (story/lands.ts) where the item is played. */
  place(item: I): string;
}

/** Where each reading kind is played (world-design §3 table 9 and 10). */
const READING_PLACE: Readonly<Record<ReadingItem["type"], string>> = {
  rhyme_pair: "rhyme_rocks", // Dash the Dipper
  syllable_clap: "drum_ledge", // Kip the Kingfisher
  sound_sort: "sound_pools", // Paddle the Platypus
  sound_boxes: "box_bridge", // Sal the Salmon
  letter_match: "letter_garden", // Bea the Honeybee
  tile_build: "tile_workshop", // Nutmeg the Squirrel
};

/** Where each science kind is played (world-design §3 tables 12 and 13). */
const SCIENCE_PLACE: Readonly<Record<ScienceItem["type"], string>> = {
  needs_provider: "needs_garden", // Dottie the Ladybug
  habitat_sort: "habitat_hills", // Clover the Rabbit
  push_pull: "push_park", // Bruno the Bighorn
  sun_shade: "warm_ledge", // Sunny the Lizard
  light_dark_see: "glow_cave", // Ringo the Ringtail
  material_sort: "materials_market", // Patch the Pack Rat
};

/** The reading strand (Wave B). */
export const READING_PLUG: KindPlug<ReadingItem, ReadingAnswer> = {
  subject: "reading", // Word Waterfall and Alphabet Orchard
  types: Object.keys(READING_PLACE) as ReadingItem["type"][], // its six kinds
  items: readingItems, // generated from the word bank
  grade: gradeReading, // keyed on the word bank
  ask: readingAsk, // the guide's ask
  praise: readingPraise, // process praise
  hints: readingHints, // the four rungs
  place: (item) => READING_PLACE[item.type], // its place
};

/** The science strand (Wave C). */
export const SCIENCE_PLUG: KindPlug<ScienceItem, ScienceAnswer> = {
  subject: "science", // Discovery Grove and Tinker Canyon
  types: Object.keys(SCIENCE_PLACE) as ScienceItem["type"][], // its six kinds
  items: scienceItems, // generated from the science tables
  grade: gradeScience, // keyed on the outcome tables
  ask: scienceAsk, // the guide's ask
  praise: sciencePraise, // process praise
  hints: scienceHints, // the four rungs
  place: (item) => SCIENCE_PLACE[item.type], // its place
};

/** Every registered plug. A new strand adds its plug here, and nothing else changes. */
export const PLUGS: readonly KindPlug[] = [READING_PLUG as unknown as KindPlug, SCIENCE_PLUG as unknown as KindPlug]; // widened to the shared shape

/** The plug that owns an item type, or undefined for a math kind (the math kinds keep their own code). */
export function plugFor(type: string): KindPlug | undefined {
  return PLUGS.find((p) => (p.types as readonly string[]).includes(type)); // the owner, if any
}

/** One correct answer for a science item (re-exported for the plugs' shared test). */
export { workedAnswer as scienceWorkedAnswer };
