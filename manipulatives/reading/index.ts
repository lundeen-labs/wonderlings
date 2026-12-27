/**
 * The six Wave B reading boards and the map from a reading item's type to its board, so the player can
 * mount `READING_BOARDS[item.type]` for any `ReadingItem`. Adding a reading kind is a new board file plus one
 * line here; the `Record` type makes a missing kind a compile error.
 */

import type { ComponentType } from "react"; // the type of a React component
import type { ReadingItem } from "../../content/readingKinds"; // the reading item union
import LetterGarden from "./LetterGarden"; // R07 letter_match
import RhymePairs from "./RhymePairs"; // R01 rhyme_pair
import SoundBoxes from "./SoundBoxes"; // R05 sound_boxes
import SoundSort from "./SoundSort"; // R04 sound_sort
import SyllableClaps from "./SyllableClaps"; // R02 syllable_clap
import TileBuilder from "./TileBuilder"; // R08 tile_build
import type { ReadingBoardProps } from "./types"; // the props every board takes

export { LetterGarden, RhymePairs, SoundBoxes, SoundSort, SyllableClaps, TileBuilder }; // each board by name
export type { ReadingBoardProps } from "./types"; // the shared props, for the player that mounts a board

/**
 * Each reading item type's board. Each entry takes the props of its own kind, so a missing or mismatched
 * board is a compile error; `readingBoardFor` mounts one for an item of the whole union.
 */
export const READING_BOARDS: { [K in ReadingItem["type"]]: ComponentType<ReadingBoardProps<Extract<ReadingItem, { type: K }>>> } = { // one board per reading item type
  rhyme_pair: RhymePairs, // Rhyme Pairs
  syllable_clap: SyllableClaps, // Syllable Claps
  sound_sort: SoundSort, // Sound Sort
  sound_boxes: SoundBoxes, // Sound Boxes
  letter_match: LetterGarden, // Letter Garden
  tile_build: TileBuilder, // Tile Builder
};

/**
 * The board for one reading item, typed for a caller that holds the whole `ReadingItem` union. The lookup by
 * `item.type` always picks the board of that item's own kind, which is what makes the widening safe.
 */
export function readingBoardFor(item: ReadingItem): ComponentType<ReadingBoardProps<ReadingItem>> {
  return READING_BOARDS[item.type] as ComponentType<ReadingBoardProps<ReadingItem>>; // the board of the item's own kind
}
