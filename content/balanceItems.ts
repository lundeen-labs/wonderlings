/**
 * Seesaw River's balance items (`equality.relation`, `equality.unknown_position`), and the 50 retired
 * plain-sum items kept for saves. Re-exported by `generators.ts`.
 */

import type { Activity, CpaLevel, Expr } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

/** A side of an equation as an id fragment: "7", "8-1". */
function exprId(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left}${e.op}${e.right}`;
}

/**
 * A true/false equation on the seesaw ("7 = 8 − 1"): both pans loaded, the child says if it stays level.
 * Authored concrete (the log seesaw); the progression policy lifts it at most to the drawing. The written
 * sentence, with its = sign, is shown above the seesaw at every tier (`manipulatives/BalanceScale.tsx`
 * JudgeBoard), so the child always reads the equation they judge (1.OA.D.7 is about the symbol).
 */
function judgeItem(left: Expr, right: Expr): Activity {
  return {
    id: `balance:tf:${exprId(left)}=${exprId(right)}`,
    type: "balance_equation",
    left,
    right,
    missing: "neither",
    skills: ["equality.relation"],
    cpa: "concrete",
    promptAudio: `balance.tf.${exprId(left)}.${exprId(right)}`,
    misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
  };
}

const plus = (left: number, right: number): Expr => ({ left, op: "+", right });
const minus = (left: number, right: number): Expr => ({ left, op: "-", right });

/** How far the known number on the box's side moves from the other side's second number, tried in turn. */
const SHIFTS = [1, 2, -1, -2] as const;

/**
 * Seesaw River, which owns the meaning of the equals sign. Plain sums ("a + b = ?") are not asked here:
 * they are Lily Pond's and Hammock Hollow's (docs/curriculum/land-alignment.md).
 *
 * `equality.relation` (1.OA.D.7) is true/false only, easiest first: the same number on both sides
 * ("6 = 6"), a number first ("7 = 8 − 1", "5 = 2 + 4"), the turn-around ("5 + 2 = 2 + 5" beside the
 * look-alike "5 + 2 = 2 + 6", so it is an equals-sign check, not the properties lesson, which is Coral
 * Garden's) and expressions on both sides ("4 + 1 = 3 + 3"). Every family has true and false members,
 * so neither "always true" nor "same numbers swapped is true" is a rule that works.
 *
 * `equality.unknown_position` (1.OA.D.8), the box anywhere, easiest first:
 *   1. "? + b = c": b stones already on the pan, the child adds the box;
 *   2. "c = a + ?": the box on the right-hand side, after the plus;
 *   3. expressions on both sides with a box ("3 + 5 = ? + 6", "? + 4 = 2 + 3", "4 + 3 = 5 + ?"): the
 *      box's side holds a different known number each time (one or two more or less than the other
 *      side's), so the box is never just "one less than the first number" and the other side's total
 *      is never the answer.
 */
export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  // equality.relation: true or false.
  for (const n of [3, 6, 9]) items.push(judgeItem(n, n)); // "6 = 6"
  for (const [n, m] of [[4, 5], [7, 6]]) items.push(judgeItem(n, m)); // "4 = 5" is false
  for (const [n, a, b] of [[5, 8, 3], [7, 8, 1], [4, 6, 2], [6, 9, 3]]) {
    items.push(judgeItem(n, minus(a, b))); // "7 = 8 − 1": true
    items.push(judgeItem(n + 1, minus(a, b))); // "8 = 8 − 1": false
  }
  for (const [n, a, b] of [[5, 2, 3], [6, 2, 4], [8, 5, 3]]) {
    items.push(judgeItem(n, plus(a, b))); // "5 = 2 + 3": true
    items.push(judgeItem(n - 1, plus(a, b))); // "4 = 2 + 3": false
  }
  for (const [a, b, wrong] of [[5, 2, 6], [3, 4, 4], [6, 1, 5]]) {
    items.push(judgeItem(plus(a, b), plus(b, a))); // "5 + 2 = 2 + 5": true
    items.push(judgeItem(plus(a, b), plus(b, wrong))); // "5 + 2 = 2 + 6": false, the same look
  }
  for (const [a, b, c, d] of [
    [4, 2, 3, 3], // true
    [4, 1, 3, 3], // false
    [5, 3, 4, 4], // true
    [2, 5, 3, 3], // false
    [6, 2, 5, 3], // true
    [3, 4, 2, 6], // false
  ]) {
    items.push(judgeItem(plus(a, b), plus(c, d)));
  }

  // equality.unknown_position 1. "? + b = c": b stones already on the left pan; the child adds the box.
  // A fresh id (not the old "missing left" `balance:a+b:l`, which asked "? = c"), so the old item's
  // difficulty and solved record never attach to this question.
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      items.push({
        id: `balance:?+${b}=${a + b}`,
        type: "balance_equation",
        left: plus(a, b),
        right: a + b,
        missing: "left",
        unknown: "left",
        skills: ["equality.unknown_position"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a}.${b}.l`,
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
      });
    }
  }
  // 2. "c = a + ?": the sum first, the box after the plus.
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      items.push({
        id: `balance:${a + b}=${a}+?`,
        type: "balance_equation",
        left: a + b,
        right: plus(a, b),
        missing: "right",
        unknown: "right",
        skills: ["equality.unknown_position"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a + b}.${a}.r`,
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
      });
    }
  }
  // 3. Expressions on both sides with a box. The box's side holds d = b + shift beside the box, so the
  // box is a − shift; the shift and the box's place both vary from item to item. d is never a, so no item
  // is a turn-around whose box could be copied from the other side.
  let i = 0;
  for (let a = 2; a <= 5; a++) {
    for (let b = 2; b <= 5; b++, i++) {
      const shift = [...SHIFTS.slice(i % 4), ...SHIFTS.slice(0, i % 4)].find((k) => b + k >= 1 && a - k >= 1 && b + k !== a) ?? 1;
      const d = b + shift;
      const box = a - shift;
      const cpa: CpaLevel = a + b <= 6 ? "concrete" : "pictorial";
      const common = { type: "balance_equation" as const, skills: ["equality.unknown_position"], cpa, misconceptionTags: PRODUCIBLE_TAGS.balance_equation };
      const form = i % 3;
      if (form === 0) {
        // "a + b = ? + d"
        items.push({ ...common, id: `balance:${a}+${b}=?+${d}`, left: plus(a, b), right: plus(box, d), missing: "right", unknown: "left", promptAudio: `balance.${a}.${b}.both.${d}` });
      } else if (form === 1) {
        // "? + d = a + b"
        items.push({ ...common, id: `balance:?+${d}=${a}+${b}`, left: plus(box, d), right: plus(a, b), missing: "left", unknown: "left", promptAudio: `balance.${a}.${b}.boxleft.${d}` });
      } else {
        // "a + b = d + ?"
        items.push({ ...common, id: `balance:${a}+${b}=${d}+?`, left: plus(a, b), right: plus(d, box), missing: "right", unknown: "right", promptAudio: `balance.${a}.${b}.boxright.${d}` });
      }
    }
  }
  return items;
}

/**
 * The 50 balance items shipped before the true/false and box-anywhere puzzles ("2 + 3 = ?" with the
 * right side missing, "? = 5" with the left side missing). A plain sum is Lily Pond's idea, not Seesaw
 * River's, so they are no longer served; they keep their ids, questions and skill (`equality.relation`)
 * in `RETIRED_CONTENT` (`content/index.ts`), so a saved difficulty, solved record or attempt still
 * names a real item.
 */
export function savedBalanceItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      for (const missing of ["right", "left"] as const) {
        items.push({
          id: `balance:${a}+${b}:${missing === "right" ? "r" : "l"}`,
          type: "balance_equation",
          left: plus(a, b),
          right: a + b,
          missing,
          skills: ["equality.relation"],
          cpa: a + b <= 5 ? "concrete" : "pictorial",
          promptAudio: `balance.${a}.${b}.${missing === "right" ? "r" : "l"}`,
          misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
        });
      }
    }
  }
  return items;
}
