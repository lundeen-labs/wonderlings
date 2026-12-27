/**
 * The near twin of a question (step 3, design section 3.5): a different, similar question the animal works step
 * by step after a second miss, before the child goes back to their own. Same kind of board, same skills, the
 * nearest question on the skill's ladder (authored order, easiest first) that is a different problem; an endless
 * item gets a fresh one from its own slot. Its worked steps are right steps only: no wrong example is shown.
 */

import type { Activity } from "../core/types";
import { isEndlessId, parseEndlessId } from "../mastery/ladder";
import { buildEndless, slotForItem } from "./endless";
import { CONTENT } from "./index";

/** Fields that only label an item; two items that differ in nothing else are the same problem. */
const LABELS = new Set(["id", "promptAudio", "cpa", "misconceptionTags", "place"]);

/** The problem an item poses, without its labels, as text. */
function problemOf(item: Activity): string {
  return JSON.stringify(Object.entries(item).filter(([k]) => !LABELS.has(k)));
}

const sameSkills = (a: Activity, b: Activity) => a.skills.length === b.skills.length && a.skills.every((s, i) => b.skills[i] === s);

/**
 * A different, similar question to `item`, or null when there is none (the hint then works the item itself, as
 * before). Inputs: the item, the pool to look in (the served content by default) and a random source for endless
 * items.
 */
export function nearTwin(item: Activity, pool: readonly Activity[] = CONTENT, rand: () => number = Math.random): Activity | null {
  const problem = problemOf(item);
  const ladder = pool.filter((c) => c.type === item.type && sameSkills(c, item));
  const at = ladder.findIndex((c) => c.id === item.id);
  const others = ladder
    .map((c, i) => ({ c, d: at < 0 ? i : Math.abs(i - at) }))
    .filter(({ c }) => c.id !== item.id && problemOf(c) !== problem)
    .sort((a, b) => a.d - b.d);
  if (others.length > 0) return others[0].c;
  const slot = isEndlessId(item.id) ? slotForItem(item) : undefined;
  const parsed = parseEndlessId(item.id);
  if (!slot || !parsed) return null;
  const twin = buildEndless(slot, parsed.tier, rand, new Set([parsed.signature.split("@")[0]]));
  return twin.id !== item.id && problemOf(twin) !== problem ? twin : null;
}
