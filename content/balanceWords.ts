/**
 * Words for Seesaw River's puzzles and Banana Grove's one more / one less, used by `game/story.ts`:
 * the seesaw's ask (true or false, stones already on the pan, or an empty pan) and the praise that
 * names the work the child did. Pure functions of the activity.
 */

import type { CpaLevel } from "../core/types";
import { type BalanceActivity, balanceKey, exprValue, givenOnPan, isJudgeItem, shownSide } from "./balance";

/** The ask of a balance item: the log seesaw (concrete) or the drawing (pictorial). */
export function balanceAsk(activity: BalanceActivity, level: Exclude<CpaLevel, "abstract">): string {
  if (level === "pictorial") {
    return givenOnPan(activity) > 0 ? "Make both sides even! Add dots beside the ones already there." : "Make both sides even! Put dots on the empty side.";
  }
  if (isJudgeItem(activity)) return "A puzzle for us! I'm holding the seesaw still. Is it true? Will it stay level, or tip?";
  return givenOnPan(activity) > 0
    ? "A puzzle for us! Add stones beside the ones already there until the seesaw is level."
    : "A puzzle for us! Put stones on the empty side until the seesaw is level.";
}

/** The work a balance item asked for, named: the box and the stones beside it, or the two sides compared. */
export function balanceWork(activity: BalanceActivity): string {
  if (isJudgeItem(activity)) {
    const l = exprValue(activity.left);
    const r = exprValue(activity.right);
    return `You checked both sides: ${l} and ${r} ${l === r ? "are the same, so it is true" : "are not the same, so it is false"}!`;
  }
  const shown = exprValue(activity[shownSide(activity)]);
  const given = givenOnPan(activity);
  if (given > 0) return `${given} and ${balanceKey(activity)} make ${shown}, just like the other side. The seesaw is level!`;
  return `Both sides are ${shown}. The seesaw is level!`;
}

/** The marker's ask for one more or one less on the drawn number line. */
export function oneMoreLessAsk(start: number, target: number): string {
  return `Start at ${start}. Move the marker to one ${target > start ? "more" : "less"}!`;
}

/** One more or one less, said the counting way: "One more than 6 is 7!" */
export function oneMoreLessWords(start: number, target: number): string {
  return `One ${target > start ? "more" : "less"} than ${start} is ${target}!`;
}
