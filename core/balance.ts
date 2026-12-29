/**
 * Pure relational-equality helpers for `balance_equation` activities.
 * Supports evaluating expressions on both sides, missing-side recovery,
 * missing-addend computation, and true/false equality judgment (`judge: true`).
 */

import type { Activity } from "./activityTypes";
import { evalExpr, nearlyEqual, type Expr } from "./math";

export type BalanceEquation = Extract<Activity, { type: "balance_equation" }>;

/** True when both expression sides evaluate to the same number. */
export function isEquationBalanced(left: Expr, right: Expr): boolean {
  return nearlyEqual(evalExpr(left), evalExpr(right));
}

/** Determine which side is treated as missing (respecting optional `leftMissing`/`rightMissing`). */
export function balanceMissingSide(a: BalanceEquation): "left" | "right" {
  if (a.leftMissing && !a.rightMissing) return "left";
  if (a.rightMissing && !a.leftMissing) return "right";
  return a.missing;
}

/** The expected numeric answer for a fill-in-the-blank balance equation. */
export function balanceAnswerValue(a: BalanceEquation): number {
  return evalExpr(a[balanceMissingSide(a)]);
}

/** True when the activity asks the child to judge whether the displayed equation is true or false. */
export function isBalanceTrueFalse(a: BalanceEquation): boolean {
  return a.judge === true;
}

/** Compute a missing addend given the known part and target total. */
export function balanceMissingAddend(known: number, total: number): number {
  return total - known;
}

/** Check a numeric answer against a fill-in-the-blank balance equation. */
export function checkBalanceNumeric(a: BalanceEquation, value: number): boolean {
  return nearlyEqual(value, balanceAnswerValue(a));
}

/** Check a boolean ("true" / "false") judgment against a true/false balance equation. */
export function checkBalanceJudgment(a: BalanceEquation, claimedTrue: boolean): boolean {
  return claimedTrue === isEquationBalanced(a.left, a.right);
}
