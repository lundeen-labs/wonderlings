/**
 * Coral Garden's copy, in Clementine the Clownfish's voice ("Bloop!", bubbly, bright, fast): the ask
 * for a story problem (`bar_model`) and for three schools to add (`add_three`), and the process
 * praise that names what the child did. Pure functions of the activity, like `story.ts`.
 *
 * Tiers: the concrete ask tells the fish story; the pictorial ask names the bar drawing and its dots;
 * the abstract ask is the shared "What number goes in the box?" (`story.ts` handles it).
 */

import type { Activity, CpaLevel } from "../core/types";
import { addThreeTotal, barKey, barUnknownSlot, barWhole, tenPair, type AddThree, type BarModel } from "../core/garden";
import type { Entity } from "../interaction/scene";
import type { SceneTier } from "../scenes/tier";
import type { PieceSkin, Story } from "./story";

/** The fish a garden piece is drawn as: three shapes, so the schools differ by outline, not colour. */
const FISH_SKINS = ["clownfish", "tang", "puffer"] as const satisfies readonly PieceSkin[];

/**
 * Each garden fish wears its school's shape (`data.fish`: 0 clownfish, 1 blue tang, 2 puffer), so
 * the schools stay told apart at every non-abstract tier.
 */
export function gardenFishSkin(entity: Entity, _tier: SceneTier): PieceSkin | undefined {
  const school = entity.data?.fish;
  return typeof school === "number" ? FISH_SKINS[school % FISH_SKINS.length] : undefined;
}

function barAsk(a: BarModel): string {
  const [p, q] = a.parts;
  const w = barWhole(a);
  const open = "Bloop!";
  if (a.action === "join") {
    if (a.unknown === "result") return `${open} ${p} fish swim in my garden. ${q} more swim in to join them. How many fish are there now? Swim them all into the big room!`;
    if (a.unknown === "change") return `${open} ${p} fish swim in my garden. Some more swim in. Now there are ${w}. How many joined? Swim them into the empty room!`;
    return `${open} Some fish swam in my garden. Then ${q} more joined. Now there are ${w}. How many were there at first? Swim them into the empty room!`;
  }
  if (a.unknown === "result") return `${open} ${w} fish swim in my garden. ${q} swim home. How many stay? Swim them into the empty room!`;
  if (a.unknown === "change") return `${open} ${w} fish swim in my garden. Some swim home, and ${p} stay. How many swam home? Swim them into the empty room!`;
  return `${open} Some fish swam in my garden. ${q} swam home and ${p} stayed. How many were there at first? Swim them all into the big room!`;
}

function barPictorialAsk(a: BarModel): string {
  const slot = barUnknownSlot(a);
  if (slot === "whole") return `Let's draw it! The parts are ${a.parts[0]} and ${a.parts[1]}. Put dots in the whole bar.`;
  return `Let's draw it! The whole is ${barWhole(a)}. One part is ${a.parts[slot === 0 ? 1 : 0]}. Put dots in the empty part.`;
}

function addThreeAsk(a: AddThree, level: CpaLevel): string {
  const [x, y, z] = a.addends;
  if (level === "pictorial") return `Let's draw it! Put the dots for ${x}, ${y} and ${z} in the ten-frames. How many in all?`;
  return `Bloop! Three schools came to play: ${x}, ${y} and ${z} fish. Swim them into my coral ten-frames. How many fish in all?`;
}

/**
 * The ask of a Coral Garden item at a CPA level below abstract. Returns undefined for any other
 * activity (and for the abstract tier, which the shared sentence ask covers).
 */
export function gardenStory(activity: Activity, level: CpaLevel = "concrete"): Story | undefined {
  if (level === "abstract") return undefined;
  const dots = level === "pictorial";
  if (activity.type === "bar_model") {
    return { ask: dots ? barPictorialAsk(activity) : barAsk(activity), icon: dots ? "✏️" : "🐠", prop: dots ? "dot" : "clownfish", pieces: dots ? "dots" : "fish" };
  }
  if (activity.type === "add_three") {
    return { ask: addThreeAsk(activity, level), icon: dots ? "✏️" : "🐠", prop: dots ? "dot" : "tang", pieces: dots ? "dots" : "fish" };
  }
  return undefined;
}

/** Process praise for a Coral Garden item, after the guide's lead ("Bloop! " or "You kept trying! "). */
export function gardenPraise(activity: BarModel | AddThree, lead: string): string {
  if (activity.type === "add_three") {
    const total = addThreeTotal(activity);
    const pair = tenPair(activity.addends);
    if (pair) {
      const rest = activity.addends[3 - pair[0] - pair[1]];
      return `${lead}${activity.addends[pair[0]]} and ${activity.addends[pair[1]]} made a ten, and ten and ${rest} is ${total}!`;
    }
    const [x, y, z] = activity.addends;
    return `${lead}${x}, ${y} and ${z} make ${total} in all!`;
  }
  const [p, q] = activity.parts;
  const w = barWhole(activity);
  const slot = barUnknownSlot(activity);
  if (slot === "whole") return `${lead}${p} and ${q} make ${w}. You put both parts together!`;
  if (activity.action === "leave" && activity.unknown === "result") return `${lead}${w} take away ${q} is ${p}. ${p} fish stay!`;
  const known = activity.parts[slot === 0 ? 1 : 0];
  return `${lead}${known} and ${barKey(activity)} make ${w}. You found the missing part!`;
}
