/**
 * The props every Wave C science board takes. A board draws one science item, lets the child set it up, and
 * reports the child's final setup through `onAnswer` as a `ScienceAnswer`; it never grades (that is
 * `gradeScience` in `content/scienceKinds.ts`). No runtime code: types only.
 */

import type { ScienceAnswer, ScienceItem } from "../../content/scienceKinds"; // the item and answer shapes the boards share

/** What the player passes to a science board. `I` narrows the item to the board's own kind. */
export interface ScienceBoardProps<I extends ScienceItem> {
  item: I; // the item to draw
  onAnswer: (answer: ScienceAnswer) => void; // called once per commit with the child's setup
  reducedMotion: boolean; // true: no movement, outcomes jump straight to their end
  calmMode?: boolean; // true: low-stimulation, no decorative motion either
  celebrating?: boolean; // true: the celebration beat is playing, so every control is disabled
}

/** The item of one science kind, e.g. `ItemOf<"sun_shade">`. */
export type ItemOf<T extends ScienceItem["type"]> = Extract<ScienceItem, { type: T }>; // narrow the union by its type tag
