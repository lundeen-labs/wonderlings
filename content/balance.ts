import type { Activity, Expr } from "../core/types";

/**
 * The seesaw's arithmetic, shared by the grader, the diagnoser, the hints, the story copy and the
 * renderer so that all of them read a `balance_equation` the same way. Pure, no dependencies.
 *
 * Three shapes of item (see `core/types.ts`):
 *   - the whole missing pan is the box ("2 + 3 = ?"): the child loads that pan to the other side's total;
 *   - part of the missing pan is the box ("? + 3 = 5", "3 + 5 = ? + 6"): the other number already sits on
 *     that pan as fixed stones and the child adds the box's stones (`unknown`);
 *   - nothing is missing (`missing: "neither"`, "7 = 8 − 1"): both pans are loaded and the child says
 *     whether the seesaw stays level, which is whether the equation is true.
 */

export type BalanceActivity = Extract<Activity, { type: "balance_equation" }>;
type Side = "left" | "right";

/** The value of one side of an equation. */
export function exprValue(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/** One side written as the child reads it: "7", "8 - 1". */
export function exprLabel(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

/** True when the child judges the equation instead of loading a pan (a true/false item). */
export function isJudgeItem(a: BalanceActivity): a is BalanceActivity & { missing: "neither" } {
  return a.missing === "neither";
}

/** Whether both sides weigh the same: the truth of the equation. */
export function balanceHolds(a: BalanceActivity): boolean {
  return exprValue(a.left) === exprValue(a.right);
}

/** The pan the child loads. Throws for a true/false item, which has none. */
export function missingSide(a: BalanceActivity): Side {
  if (a.missing === "neither") throw new Error(`${a.id} is a true/false item: no pan is missing`);
  return a.missing;
}

/** The loaded side the child matches (the other pan). */
export function shownSide(a: BalanceActivity): Side {
  return missingSide(a) === "right" ? "left" : "right";
}

/** The number of stones already fixed on the child's pan: the known part of a partly-hidden side, else 0. */
export function givenOnPan(a: BalanceActivity): number {
  const side = a[missingSide(a)];
  if (a.unknown === undefined || typeof side === "number") return 0;
  return a.unknown === "left" ? side.right : side.left;
}

/** The number in the box, which is how many stones the child adds: the answer key. */
export function balanceKey(a: BalanceActivity): number {
  const side = a[missingSide(a)];
  if (a.unknown === undefined || typeof side === "number") return exprValue(side);
  return a.unknown === "left" ? side.left : side.right;
}

/** The missing pan as written, with the box: "?", "? + 3", "2 + ?". */
export function missingLabel(a: BalanceActivity): string {
  const side = a[missingSide(a)];
  if (a.unknown === undefined || typeof side === "number") return "?";
  return a.unknown === "left" ? `? ${side.op} ${side.right}` : `${side.left} ${side.op} ?`;
}
