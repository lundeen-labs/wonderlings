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

import { type BalanceActivity, balanceKey, exprValue, givenOnPan, isJudgeItem, shownSide } from "../core/balance";
import type { Activity, CpaLevel } from "../core/types";
import type { SceneTier } from "../scenes/tier";
import {
  abstractSentence,
  correctEntry,
  filledSentence,
  isSpatialActivity,
  type SpatialActivity,
} from "../manipulatives/abstractSentence";
import { type JungleRegionId, isOneMoreLess, numberLineTheme, regionByType } from "./guides";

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
  | "dot"
  | "stick"
  | "square"
  | "pin"
  | "plain";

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
  return firstTry ? `${FIRST_TRY_CHEER[regionByType(activity)]} ` : "You kept trying! ";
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
      if (isOneMoreLess(activity)) {
        return {
          ask: `Start at ${activity.start}. Move the marker to one ${activity.target > activity.start ? "more" : "less"}!`,
          icon: "✏️",
          prop: "pin",
          pieces: "hops",
        };
      }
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
        ask: givenOnPan(activity) > 0 ? "Make both sides even! Add dots beside the ones already there." : "Make both sides even! Put dots on the empty side.",
        icon: "⚖️",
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
  if (level !== "concrete" && isSpatialActivity(activity)) return tierStory(activity, level);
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
                : isOneMoreLess(activity)
                  ? `Ooh! I'm on vine ${start}. Swing me to one ${step > 0 ? "more" : "less"}!`
                  : `Ooh! I'm on vine ${start}. Swing ${step} more! Where do I land?`,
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
        ask: isJudgeItem(activity)
          ? "A puzzle for us! I'm holding the seesaw still. Is it true? Will it stay level, or tip?"
          : givenOnPan(activity) > 0
            ? "A puzzle for us! Add stones beside the ones already there until the seesaw is level."
            : "A puzzle for us! Put stones on the empty side until the seesaw is level.",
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
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The concrete counter skin: bananas in Banana Grove, nuts in the teen crates, coconuts on the raft. */
function counterSkin(activity: Activity): PieceSkin {
  if (activity.type === "make_ten") return "coconut";
  if (activity.type === "ten_frame_build" && activity.target > 10) return "nut";
  if (activity.type === "ten_frame_build" && activity.layout === "chain") return "monkey";
  return "banana";
}

/**
 * The skin a scene entity kind wears for this activity's story at a tier. The pictorial tier swaps
 * every story piece for its plain mark; the pieces' moves and the answer are unchanged.
 */
export function skinFor(activity: Activity, kind: string, tier: SceneTier = "concrete"): PieceSkin {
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
  // Free play is no animal's place, so its log's marker is a plain pin, not Rhythm or Beaker (2026-12-10).
  if (kind === "marker") return activity.id.startsWith("sandbox:") ? "pin" : numberLineTheme(activity) === "pond" ? "frog" : "beaker";
  if (kind === "weight") return "stone";
  return "plain";
}

/** What each skin is called when a screen reader names a piece. */
const SKIN_NOUN: Record<PieceSkin, string> = {
  banana: "banana",
  coconut: "coconut",
  nut: "nut",
  bamboo: "bamboo stick of ten",
  frog: "Rhythm the frog",
  beaker: "Beaker the monkey",
  monkey: "little monkey",
  stone: "stone",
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
  let named = label.replace(generic, SKIN_NOUN[skin]);
  if (skin === "bamboo") named = named.replace("(ten ones joined)", "(ten nuts joined)");
  if (skin === "nut") named = named.replace(/from a ten$/, "from a bundle");
  return named;
}

/** One more or one less, said the counting way: "One more than 6 is 7!" */
function oneMoreLessWords(start: number, target: number): string {
  return `One ${target > start ? "more" : "less"} than ${start} is ${target}!`;
}

/** The work a balance item asked for, named: the box and the stones beside it, or the two sides compared. */
function balanceWork(activity: BalanceActivity): string {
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

/**
 * Process praise for a correct answer. A first try opens with the guide's cheer, which names the
 * work ("Steady work!"); `firstTry === false` leads with the persistence ("You kept trying!"),
 * because the effort is what gets named. At the abstract tier the praise names the step and shows
 * the finished sentence; at the pictorial tier it names the marks the child drew with.
 */
export function praiseFor(activity: Activity, firstTry: boolean, level: CpaLevel = "concrete"): string {
  const lead = praiseLead(activity, firstTry);
  if (level === "abstract" && isSpatialActivity(activity)) {
    const sentence = filledSentence(abstractSentence(activity), correctEntry(activity));
    return `${lead}You found the missing number: ${sentence}!`;
  }
  if (level === "pictorial" && activity.type === "ten_frame_build") {
    return `${lead}You put in ${activity.target} ${plural(activity.target, "dot", "dots")}, one at a time!`;
  }
  if (level !== "abstract" && isOneMoreLess(activity) && activity.type === "number_line_jump") {
    return `${lead}${oneMoreLessWords(activity.start, activity.target)}`;
  }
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
      return `${lead}${activity.addend} and ${10 - activity.addend} make 10!`;
    case "number_line_jump":
      switch (numberLineTheme(activity)) {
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
      return `${lead}${balanceWork(activity)}`;
    case "compare_quantity":
      return `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return `${lead}${a} ${op} ${b} = ${op === "+" ? a + b : a - b}!`;
    }
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
