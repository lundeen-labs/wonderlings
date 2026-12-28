/**
 * The words of the Jungle's two newer areas, in each guide's own voice (`story/lands.ts`):
 *
 *   Zen the Sloth (Hammock Hollow)  "Mmm, slowly."  soft, slow, patient    number bonds with coconuts
 *   Sage the Jaguar (Jaguar Rocks)  "Mrrr."         calm, sure, watchful   quick looks at groups
 *
 * Hammock Hollow's board is a number bond: Zen's hammock is the whole, two leaf nests hanging from it
 * on vines are the parts. Jaguar Rocks shows things openly in groups (spots on a rock die, paw prints,
 * fireflies in a ten-frame, fingers, berries on two leaves); nothing is flashed or hidden, and the child
 * taps the stone number card. The praise names what the child did (the parts, the groups), never who
 * they are.
 *
 * Pure functions of the activity, like `story.ts`, which calls them.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Guide } from "../story/types";
import type { Story } from "./story";

type Bond = Extract<Activity, { type: "number_bond" }>;
type Look = Extract<Activity, { type: "quick_look" }>;

function coconuts(n: number): string {
  return `${n} ${n === 1 ? "coconut" : "coconuts"}`;
}

/** What a quick look's things are, by arrangement, drawn in Sage's jungle. */
const LOOK_THINGS: Record<Look["arrangement"], { ask: string; icon: string }> = {
  dice: { ask: "How many spots are on my rock?", icon: "🎲" },
  scatter: { ask: "How many paw prints do you see?", icon: "🐾" },
  ten_frame: { ask: "How many fireflies are in the frame?", icon: "✨" },
  fingers: { ask: "How many fingers are up?", icon: "🖐️" },
  domino: { ask: "How many berries are on the two leaves?", icon: "🫐" },
};

function bondStory(activity: Bond, guide: Guide): Story {
  const { whole, missing } = activity;
  const [known, other] = activity.parts;
  const say = guide.sound;
  const pieces = { icon: "🥥", prop: "coconut", pieces: "coconuts" } as const;
  if (activity.skills.includes("fluency.within_5")) {
    return { ask: `${say} ${known} and ${other}. How many in all? Fill my hammock.`, ...pieces };
  }
  if (activity.skills.includes("operations.story_problems_10")) {
    // The two story shapes are told apart by the item id the generator gives them ("shares" or "brings").
    if (activity.id.includes(":shares:")) {
      return { ask: `${say} I had ${coconuts(whole)}. I shared some with Rhythm. Now I have ${known}. How many did I share? Fill the empty nest.`, ...pieces };
    }
    return { ask: `${say} I had ${coconuts(known)}. Beaker brought me some more. Now I have ${whole}. How many did Beaker bring? Fill the empty nest.`, ...pieces };
  }
  if (activity.skills.includes("operations.number_bonds_10")) {
    return { ask: `${say} ${coconuts(whole)} in all, in two nests. ${known} ${known === 1 ? "is" : "are"} in this nest. How many go in the other nest?`, ...pieces };
  }
  if (missing === "whole") {
    return { ask: `${say} ${coconuts(known)} in this nest, ${other} in that nest. They all drop into my hammock. How many in all?`, ...pieces };
  }
  return { ask: `${say} I had ${coconuts(whole)} in my hammock. ${known} rolled out into a nest. How many stayed? Fill the empty nest.`, ...pieces };
}

function lookStory(activity: Look, guide: Guide, level: CpaLevel): Story {
  if (level === "abstract") {
    return { ask: `${guide.sound} One quick look! How many in all? Tap the number.`, icon: "👀", prop: "stone", pieces: "number cards" };
  }
  const things = LOOK_THINGS[activity.arrangement];
  return { ask: `${guide.sound} One quick look! ${things.ask} Tap the number.`, icon: things.icon, prop: "stone", pieces: "number cards" };
}

/**
 * The ask of a Hammock Hollow or Jaguar Rocks item, in its guide's voice. Input: the activity, its
 * place's guide and the CPA level on screen. Returns undefined for any other activity (story.ts goes on).
 */
export function jungleAreaStory(activity: Activity, guide: Guide, level: CpaLevel): Story | undefined {
  if (activity.type === "number_bond") return bondStory(activity, guide);
  if (activity.type === "quick_look") return lookStory(activity, guide, level);
  if (activity.type === "fact_recall" && activity.place === "hammock_hollow") {
    const [a, op, b] = activity.fact;
    return { ask: `${guide.sound} Slowly, one at a time. What is ${a} ${op === "+" ? "plus" : "minus"} ${b}?`, icon: "🥥", prop: "coconut", pieces: "numbers" };
  }
  return undefined;
}

/** Process praise for a number bond: it names the two parts and the whole the child put together. */
export function bondPraise(activity: Bond, lead: string): string {
  const [known, other] = activity.parts;
  return activity.missing === "whole"
    ? `${lead}${known} and ${other} make ${activity.whole}!`
    : `${lead}${known} and ${other} make ${activity.whole}. You found the missing part!`;
}

/** Process praise for a quick look: it names the groups the child saw. */
export function lookPraise(activity: Look, lead: string): string {
  return activity.groups.length > 1
    ? `${lead}You saw ${activity.groups.join(" and ")}. That makes ${activity.count}!`
    : `${lead}You saw ${activity.count} at one look!`;
}
