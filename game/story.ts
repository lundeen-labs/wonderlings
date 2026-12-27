/**
 * Story framing: every activity is a small favour the region's jungle guide asks for, not a
 * worksheet question ("Ooh, bananas! Put 7 bananas in my basket!" rather than "Put 7 dots on the
 * ten-frame"). Narrative framing is the cheapest engagement lever the research found (Moose Math,
 * Endless Numbers): the math is unchanged, the child is now *helping someone*.
 *
 * Each ask is written in its guide's voice profile from Tyler's BrainBuddies spec:
 *   Beaker the Monkey (Banana Grove)   "high-pitched, excited, rapid speech"   Ooh! ... Wow!
 *   Rhythm the Frog (Lily Pond)        "cheerful, rhythmic, musical quality"   Plip, plop! ... Hop, hop, hooray!
 *   Atlas the Gorilla (Tower Cliffs)   "deep, supportive, protective tone"     Let's ... together. ... Steady work!
 *   Pixel the Chameleon (Seesaw River) "clever, adaptable, helpful tone"       A puzzle for us! ... Nice thinking!
 * The copy is chosen by activity type (and, for the ten-frame, by size: teen numbers live in Tower
 * Cliffs), the same rule the content's skill tags follow, so the Godot build can mirror it.
 *
 * Also owns the PROCESS praise for the celebration beat. It describes what the child did ("You
 * put in 7 bananas, one at a time!"), never who they are ("you're so smart"); Mueller & Dweck:
 * ability praise lowers persistence after failure. The guide's opener on a first try names the
 * work ("Steady work!", "Nice thinking!"), never the child.
 *
 * Pure functions of the activity, so the copy is unit-tested and always agrees with the numbers
 * being graded.
 *
 * CPA tier: the ask and the praise follow what is on screen. The concrete tier keeps the story
 * pieces (bananas, coconuts, nuts, bamboo, Rhythm, river stones); the pictorial tier names the
 * plain marks ("Put 7 dots in the ten-frame"); the abstract tier asks for the number in the box and
 * praises with the finished sentence ("6 + 4 = 10").
 */

import { exprValue, shownSide } from "../content/balance";
import { balanceAsk, balanceWork, oneMoreLessAsk, oneMoreLessWords } from "../content/balanceWords"; // Seesaw River's and Banana Grove's newer words
import type { Activity, CpaLevel } from "../core/types";
import { missingPart } from "../core/answerKey"; // the make-ten answer key, defined once
import type { SceneTier } from "../scenes/tier";
import {
  abstractSentence,
  correctEntry,
  filledSentence,
  isSpatialActivity,
  type SpatialActivity,
} from "../manipulatives/abstractSentence";
import { type JungleRegionId, isOneMoreLess, numberLineTheme, placeGuide, regionByType } from "./guides";
import { pearlPathPraise, pearlPathStory } from "./octopusCave"; // Octopus Cave's pearl path, in Inky's words
import { gardenPraise, gardenStory } from "./gardenStory"; // Coral Garden's story problems and three schools
import { isTreetopActivity, isTreetopSkin, treetopNoun, treetopPraise, treetopSkin, treetopStory, type TreetopSkin } from "./treetopsStory"; // Toucan Treetops' words and skins
import { bondPraise, jungleAreaStory, lookPraise } from "./areaStory"; // Hammock Hollow's and Jaguar Rocks' words

/**
 * How a scene entity kind is skinned for a given activity. The first six are the concrete story
 * pieces from the spec's jungle props; `dot`, `stick`, `square` and `pin` are the pictorial marks
 * that stand for them (a banana, coconut or stone is a dot, a bamboo ten is a stick, a nut one is a
 * small square, Rhythm is a plain marker pin).
 */
export type PieceSkin =
  | "banana"
  | "coconut"
  | "nut"
  | "bamboo"
  | "frog"
  | "beaker"
  | "monkey"
  | "stone"
  | "shell"
  | "shelly"
  | "otto"
  | "inky"
  | "clownfish" // Coral Garden's fish, three shapes (game/gardenArt.tsx)
  | "tang"
  | "puffer"
  | "dot"
  | "stick"
  | "square"
  | "pin"
  | "plain"
  | TreetopSkin; // Toucan Treetops' feathers, berries, flowers, leaves and mangoes, their marks and letters

export interface Story {
  /** What the guide says: the instruction, in the guide's voice. */
  ask: string;
  /** A short emoji cue for screens that show a glyph beside the ask (decorative; the words carry the meaning). */
  icon: string;
  /** The drawn prop shown beside the ask (decorative, aria-hidden). */
  prop: PieceSkin;
  /** The noun for the pieces the child moves ("bananas"), for captions. */
  pieces: string;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** The guide's opener on a first-try success: it names the work, never the child. */
export const FIRST_TRY_CHEER: Record<JungleRegionId, string> = {
  number_meadow: "Wow!",
  fact_forest: "Hop, hop, hooray!",
  place_valley: "Steady work!",
  balance_bay: "Nice thinking!",
};

/** What leads the praise: the guide's cheer on a first try, the persistence after misses. */
function praiseLead(activity: Activity, firstTry: boolean): string {
  if (!firstTry) return "You kept trying! ";
  return `${placeGuide(activity)?.sound ?? FIRST_TRY_CHEER[regionByType(activity)]} `; // a place's guide cheers in its own sound
}

/** The marker a reef guide's hop is played with: the guide itself. */
function reefMarker(activity: Activity): PieceSkin {
  return placeGuide(activity)?.sprite === "otto" ? "otto" : "shelly";
}

/**
 * The concrete ask of an item played outside the Jungle (Coral Reef), in its guide's sound and words.
 * Input: an activity with a `place`. Returns undefined when the item has no open place (a Jungle item).
 */
function placeStory(activity: Activity, level: CpaLevel = "concrete"): Story | undefined {
  const guide = placeGuide(activity);
  if (guide === undefined) return undefined;
  const area = jungleAreaStory(activity, guide, level);
  if (area) return area; // Zen's and Sage's own words
  const otters = guide.sprite === "otto"; // Kelp Forest's raft of otters; else Shell Beach's shells
  switch (activity.type) {
    case "number_line_jump": {
      const take = activity.start - activity.target;
      return otters
        ? { ask: `${guide.sound} ${activity.start} otters float on the raft. ${take} swim away. Hop me back ${take}. How many stay?`, icon: "🦦", prop: "otto", pieces: "hops" }
        : { ask: `${guide.sound} The waves took ${take} of my ${activity.start} shells. Hop me back ${take}. How many are left?`, icon: "🐚", prop: "shelly", pieces: "hops" };
    }
    case "balance_equation": {
      const shown = activity.missing === "right" ? activity.left : activity.right;
      const [whole, part] = typeof shown === "number" ? [shown, 0] : [shown.left, shown.right];
      return { ask: `${guide.sound} I had ${whole} shells. ${part} ${plural(part, "is", "are")} in my shell. Put the rest on the empty side to level the clam!`, icon: "🐚", prop: "shell", pieces: "shells" };
    }
    case "fact_recall": {
      const [a, , b] = activity.fact;
      if (activity.skills.includes("subtraction.missing_addend")) {
        return { ask: `${guide.sound} There were ${a} otters. ${b} are still here. Count on from ${b} to ${a}. How many swam away?`, icon: "🦦", prop: "otto", pieces: "numbers" };
      }
      return { ask: `${guide.sound} What is ${a} minus ${b}?`, icon: otters ? "🦦" : "🐚", prop: otters ? "otto" : "shell", pieces: "numbers" };
    }
    default:
      return undefined; // the reef plays only these three boards
  }
}

/** The ask for a spatial activity drawn as marks (pictorial) or written as a sentence (abstract). */
function tierStory(activity: SpatialActivity, level: Exclude<CpaLevel, "concrete">): Story {
  if (level === "abstract") {
    return { ask: "Can you help me? What number goes in the box?", icon: "🔢", prop: "plain", pieces: "numbers" };
  }
  switch (activity.type) {
    case "ten_frame_build":
      return {
        ask: `Let's draw it! Put ${activity.target} ${plural(activity.target, "dot", "dots")} in the ten-frame.`,
        icon: "✏️",
        prop: "dot",
        pieces: "dots",
      };
    case "make_ten":
      return {
        ask: `${activity.addend} ${plural(activity.addend, "dot is", "dots are")} in the ten-frame. Add dots to fill it up to 10!`,
        icon: "✏️",
        prop: "dot",
        pieces: "dots",
      };
    case "number_line_jump":
      if (isOneMoreLess(activity)) return { ask: oneMoreLessAsk(activity.start, activity.target), icon: "✏️", prop: "pin", pieces: "hops" };
      return {
        ask: `Hop to ${activity.target}! Move the marker along the number line.`,
        icon: "✏️",
        prop: "pin",
        pieces: "hops",
      };
    case "base_ten_compose":
      return {
        ask: `Let's build ${activity.value}! Use sticks of ten and single squares.`,
        icon: "✏️",
        prop: "stick",
        pieces: "sticks and squares",
      };
    case "balance_equation":
      return {
        ask: balanceAsk(activity, "pictorial"),
        icon: "⚖️",
        prop: "dot",
        pieces: "dots",
      };
    case "number_path":
      return pearlPathStory(activity, "pictorial");
    case "bar_model":
    case "add_three":
      return gardenStory(activity, level) as Story; // defined for every tier below abstract
    case "number_bond":
      return {
        ask: `Let's draw it! Put dots in the empty circle. The two parts make the whole.`,
        icon: "✏️",
        prop: "dot",
        pieces: "dots",
      };
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * The guide's ask for an activity at the CPA level it is shown at (default concrete). Fact recall
 * and compare have one presentation, so their copy ignores it.
 */
export function storyFor(activity: Activity, level: CpaLevel = "concrete"): Story {
  if (isTreetopActivity(activity)) return treetopStory(activity, placeGuide(activity)?.sound ?? "Kraa!", level); // Palette's words, at every tier
  if (level !== "concrete" && isSpatialActivity(activity)) return tierStory(activity, level);
  const garden = gardenStory(activity, level); // Coral Garden, in Clementine's words
  if (garden) return garden;
  const reef = placeStory(activity, level);
  if (reef) return reef; // a place guide's own words (the reef, Hammock Hollow, Jaguar Rocks)
  switch (activity.type) {
    case "ten_frame_build": {
      const n = activity.target;
      if (n > 10) {
        return {
          ask: `Let's fill my crates with ${n} nuts together. Ten nuts fill one crate.`,
          icon: "🥜",
          prop: "nut",
          pieces: "nuts",
        };
      }
      if (activity.layout === "chain") {
        return {
          ask: `Ooh! A barrel of monkeys! Hook ${n} ${plural(n, "monkey", "monkeys")} onto the branch!`,
          icon: "🐒",
          prop: "monkey",
          pieces: "monkeys",
        };
      }
      return {
        ask: `Ooh, bananas! Put ${n} ${plural(n, "banana", "bananas")} in my basket!`,
        icon: "🍌",
        prop: "banana",
        pieces: "bananas",
      };
    }
    case "make_ten":
      return {
        ask: `Plip, plop! ${activity.addend} ${plural(activity.addend, "coconut is", "coconuts are")} on my raft. Add more to fill it up to 10!`,
        icon: "🥥",
        prop: "coconut",
        pieces: "coconuts",
      };
    case "number_line_jump": {
      const { start, target } = activity;
      const step = target - start;
      switch (numberLineTheme(activity)) {
        case "bed": {
          const fell = -step;
          return {
            ask: `${start} little monkeys jumping on the bed! ${fell} fell off and bumped ${fell === 1 ? "his head" : "their heads"}. Hop me back: how many are still jumping?`,
            icon: "🐒",
            prop: "monkey",
            pieces: "monkeys",
          };
        }
        case "vines":
          return {
            ask:
              start === 0
                ? `Wheee! Swing me to ${target}! Drag me along the vines.`
                : `Ooh! I'm on vine ${start}. ${isOneMoreLess(activity) ? `Swing me to one ${step > 0 ? "more" : "less"}!` : `Swing ${step} more! Where do I land?`}`,
            icon: "🐒",
            prop: "beaker",
            pieces: "swings",
          };
        default:
          return {
            ask:
              target === 10 && start > 0
                ? `Plip, plop! I'm on lily pad ${start}. Leap frog to lily pad 10!`
                : `Leap frog! I'm on lily pad ${start}. Leap ${step} more! Where do I land?`,
            icon: "🐸",
            prop: "frog",
            pieces: "leaps",
          };
      }
    }
    case "base_ten_compose":
      return {
        ask: `Let's build ${activity.value} together. Bamboo sticks are tens and nuts are ones.`,
        icon: "🎋",
        prop: "bamboo",
        pieces: "bamboo and nuts",
      };
    case "balance_equation":
      return {
        ask: balanceAsk(activity, "concrete"),
        icon: "⚖️",
        prop: "stone",
        pieces: "stones",
      };
    case "compare_quantity":
      return {
        ask: "Ooh, two banana bunches! Which bunch has more? Or are they the same?",
        icon: "🍌",
        prop: "banana",
        pieces: "bunches",
      };
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return {
        ask: `Ribbit, ribbit! What is ${a} ${op === "+" ? "plus" : "minus"} ${b}?`,
        icon: "🐸",
        prop: "coconut",
        pieces: "numbers",
      };
    }
    case "number_path":
      return pearlPathStory(activity, "concrete");
    case "bar_model":
    case "add_three":
      return gardenStory(activity) as Story; // reached only if a garden item had no story above
    // Played in Hammock Hollow and Jaguar Rocks, whose guides speak above; these are the guide-less words.
    case "number_bond":
      return { ask: "Two parts make a whole. Fill the empty one!", icon: "🥥", prop: "coconut", pieces: "coconuts" };
    case "quick_look":
      return { ask: "One quick look! How many do you see? Tap the number.", icon: "👀", prop: "stone", pieces: "number cards" };
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The concrete counter skin: bananas in Banana Grove, nuts in the teen crates, coconuts on the raft. */
function counterSkin(activity: Activity): PieceSkin {
  if (activity.type === "bar_model" || activity.type === "add_three") return "clownfish"; // Coral Garden (each fish's own shape: Stage skinOf)
  if (activity.type === "make_ten" || activity.type === "number_bond") return "coconut"; // number bond: Zen's coconuts
  if (activity.type === "ten_frame_build" && activity.target > 10) return "nut";
  if (activity.type === "ten_frame_build" && activity.layout === "chain") return "monkey";
  return "banana";
}

/**
 * The skin a scene entity kind wears for this activity's story at a tier. The pictorial tier swaps
 * every story piece for its plain mark; the pieces' moves and the answer are unchanged.
 */
export function skinFor(activity: Activity, kind: string, tier: SceneTier = "concrete"): PieceSkin {
  if (activity.type === "pattern_strip") return treetopSkin(activity.unit[0], tier); // each piece's own skin comes from the board (`pieceSkin`)
  if (activity.type === "sort_bins") return treetopSkin(activity.bins[0], tier);
  if (tier === "pictorial") {
    if (kind === "counter" || kind === "weight") return "dot";
    if (kind === "unit") return "square";
    if (kind === "rod") return "stick";
    if (kind === "marker") return "pin";
    return "plain";
  }
  if (kind === "counter") return counterSkin(activity);
  if (kind === "unit") return "nut";
  if (kind === "rod") return "bamboo";
  const theme = numberLineTheme(activity);
  if (kind === "marker") return activity.id.startsWith("sandbox:") ? "pin" : theme === "tide" || theme === "kelp" ? reefMarker(activity) : theme === "pond" ? "frog" : "beaker"; // free play is no animal's place: a plain pin
  if (kind === "weight") return placeGuide(activity) ? "shell" : "stone"; // Shell Beach's clam holds shells
  return "plain";
}

/** What each skin is called when a screen reader names a piece. */
const SKIN_NOUN: Record<Exclude<PieceSkin, TreetopSkin>, string> = {
  banana: "banana",
  coconut: "coconut",
  nut: "nut",
  bamboo: "bamboo stick of ten",
  frog: "Rhythm the frog",
  beaker: "Beaker the monkey",
  monkey: "little monkey",
  stone: "stone",
  shell: "shell",
  shelly: "Shelly the hermit crab",
  otto: "Otto the sea otter",
  inky: "Inky the octopus",
  clownfish: "clownfish",
  tang: "blue tang",
  puffer: "puffer fish",
  dot: "dot",
  stick: "stick of ten",
  square: "square",
  pin: "marker",
  plain: "piece",
};

/** The generic words the scene builders name pieces with, by entity kind. */
const GENERIC_NOUN: Readonly<Record<string, RegExp>> = {
  counter: /^counter\b/,
  unit: /^one cube\b/,
  rod: /^ten rod\b/,
  marker: /^marker\b/,
  weight: /^weight\b/,
};

/**
 * A piece's accessible name in its story's words: the scene's label with the generic noun swapped
 * for the skin ("counter 3" is "banana 3", "ten rod 1" is "bamboo bundle of ten 1", "marker" is
 * "Rhythm the frog"). Whatever follows the noun (a number, "from a ten") is kept, so every name
 * stays unique. A label without a generic noun is returned unchanged.
 */
export function pieceLabel(label: string, kind: string, skin: PieceSkin): string {
  const generic = GENERIC_NOUN[kind];
  if (generic === undefined || !generic.test(label)) return label;
  let named = label.replace(generic, isTreetopSkin(skin) ? treetopNoun(skin) : SKIN_NOUN[skin]);
  if (skin === "bamboo") named = named.replace("(ten ones joined)", "(ten nuts joined)");
  if (skin === "nut") named = named.replace(/from a ten$/, "from a bundle");
  return named;
}

/**
 * Process praise for a correct answer. A first try opens with the guide's cheer, which names the
 * work ("Steady work!"); `firstTry === false` leads with the persistence ("You kept trying!"),
 * because the effort is what gets named. At the abstract tier the praise names the step and shows
 * the finished sentence; at the pictorial tier it names the marks the child drew with.
 */
export function praiseFor(activity: Activity, firstTry: boolean, level: CpaLevel = "concrete"): string {
  const lead = praiseLead(activity, firstTry);
  if (isTreetopActivity(activity)) return treetopPraise(activity, lead, level); // Palette names the pattern or the sort
  if (level === "abstract" && isSpatialActivity(activity)) {
    const sentence = filledSentence(abstractSentence(activity), correctEntry(activity));
    return `${lead}You found the missing number: ${sentence}!`;
  }
  if (level === "pictorial" && activity.type === "ten_frame_build") {
    return `${lead}You put in ${activity.target} ${plural(activity.target, "dot", "dots")}, one at a time!`;
  }
  if (level !== "abstract" && isOneMoreLess(activity) && activity.type === "number_line_jump") return `${lead}${oneMoreLessWords(activity.start, activity.target)}`;
  if (level === "pictorial" && activity.type === "number_line_jump") {
    return `${lead}You hopped the marker to ${activity.target}!`;
  }
  switch (activity.type) {
    case "ten_frame_build": {
      const n = activity.target;
      if (n > 10) return `${lead}You filled the crates with ${n} nuts, one at a time!`;
      if (activity.layout === "chain") return `${lead}You hooked ${n} ${plural(n, "monkey", "monkeys")}, one at a time!`;
      return `${lead}You put in ${n} ${plural(n, "banana", "bananas")}, one at a time!`;
    }
    case "make_ten":
      return `${lead}${activity.addend} and ${missingPart(activity)} make 10!`;
    case "number_line_jump":
      switch (numberLineTheme(activity)) {
        case "tide":
        case "kelp": {
          const take = activity.start - activity.target;
          const noun = reefMarker(activity) === "otto" ? plural(activity.target, "otter stays", "otters stay") : plural(activity.target, "shell is", "shells are");
          return `${lead}${activity.start} take away ${take} is ${activity.target}. ${activity.target} ${noun}!`;
        }
        case "bed":
          return `${lead}${activity.start} take away ${activity.start - activity.target} leaves ${activity.target} ${plural(activity.target, "monkey", "monkeys")} on the bed!`;
        case "vines":
          return `${lead}You swung me to ${activity.target}, one vine at a time!`;
        default:
          return `${lead}You leaped Rhythm to lily pad ${activity.target}!`;
      }
    case "base_ten_compose": {
      const tens = Math.floor(activity.value / 10);
      const ones = activity.value % 10;
      return `${lead}${tens} ${plural(tens, "ten", "tens")} and ${ones} ${plural(ones, "one", "ones")} make ${activity.value}!`;
    }
    case "balance_equation":
      if (placeGuide(activity)) return `${lead}Both sides are ${exprValue(activity[shownSide(activity)])}. The clam is level!`; // Shell Beach's clam seesaw
      return `${lead}${balanceWork(activity)}`;
    case "compare_quantity":
      return `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return `${lead}${a} ${op} ${b} = ${op === "+" ? a + b : a - b}!`;
    }
    case "number_path":
      return pearlPathPraise(activity, lead, level === "pictorial" ? "pictorial" : "concrete");
    case "bar_model":
    case "add_three":
      return gardenPraise(activity, lead);
    case "number_bond":
      return bondPraise(activity, lead);
    case "quick_look":
      return lookPraise(activity, lead);
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
