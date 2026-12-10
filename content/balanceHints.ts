/**
 * Seesaw River's hint ladders (`balance_equation`): the true/false seesaw, and the box to fill on one
 * side ("? + 3 = 5", "3 + 5 = ? + 6"). Called by `hintsFor` in `hintLibrary.ts`.
 */

import type { Expr, HintStep, Op } from "../core/types";
import { type BalanceActivity, balanceKey, exprLabel, exprValue, givenOnPan, isJudgeItem, missingLabel, missingSide, shownSide } from "./balance";
import type { ResolvedHint } from "./hintLibrary";

const ICON: Record<HintStep, string> = { nudge: "👀", strategy: "💡", narrowed: "🎯", worked: "📝" };

function rung(step: HintStep, speech: string, caption: string, extra: Partial<ResolvedHint> = {}): ResolvedHint {
  return { step, speech, caption, icon: ICON[step], ...extra };
}

/** One side of an equation in words: "8 minus 1". */
function exprWords(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${opWord(e.op)} ${e.right}`;
}

function opWord(op: Op): string {
  return op === "+" ? "plus" : "minus";
}

/** "1 space", "3 spaces": a count with its noun in the right number. */
function counted(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function balanceHints(activity: BalanceActivity): Record<HintStep, ResolvedHint> {
  if (isJudgeItem(activity)) return balanceJudge(activity);
  const missing = missingSide(activity);
  const known = activity[shownSide(activity)];
  const knownVal = exprValue(known);
  const answer = balanceKey(activity);
  const knownText = exprLabel(known);
  const given = givenOnPan(activity);
  const glow = { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } } as const;
  if (given > 0) {
    // Part of the child's side is already loaded: the box is what it still needs.
    const boxed = missingLabel(activity);
    return {
      nudge: rung("nudge", "Make both sides weigh the same.", "Make it level — both sides equal."),
      strategy: rung(
        "strategy",
        `Count the full side. Then count the ${counted(given, "stone", "stones")} already on your side, and add stones until it matches.`,
        "Count the full side, then add to your side until it matches.",
      ),
      narrowed: rung(
        "narrowed",
        `The other side shows ${exprWords(known)}, which is ${knownVal}. Your glowing side has ${given} already. Add stones until it is ${knownVal} too.`,
        `Other side: ${knownVal}. Your side has ${given}. Add stones to match.`,
        glow,
      ),
      worked: rung(
        "worked",
        `Watch: ${exprWords(known)} is ${knownVal}. ${given} and ${answer} make ${knownVal}, so the box is ${answer}. Now you try.`,
        `${knownText} = ${knownVal}, and ${given} + ${answer} = ${knownVal}: the box is ${answer}. Now you try!`,
        {
          workedExample: {
            steps: [
              `Count the full side, ${knownText}: it equals ${knownVal}.`,
              `Your side, ${boxed}, already has ${given}.`,
              `${given} and ${answer} more make ${knownVal}.`,
              `So the box is ${answer}.`,
              "Now you try.",
            ],
          },
        },
      ),
    };
  }
  return {
    nudge: rung(
      "nudge",
      "Make both sides weigh the same.",
      "Make it level — both sides equal."
    ),
    strategy: rung(
      "strategy",
      "Find the side you can already count, then make the other side match it.",
      "Count the known side, then match the other side to it."
    ),
    narrowed: rung(
      "narrowed",
      `Count the side that shows ${knownText}. Then build the glowing empty side until it is the same.`,
      "Count the full side. Build the glowing side to match it.",
      glow
    ),
    worked: rung(
      "worked",
      `Watch: ${knownText} equals ${knownVal}, so the missing part must make the other side ${knownVal} too — that's ${answer}. Now you try.`,
      `Both sides equal ${knownVal}; the missing part is ${answer}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the known side, ${knownText}: it equals ${knownVal}.`,
            "Level means both sides are equal.",
            `So the missing side must also equal ${knownVal}.`,
            `That makes the missing part ${answer}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/** A true/false equation: both pans are loaded, and the child says whether the seesaw stays level. */
function balanceJudge(activity: BalanceActivity): Record<HintStep, ResolvedHint> {
  const l = exprValue(activity.left);
  const r = exprValue(activity.right);
  const lText = exprLabel(activity.left);
  const rText = exprLabel(activity.right);
  const verdict = l === r ? "true" : "false";
  const because = l === r ? "They are the same, so the seesaw stays level." : "They are not the same, so the seesaw tips.";
  return {
    nudge: rung("nudge", "Look at both sides. Do they weigh the same?", "Do both sides weigh the same?"),
    strategy: rung(
      "strategy",
      "Work out each side on its own. The same amount means the seesaw stays level, and the sentence is true.",
      "Work out each side. Same amount = level = true.",
    ),
    narrowed: rung(
      "narrowed",
      `Count the left side, ${exprWords(activity.left)}. Then count the right side, ${exprWords(activity.right)}. Are they the same?`,
      `Left: ${lText}. Right: ${rText}. The same amount?`,
    ),
    worked: rung(
      "worked",
      `Watch: ${exprWords(activity.left)} is ${l}, and ${exprWords(activity.right)} is ${r}. ${because} It is ${verdict}. Now you try.`,
      `${lText} is ${l}; ${rText} is ${r}. It is ${verdict}. Now you try!`,
      {
        workedExample: {
          steps: [`Left side: ${lText} is ${l}.`, `Right side: ${rText} is ${r}.`, because, `So it is ${verdict}.`, "Now you try."],
        },
      },
    ),
  };
}
