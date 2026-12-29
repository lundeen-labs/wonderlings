/**
 * The hint ladders of Coral Garden's two kinds (`bar_model`, `add_three`), on the same contract as
 * `hintLibrary.ts`: nudge re-says the goal, strategy names the strategy, narrowed scaffolds and
 * rings the part of the board to look at, and only `worked` says the answer.
 *
 * The words are true of both boards the child can see: the concrete garden (fish swimming into the
 * anemone rooms) and the pictorial bar drawing (dots in a long bar split in two parts), so they say
 * "the whole", "the parts" and "fish" is never assumed: the concrete and pictorial pieces are both
 * counted things.
 */

import type { HintHighlight, HintStep } from "../core/types";
import { addThreeTotal, barKey, barSnapId, barUnknownSlot, barWhole, tenPair, type AddThree, type BarModel } from "../core/garden";
import type { ResolvedHint } from "./hintLibrary";

const ICON: Record<HintStep, string> = { nudge: "👀", strategy: "💡", narrowed: "🎯", worked: "📝" };

function rung(step: HintStep, speech: string, caption: string, extra: Partial<ResolvedHint> = {}): ResolvedHint {
  return { step, speech, caption, icon: ICON[step], ...extra };
}

export function barModelHints(a: BarModel): Record<HintStep, ResolvedHint> {
  const slot = barUnknownSlot(a);
  const whole = barWhole(a);
  const key = barKey(a);
  const highlight: HintHighlight = { kind: "pulse-snap", snapId: barSnapId(slot) };
  if (a.unknown === "difference" || a.unknown === "larger" || a.unknown === "smaller") {
    const [p, q] = a.parts;
    const big = Math.max(p, q);
    const small = Math.min(p, q);
    const diff = big - small;
    if (a.unknown === "difference") {
      return {
        nudge: rung("nudge", "Compare the two groups. How many more are in the bigger group?", "Compare both parts. Find the difference."),
        strategy: rung("strategy", "Start at the smaller group and count up to the bigger group.", "Count up from the smaller to the bigger."),
        narrowed: rung("narrowed", `Line up ${small} with ${big}. Count the extra ones left over.`, `Count up from ${small} to ${big}.`, { highlight }),
        worked: rung("worked", `Watch: ${big} take away ${small} is ${diff}. The difference is ${diff}. Now you try.`, `${big} − ${small} = ${diff}. Now you try!`, {
          workedExample: { steps: [`Bigger group: ${big}.`, `Smaller group: ${small}.`, `${big} − ${small} = ${diff}.`, "Now you try."] },
        }),
      };
    }
    if (a.unknown === "larger") {
      return {
        nudge: rung("nudge", `We have ${small} and a difference of ${diff}. What is the bigger group?`, "Find the bigger group from the two parts."),
        strategy: rung("strategy", "Put the smaller group and the extra amount together.", "Add the smaller group and the difference."),
        narrowed: rung("narrowed", `Start at ${small} and count on ${diff} more.`, `Start at ${small}, count on ${diff}.`, { highlight }),
        worked: rung("worked", `Watch: ${small} plus ${diff} equals ${key}. Now you try.`, `${small} + ${diff} = ${key}. Now you try!`, {
          workedExample: { steps: [`Smaller group: ${small}.`, `Difference: ${diff}.`, `${small} + ${diff} = ${key}.`, "Now you try."] },
        }),
      };
    }
    return {
      nudge: rung("nudge", `The bigger group is ${big} with a difference of ${diff}. What is the smaller group?`, "Find the smaller group."),
      strategy: rung("strategy", "Take the difference away from the bigger group.", "Subtract the difference from the bigger group."),
      narrowed: rung("narrowed", `Start at ${big} and count back ${diff}.`, `Start at ${big}, count back ${diff}.`, { highlight }),
      worked: rung("worked", `Watch: ${big} take away ${diff} is ${key}. Now you try.`, `${big} − ${diff} = ${key}. Now you try!`, {
        workedExample: { steps: [`Bigger group: ${big}.`, `Difference: ${diff}.`, `${big} − ${diff} = ${key}.`, "Now you try."] },
      }),
    };
  }
  if (slot === "whole") {
    const [p, q] = a.parts;
    return {
      nudge: rung("nudge", "Both parts go together to make the whole. How many is that?", "Both parts make the whole. How many?"),
      strategy: rung("strategy", "Start with the bigger part and count on the smaller part.", "Start with the bigger part, count on the other."),
      narrowed: rung("narrowed", `One part has ${p}, the other has ${q}. Fill the glowing whole with both.`, `Parts: ${p} and ${q}. Fill the glowing whole.`, { highlight }),
      worked: rung("worked", `Watch: ${Math.max(p, q)}, then count on ${Math.min(p, q)} more. ${p} and ${q} make ${whole}. Now you try.`, `${p} + ${q} = ${whole}. Now you try!`, {
        workedExample: { steps: [`One part is ${p}.`, `The other part is ${q}.`, `Start at ${Math.max(p, q)} and count on ${Math.min(p, q)}.`, `The whole is ${whole}.`, "Now you try."] },
      }),
    };
  }
  const known = a.parts[slot === 0 ? 1 : 0];
  return {
    nudge: rung("nudge", `The whole is ${whole}. One part is missing. How many go in it?`, `The whole is ${whole}. Find the missing part.`),
    strategy: rung("strategy", "Start at the part you know and count on until you reach the whole.", "Count on from the part you know up to the whole."),
    narrowed: rung("narrowed", `Start at ${known} and count on to ${whole}. Put one in the glowing part for each number you say.`, `Count on from ${known} to ${whole} into the glowing part.`, { highlight }),
    worked: rung("worked", `Watch: ${known}, then ${Array.from({ length: key }, (_, i) => known + i + 1).join(", ")}. That is ${key} more, so the missing part is ${key}. Now you try.`, `${known} + ${key} = ${whole}. Now you try!`, {
      workedExample: { steps: [`The whole is ${whole}.`, `One part is ${known}.`, `Count on from ${known} to ${whole}: that is ${key}.`, `The missing part is ${key}.`, "Now you try."] },
    }),
  };
}

export function addThreeHints(a: AddThree): Record<HintStep, ResolvedHint> {
  const [x, y, z] = a.addends;
  const total = addThreeTotal(a);
  const pair = tenPair(a.addends);
  const firstTen: HintHighlight = { kind: "pulse-cells", cells: Array.from({ length: 10 }, (_, i) => i) };
  const strategy = pair
    ? rung("strategy", "Look for two schools that make ten. Put them together first.", "Find two that make ten, add them first.")
    : rung("strategy", "Start with the biggest school, then add the others one at a time.", "Start with the biggest, then add the others.");
  const narrowed = pair
    ? rung("narrowed", `${a.addends[pair[0]]} and ${a.addends[pair[1]]} make ten. Fill the glowing ten first, then add the rest.`, `${a.addends[pair[0]]} + ${a.addends[pair[1]]} = 10. Fill the glowing ten first.`, { highlight: firstTen })
    : rung("narrowed", `Fill the glowing ten first, then count on the rest.`, "Fill the glowing ten first, then count on.", { highlight: firstTen });
  const rest = pair ? a.addends[3 - pair[0] - pair[1]] : 0;
  return {
    nudge: rung("nudge", "Three schools of fish! How many are there in all?", "Three schools. How many in all?"),
    strategy,
    narrowed,
    worked: pair
      ? rung("worked", `Watch: ${a.addends[pair[0]]} and ${a.addends[pair[1]]} make ten. Ten and ${rest} more is ${total}. Now you try.`, `10 + ${rest} = ${total}. Now you try!`, {
          workedExample: { steps: [`${a.addends[pair[0]]} + ${a.addends[pair[1]]} = 10.`, `Then 10 + ${rest} = ${total}.`, `So ${x} + ${y} + ${z} = ${total}.`, "Now you try."] },
        })
      : rung("worked", `Watch: ${x} and ${y} make ${x + y}, and ${z} more is ${total}. Now you try.`, `${x} + ${y} + ${z} = ${total}. Now you try!`, {
          workedExample: { steps: [`${x} + ${y} = ${x + y}.`, `Then ${x + y} + ${z} = ${total}.`, `So ${x} + ${y} + ${z} = ${total}.`, "Now you try."] },
        }),
  };
}
