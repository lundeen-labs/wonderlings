/**
 * The contract every Wave B reading board shares. A board shows one reading item (content/readingKinds.ts),
 * lets the child answer by tap or keyboard, and commits exactly one `ReadingAnswer` upward; it never grades
 * itself (the player calls `gradeReading`).
 */

import type { ReadingAnswer, ReadingItem } from "../../content/readingKinds"; // the reading item union and its answers

/**
 * Props of a reading board, generic over the item kind it plays.
 * - `item`: the reading item to show (one kind of the `ReadingItem` union).
 * - `onAnswer`: called once per commit with the child's answer, in the shape `gradeReading` expects.
 * - `reducedMotion`: true stops every entrance, wiggle and hover motion on the board.
 * - `calmMode`: true also stops motion (low-stimulation mode); the board looks the same, only still.
 * - `celebrating`: true through the celebration beat; the board stays on screen and takes no input.
 */
export interface ReadingBoardProps<I extends ReadingItem> { // the props every reading board takes
  item: I; // the reading item this board plays
  onAnswer: (answer: ReadingAnswer) => void; // commits the child's answer to the player
  reducedMotion: boolean; // stops board motion when true
  calmMode?: boolean; // stops board motion when true (calm / low-stimulation mode)
  celebrating?: boolean; // true while the celebration beat runs: the board is shown but not interactive
}

/** The Rhyme Pairs item: a target word and three option words, one of which rhymes. */
export type RhymePairItem = Extract<ReadingItem, { type: "rhyme_pair" }>; // narrows the union to rhyme_pair
/** The Syllable Claps item: one word whose beats are tapped on the drum. */
export type SyllableClapItem = Extract<ReadingItem, { type: "syllable_clap" }>; // narrows the union to syllable_clap
/** The Sound Sort item: four words, a sound and the place (first, middle, last) to listen at. */
export type SoundSortItem = Extract<ReadingItem, { type: "sound_sort" }>; // narrows the union to sound_sort
/** The Sound Boxes item: one CVC word, one counter per sound. */
export type SoundBoxItem = Extract<ReadingItem, { type: "sound_boxes" }>; // narrows the union to sound_boxes
/** The Letter Garden item: a letter and three keyword pictures, one of which starts with its sound. */
export type LetterMatchItem = Extract<ReadingItem, { type: "letter_match" }>; // narrows the union to letter_match
/** The Tile Builder item: a CVC word and the letter tiles (its letters plus two taught extras). */
export type TileBuildItem = Extract<ReadingItem, { type: "tile_build" }>; // narrows the union to tile_build
