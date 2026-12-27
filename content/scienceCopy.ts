/**
 * What the science guides say for each Wave C item: the ask, the process praise and the four-rung hint ladder.
 * Pure functions of the item, built from the same tables the grader reads (`content/scienceTables.ts`,
 * `scenes/sim/physics.ts`), so the words always match the board. Writing rules (story bible): short sentences,
 * present tense, "you" and "we", warmer and cooler only (never degrees), praise for the work, never the child.
 * The ladder keeps the math kinds' contract: nudge, strategy and narrowed never give the answer; only the
 * worked rung does, and it ends with "Now you try."
 */

import type { HintStep } from "../core/types"; // the type of one hint rung's step names (nudge, strategy, narrowed, worked)
import { HOME_OF, MATERIALS, NEEDS, PROPERTY_VALUES } from "./scienceTables"; // the lookup tables the grader also reads: animal homes, materials, needs, property word pairs
import { ROLL_STONES } from "../scenes/sim/physics"; // how many stones the cart rolls for each push strength
import type { ScienceItem } from "./scienceKinds"; // the shape of one science item

/** One hint rung: what is said, and what is shown. */
export interface ScienceHint {
  speech: string; // what the guide says aloud for this rung
  caption: string; // the short on-screen caption for this rung
}

/** Plain words for the things a child can give, as the guide says them. */
const SAY: Readonly<Record<string, string>> = { water: "water", sunlight: "sunlight", food: "food", shelter: "a safe home", toy: "a toy", hat: "a hat", music: "music" }; // child words
/** Plain names of the living things. */
const NAME: Readonly<Record<string, string>> = { sunflower: "the sunflower", bean_plant: "the bean plant", rabbit: "the rabbit", robin: "the robin", ladybug: "the ladybug" }; // child names

/** "a and b", "a, b and c": a list said aloud. */
function listed(words: readonly string[]): string {
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`; // English list
}

/** The guide's ask for a science item. */
export function scienceAsk(item: ScienceItem): string {
  switch (item.type) { // pick the ask by item kind
    // say the organism's name with a capital letter, then ask the child to give it what it needs
    case "needs_provider":
      return `${NAME[item.organism][0].toUpperCase()}${NAME[item.organism].slice(1)} needs help to grow strong. Give it just what it needs!`; // what the child does
    case "habitat_sort": // habitat sort: ask the child to match each animal to its home
      return "Everyone needs a home! Help each animal find where it lives."; // return the habitat ask
    case "push_pull": // push and pull: ask depends on the goal
      // farther goal asks for a longer roll, otherwise ask for the opposite direction; both say change one thing
      return item.goal === "farther" ? "Make the cart roll farther! Change just one thing." : "Make the cart roll the other way! Change just one thing.";
    case "sun_shade": // sun and shade: ask for shade
      return "The sun makes the picnic warm. Put up the shade so the picnic stays cooler!"; // return the shade ask
    case "material_sort": // material sort: ask for the property pair
      // name the two words of the property (for example soft or hard) the child sorts by
      return `Let's sort! Is each one ${PROPERTY_VALUES[item.property][0]} or ${PROPERTY_VALUES[item.property][1]}?`;
    case "light_dark_see": // light and dark: ask to find a hidden thing with the torch
      // name the thing to find in the ask
      return `It's dark in the cave! Point the torch to find the ${item.find}.`;
  }
}

/** Process praise after a correct setup: it names what the child did. */
export function sciencePraise(item: ScienceItem, firstTry: boolean): string {
  const lead = firstTry ? "Great looking! " : "You kept trying! "; // the work, or the persistence
  switch (item.type) { // pick the praise by item kind
    case "needs_provider": // needs provider: praise names what was given
      // say which organism got which needs, joined as a spoken list
      return `${lead}You gave ${NAME[item.organism]} ${listed(NEEDS[item.organism].map((p) => SAY[p]))}.`;
    case "habitat_sort": // habitat sort praise
      return `${lead}You found a home for every animal.`; // praise that every animal has a home
    case "push_pull": // push and pull praise
      // praise the bigger push for the farther goal, else the reversed push
      return item.goal === "farther" ? `${lead}A bigger push made it roll farther.` : `${lead}Pushing the other way sent it back.`;
    case "sun_shade": // sun and shade praise
      return `${lead}The shade keeps the picnic cooler.`; // praise that the shade cools the picnic
    case "material_sort": // material sort praise
      return `${lead}You felt and sorted every one.`; // praise that every object was felt and sorted
    case "light_dark_see": // light and dark praise
      // praise the torch light for showing the found thing
      return `${lead}The light showed you the ${item.find}.`;
  }
}

/** The four-rung hint ladder for a science item. */
export function scienceHints(item: ScienceItem): Record<HintStep, ScienceHint> {
  /**
   * Builds one hint rung from its spoken line and its caption.
   * Inputs: speech and caption strings. Returns: a ScienceHint. Changes nothing.
   */
  const r = (speech: string, caption: string): ScienceHint => ({ speech, caption }); // one rung
  switch (item.type) { // pick the ladder by item kind
    case "needs_provider": {
      const needs = NEEDS[item.organism]; // what it needs
      const plant = !needs.includes("food"); // plants make their own food
      return { // return the four rungs
        nudge: r("Look at what it needs to grow strong.", "What does it need?"), // nudge: point the child at what the organism needs
        // strategy: plants need water and light and make their own food; animals need food, water and a home
        strategy: r(plant ? "Plants need water and light. They make their own food." : "Animals need food, water and a safe home.", plant ? "Plants: water and light." : "Animals: food, water, a home."),
        narrowed: r(`Start with ${SAY[needs[0]]}. What else does it need?`, `Start with ${SAY[needs[0]]}.`), // narrowed: start with its first need
        // worked: say every need aloud as a spoken list, then hand back to the child
        worked: r(`Watch: ${NAME[item.organism]} needs ${listed(needs.map((p) => SAY[p]))}. Now you try.`, `It needs ${listed(needs.map((p) => SAY[p]))}. Now you try!`),
      };
    }
    case "habitat_sort": // habitat sort ladder
      return { // return the four rungs
        nudge: r("Look at each animal. Where can it find food and water?", "Where can it eat and drink?"), // nudge: look at where each animal eats and drinks
        strategy: r("Animals that swim live in the pond. Animals that dig live in a burrow.", "Swimmers: pond. Diggers: burrow."), // strategy: swimmers live in the pond, diggers in a burrow
        narrowed: r(`Start with the ${item.creatures[1]}. It lives where there is water.`, `The ${item.creatures[1]} needs water.`), // narrowed: start with the second creature, which needs water
        // worked: say each creature with its home from the table, then hand back to the child
        worked: r(`Watch: ${item.creatures.map((c) => `the ${c} goes in the ${HOME_OF[c]}`).join(", ")}. Now you try.`, `${item.creatures.map((c) => `${c}: ${HOME_OF[c]}`).join(", ")}. Now you try!`),
      }; // push and pull ladder
    case "push_pull": {
      const farther = item.goal === "farther"; // which goal
      return { // return the four rungs
        // nudge: ask how the cart can go farther or go the other way, depending on the goal
        nudge: r(farther ? "How can the cart go farther?" : "How can the cart go the other way?", farther ? "Go farther." : "Go the other way."),
        strategy: r("Change just one thing: how hard you push, or which way.", "Change one thing only."), // strategy: change strength or direction, not both
        // narrowed: for farther keep the direction and push harder; otherwise keep the push and reverse
        narrowed: r(farther ? "Keep the same way. Try a bigger push." : "Keep the same push. Try the other way.", farther ? "Same way, bigger push." : "Same push, other way."),
        // worked: for farther name the stones the first push rolled, otherwise say the reverse push rolls back
        worked: r(farther ? `Watch: a bigger push rolls more than ${ROLL_STONES[item.first.strength]} stones. Now you try.` : "Watch: the same push, the other way, rolls back. Now you try.", farther ? "Bigger push, same way. Now you try!" : "Same push, other way. Now you try!"),
      };
    }
    case "sun_shade": // sun and shade ladder
      return { // return the four rungs
        nudge: r("Where is the sun? Look at the picnic.", "Find the sun."), // nudge: find the sun
        strategy: r("The shade falls away from the sun.", "Shade falls away from the sun."), // strategy: shade falls away from the sun
        narrowed: r(`The sun is on the ${item.sunFrom}. Move the shade toward it a little.`, `Sun on the ${item.sunFrom}.`), // narrowed: name the side the sun is on
        worked: r("Watch: I move the shade until the whole picnic is cooler. Now you try.", "The whole picnic in the shade. Now you try!"), // worked: move the shade until the picnic is covered
      };
    case "material_sort": { // material sort ladder
      const [a] = PROPERTY_VALUES[item.property]; // the first word of the pair
      const example = item.objects.find((o) => MATERIALS[o][item.property] === a) ?? item.objects[0]; // one object that is the first word
      return { // return the four rungs
        nudge: r(`Touch each one. How does it feel?`, "How does it feel?"), // nudge: touch each object
        strategy: r(`Press, feel or bend it. Is it ${PROPERTY_VALUES[item.property].join(" or ")}?`, `${PROPERTY_VALUES[item.property].join(" or ")}?`), // strategy: press, feel or bend, then name the two property words
        narrowed: r(`Start with the ${example}. Is it ${a}?`, `Try the ${example} first.`), // narrowed: start with the example object and ask if it has the first word
        // worked: say every object with its property word from the table, then hand back to the child
        worked: r(`Watch: ${item.objects.map((o) => `the ${o} is ${MATERIALS[o][item.property]}`).join(", ")}. Now you try.`, `${item.objects.map((o) => `${o}: ${MATERIALS[o][item.property]}`).join(", ")}. Now you try!`),
      };
    }
    case "light_dark_see": { // light and dark ladder
      const target = item.objects.find((o) => o.id === item.find)!; // the thing to find
      return { // return the four rungs
        nudge: r(`Where could the ${item.find} be? Move the light around.`, "Move the light."), // nudge: move the light around
        strategy: r("We see things when light shines on them, or when they glow.", "Light helps us see."), // strategy: we see things lit by light or glowing
        narrowed: r(`The ${item.find} is on the ${target.angle < 0 ? "left" : "right"} side.`, `Look ${target.angle < 0 ? "left" : "right"}.`), // narrowed: say whether the target is on the left or right
        worked: r(`Watch: I point the light at the ${item.find}, and now we can see it. Now you try.`, `Point the light at the ${item.find}. Now you try!`), // worked: point the light at the target, then hand back to the child
      };
    }
  }
}
