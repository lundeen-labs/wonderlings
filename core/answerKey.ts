/**
 * The answer key of the counting, facts, comparing and place-value boards, in one place (one
 * definition per quantity): the grader (`player/kernel.ts`), the diagnoser (`player/diagnose.ts`),
 * the praise (`game/story.ts`) and the abstract number sentence (`manipulatives/abstractSentence.ts`)
 * read the expected number from here, so they can never disagree.
 *
 * Restored from curriculum wave 0 (eaaadd12) onto this tree's activity union. The other boards
 * already keep their key beside their own arithmetic, and stay there: the seesaw in
 * `content/balance.ts` (`balanceKey`), Coral Garden in `core/garden.ts` (`barKey`,
 * `addThreeTotal`), Toucan Treetops in `core/treetops.ts` (`expectedCounts`).
 *
 * Pure: no imports beyond the types, no state.
 */

import type { Activity } from "./types"; // the activity union

type Of<T extends Activity["type"]> = Extract<Activity, { type: T }>; // narrow the union to one type

/** The whole a make-ten item fills: always ten (Lily Pond's raft of ten). */
export const MAKE_TEN_WHOLE = 10;

/** The missing part of a make-ten item: what the child adds to the coconuts already on the raft. */
export function missingPart(activity: Of<"make_ten">): number {
  return MAKE_TEN_WHOLE - activity.addend; // ten minus the part already shown
}

/** The three numbers of a fact, `a op b = c`, as a tuple in that order. */
export function factNumbers(activity: Of<"fact_recall">): [number, number, number] {
  const [a, op, b] = activity.fact; // the two operands and the sign
  return [a, b, op === "+" ? a + b : a - b]; // the result follows the sign
}

/** The number the child must supply for a fact item: its result. */
export function factAnswer(activity: Of<"fact_recall">): number {
  return factNumbers(activity)[2]; // the result, the only blank a Quick Facts item has
}

/**
 * The tens and ones a base-ten item's number is built from when every ten is tied (34 is 3 tens
 * and 4 ones). Input: a base-ten item. Returns `{ tens, ones }`.
 */
export function composeParts(activity: Of<"base_ten_compose">): { tens: number; ones: number } {
  return { tens: Math.floor(activity.value / 10), ones: activity.value % 10 }; // the tens digit and the ones digit
}

/**
 * The side a compare item's right answer names: "a" when the first side has more, "b" when the
 * second has more, "equal" when they are the same. Input: a compare item. Returns the choice the
 * grader accepts.
 */
export function compareAnswer(activity: Of<"compare_quantity">): "a" | "b" | "equal" {
  if (activity.a > activity.b) return "a"; // the first side has more
  if (activity.a < activity.b) return "b"; // the second side has more
  return "equal"; // the two amounts are the same
}

/** The missing number of a number bond: the whole when both parts are shown, else the second part. */
export function bondAnswer(activity: Of<"number_bond">): number {
  return activity.missing === "whole" ? activity.whole : activity.parts[1]; // the number in the empty circle
}
