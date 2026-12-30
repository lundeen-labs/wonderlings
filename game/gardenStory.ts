/**
 * Coral Garden's copy, in Clementine the Clownfish's voice ("Bloop!", bubbly, bright, fast): the ask
 * for a story problem (`bar_model`) and for three schools to add (`add_three`), and the process
 * praise that names what the child did. Pure functions of the activity, like `story.ts`.
 *
 * Tiers: concrete and pictorial both tell the fish story and name the coral rooms;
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
  if (a.place === "pine_hollow") {
    const open = "Chirp!";
    if (a.action === "join") {
      if (a.unknown === "result") return `${open} ${p} pinecones sit on my log. ${q} more roll over. How many pinecones in all?`;
      if (a.unknown === "change") return `${open} ${p} pinecones sit on my log. Some more arrive to make ${w}. How many joined?`;
      return `${open} Some pinecones were on my log. ${q} more joined to make ${w}. How many at first?`;
    }
    if (a.unknown === "result") return `${open} ${w} pinecones sit on my log. ${q} roll away. How many stay?`;
    if (a.unknown === "change") return `${open} ${w} pinecones sit on my log. Some roll away and ${p} stay. How many left?`;
    return `${open} Some pinecones were on my log. ${q} rolled away and ${p} stayed. How many at first?`;
  }
  if (a.place === "termite_towers") {
    const open = "Sniff-sniff!";
    if (a.action === "join") {
      if (a.unknown === "result") return `${open} ${p} acacia pods sit on the mound. ${q} more join them. How many pods in all?`;
      if (a.unknown === "change") return `${open} ${p} acacia pods sit on the mound. More arrive to make ${w}. How many joined?`;
      return `${open} Some acacia pods were on the mound. ${q} more joined to make ${w}. How many at first?`;
    }
    if (a.unknown === "result") return `${open} ${w} acacia pods sit on the mound. ${q} are moved. How many stay?`;
    if (a.unknown === "change") return `${open} ${w} acacia pods sit on the mound. Some leave and ${p} stay. How many left?`;
    return `${open} Some acacia pods were on the mound. ${q} left and ${p} stayed. How many at first?`;
  }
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

function addThreeAsk(a: AddThree): string {
  const [x, y, z] = a.addends;
  if (a.place === "balloon_port") {
    return `Hmmmmm! Three balloon baskets hold ${x}, ${y} and ${z} sky lanterns. Put them in the sky frames. How many lanterns in all?`;
  }
  return `Bloop! Three schools came to play: ${x}, ${y} and ${z} fish. Swim them into my coral ten-frames. How many fish in all?`;
}

/**
 * The ask of a Coral Garden / Pine Hollow / Termite Towers / Balloon Port item below abstract.
 */
export function gardenStory(activity: Activity, level: CpaLevel = "concrete"): Story | undefined {
  if (level === "abstract") return undefined;
  if (activity.type === "bar_model") {
    if (activity.place === "pine_hollow") return { ask: barAsk(activity), icon: "🌲", prop: "pinecone", pieces: "pinecones" };
    if (activity.place === "termite_towers") return { ask: barAsk(activity), icon: "🌱", prop: "pod", pieces: "acacia pods" };
    return { ask: barAsk(activity), icon: "🐠", prop: "clownfish", pieces: "fish" };
  }
  if (activity.type === "add_three") {
    if (activity.place === "balloon_port") return { ask: addThreeAsk(activity), icon: "🎈", prop: "lantern", pieces: "sky lanterns" };
    return { ask: addThreeAsk(activity), icon: "🐠", prop: "tang", pieces: "fish" };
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
  if (activity.action === "leave" && activity.unknown === "result") {
    const noun = activity.place === "pine_hollow" ? "pinecones" : activity.place === "termite_towers" ? "pods" : "fish";
    return `${lead}${w} take away ${q} is ${p}. ${p} ${noun} stay!`;
  }
  const known = activity.parts[slot === 0 ? 1 : 0];
  return `${lead}${known} and ${barKey(activity)} make ${w}. You found the missing part!`;
}
