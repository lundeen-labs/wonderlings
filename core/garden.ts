/**
 * The arithmetic of Coral Garden's two activity kinds, in one place so the grader, the diagnoser,
 * the hint ladder, the scene builders and the story copy always agree on the numbers.
 *
 * bar_model (CCSS 1.OA.1, the three join/separate situations):
 *   join  result unknown  parts[0] + parts[1] = ?        the whole is unknown
 *   join  change unknown  parts[0] + ?        = whole    the second part is unknown
 *   join  start  unknown  ?        + parts[1] = whole    the first part is unknown
 *   leave result unknown  whole    - parts[1] = ?        the first part (the fish that stayed) is unknown
 *   leave change unknown  whole    - ?        = parts[0] the second part (the fish that left) is unknown
 *   leave start  unknown  ?        - parts[1] = parts[0] the whole is unknown
 *
 * add_three (1.OA.2 and 1.OA.3): three addends; the strategy is to find two that make ten.
 */

import type { Activity } from "./types";

export type BarModel = Extract<Activity, { type: "bar_model" }>;
export type AddThree = Extract<Activity, { type: "add_three" }>;

/** Where the bar's unknown is: the whole bar, or part room 0 or 1. */
export type BarSlot = "whole" | 0 | 1;

/** The scene snap id of a bar model's box: the whole room or a part room (scenes/barModelScene.ts). */
export function barSnapId(slot: BarSlot): string {
  return slot === "whole" ? "bar-whole" : `bar-part-${slot}`;
}

/** The whole of a bar model: the two parts together. */
export function barWhole(a: BarModel): number {
  return a.parts[0] + a.parts[1];
}

/** Which box of the bar holds the story's unknown (see the table above). */
export function barUnknownSlot(a: BarModel): BarSlot {
  if (a.unknown === "change") return 1;
  if (a.action === "join") return a.unknown === "result" ? "whole" : 0;
  return a.unknown === "result" ? 0 : "whole";
}

/** The number that answers a bar model: the value of its unknown box or compare target. */
export function barKey(a: BarModel): number {
  if (a.unknown === "difference") return Math.abs(a.parts[0] - a.parts[1]);
  if (a.unknown === "larger") return Math.max(a.parts[0], a.parts[1]);
  if (a.unknown === "smaller") return Math.min(a.parts[0], a.parts[1]);
  const slot = barUnknownSlot(a);
  return slot === "whole" ? barWhole(a) : a.parts[slot];
}

/** The sum of three addends. */
export function addThreeTotal(a: AddThree): number {
  return a.addends[0] + a.addends[1] + a.addends[2];
}

/** The positions of the first two addends that make ten, or null when no two do. */
export function tenPair(addends: readonly [number, number, number]): [number, number] | null {
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (addends[i] + addends[j] === 10) return [i, j];
  return null;
}
