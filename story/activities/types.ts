/**
 * The shape of one row of the K-5 activity list (`index.ts`): one activity, taught by one animal in its own
 * place at one grade. The fields follow the plan's table (`docs/curriculum/k5-activities.psv`) in order, with
 * the final skill id and the ids it also serves added (design: k5 steps 1-2, section 1.2).
 */

import type { BoardId } from "./boards";

/** The subject a land teaches, as the table's land headings give it. */
export type LandSubject = "math" | "reading" | "science";

/** One board an activity is played on, with its mode when the table names one ("Seesaw scale" is the seesaw's weight mode). */
export interface BoardUse {
  board: BoardId;
  mode?: string;
}
