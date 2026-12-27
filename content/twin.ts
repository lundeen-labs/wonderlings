/**
 * The near twin of a question (step 3, design section 3.5): a different, similar question the animal works step
 * by step after a second miss, before the child goes back to their own. Same kind of board, same skills, the
 * nearest question on the skill's ladder (authored order, easiest first) that is a different problem: never one
 * worked in the same words (4+3 and 3+4, a chain and a grid of 6), and one asking for another number whenever
 * there is one, so the twin never shows the child's own answer. An endless item gets a fresh one from its own
 * slot. Its worked steps are right steps only: no wrong example is shown.
 */

import { bondAnswer, factAnswer, missingPart } from "../core/answerKey";
import type { Activity } from "../core/types";
import { isEndlessId, parseEndlessId } from "../mastery/ladder";
import { buildEndless, slotForItem } from "./endless";
import { hintsFor } from "./hintLibrary";
import { CONTENT } from "./index";

/** Fields that only label an item; two items that differ in nothing else are the same problem. */
const LABELS = new Set(["id", "promptAudio", "cpa", "misconceptionTags", "place"]);

/** The problem an item poses, without its labels, as text. */
function problemOf(item: Activity): string {
  return JSON.stringify(Object.entries(item).filter(([k]) => !LABELS.has(k)));
}

const sameSkills = (a: Activity, b: Activity) => a.skills.length === b.skills.length && a.skills.every((s, i) => b.skills[i] === s);

/** The worked rung's words: two items worked the same way are the same problem in different clothes (4+3 and 3+4, a chain and a grid of 6). */
const workedLine = (item: Activity): string => {
  const w = hintsFor(item).worked;
  return `${w.speech}|${w.workedExample?.steps.join("|") ?? ""}`;
};

/** The number a counting or facts board asks for, when it asks for one: a twin with the same number would show the child's answer. */
function numberAsked(item: Activity): number | null {
  if (item.type === "fact_recall") return factAnswer(item);
  if (item.type === "make_ten") return missingPart(item);
  if (item.type === "ten_frame_build") return item.target;
  if (item.type === "number_bond") return bondAnswer(item);
  return null;
}

/**
 * A different, similar question to `item`, or null when there is none (the hint then works the item itself, as
 * before). Inputs: the item, the pool to look in (the served content by default) and a random source for endless
 * items.
 */
export function nearTwin(item: Activity, pool: readonly Activity[] = CONTENT, rand: () => number = Math.random): Activity | null {
  const differs = differentFrom(item);
  const ladder = pool.filter((c) => c.type === item.type && sameSkills(c, item));
  const at = ladder.findIndex((c) => c.id === item.id);
  const others = ladder
    .map((c, i) => ({ c, d: at < 0 ? i : Math.abs(i - at) }))
    .filter(({ c }) => differs(c) !== "same")
    .sort((a, b) => a.d - b.d);
  const best = others.find(({ c }) => differs(c) === "different") ?? others[0]; // another answer first, the same number only when nothing else
  if (best) return best.c;
  const slot = isEndlessId(item.id) ? slotForItem(item) : undefined;
  const parsed = parseEndlessId(item.id);
  if (!slot || !parsed) return null;
  const twin = buildEndless(slot, parsed.tier, rand, new Set([parsed.signature.split("@")[0]]));
  return differs(twin) !== "same" ? twin : null;
}

/**
 * How a candidate compares with `item`: "same" (the item itself, the same problem, or the same worked steps),
 * "same number" (a different problem asking for the same number) or "different".
 */
function differentFrom(item: Activity): (c: Activity) => "same" | "same number" | "different" {
  const problem = problemOf(item);
  const worked = workedLine(item);
  const asked = numberAsked(item);
  return (c) => {
    if (c.id === item.id || problemOf(c) === problem || workedLine(c) === worked) return "same";
    return asked !== null && numberAsked(c) === asked ? "same number" : "different";
  };
}
