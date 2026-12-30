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
 * CPA tier: every non-abstract tier keeps the habitat's story pieces and wording (bananas, coconuts,
 * bamboo shoots, bamboo sticks, Rhythm, river stones); only the abstract tier asks for the number in
 * the box and praises with the finished sentence ("6 + 4 = 10").
 */

import type { Activity, CpaLevel } from "../core/types";
import type { SceneTier } from "../scenes/tier";
import {
  abstractSentence,
  correctEntry,
  filledSentence,
  isSpatialActivity,
} from "../manipulatives/abstractSentence";
import { type JungleRegionId, numberLineTheme, placeGuide, regionByType } from "./guides";
import { pearlPathPraise, pearlPathStory } from "./octopusCave"; // Octopus Cave's pearl path, in Inky's words
import { gardenPraise, gardenStory } from "./gardenStory"; // Coral Garden's story problems and three schools
import { isTreetopActivity, isTreetopSkin, treetopNoun, treetopPraise, treetopSkin, treetopStory, type TreetopSkin } from "./treetopsStory"; // Toucan Treetops' words and skins
import { applyOp } from "../core/math";
import { balanceAnswerValue, isBalanceTrueFalse } from "../core/balance";
import { bondPraise, jungleAreaStory, lookPraise } from "./areaStory"; // Hammock Hollow's and Jaguar Rocks' words
import { isExtraActivity, praiseExtraFor, storyExtraFor } from "./storyExtra";

/**
 * How a scene entity kind is skinned for a given activity. Every non-abstract tier wears its habitat's
 * real story pieces; `plain` is reserved for the abstract tier's guide-bubble icon.
 */
export type PieceSkin =
  | "banana"
  | "coconut"
  | "shoot"
  | "bamboo"
  | "frog"
  | "beaker"
  | "monkey"
  | "stone"
  | "shell"
  | "date"
  | "pinecone"
  | "pod"
  | "snowball"
  | "star_crystal"
  | "lantern"
  | "raindrop"
  | "shelly"
  | "otto"
  | "inky"
  | "clownfish" // Coral Garden's fish, three shapes (game/gardenArt.tsx)
  | "tang"
  | "puffer"
  | "plain"
  | TreetopSkin; // Toucan Treetops' feathers, berries, flowers, leaves and mangoes, and their letters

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
 * Place-specific story prompts keyed explicitly by `activity.place`, so Jungle (`balance_bay`),
 * Mountains (`snow_lodge`), Savanna (`baobab_bridge`, `waterhole`), Sky (`kite_ridge`), Polar
 * (`aurora_pond`), Desert (`oasis`), and Reef (`shell_beach`, `kelp_forest`) never cross-contaminate.
 */
function placeStory(activity: Activity, level: CpaLevel = "concrete"): Story | undefined {
  const guide = placeGuide(activity);
  if (guide === undefined) return undefined;
  const area = jungleAreaStory(activity, guide, level);
  if (area) return area; // Zen's and Sage's own words
  const p = activity.place;
  switch (activity.type) {
    case "number_line_jump": {
      if (p === "kite_ridge") {
        return { ask: `${guide.sound} Follow the kite string from ${activity.start} to ${activity.target}!`, icon: "🪁", prop: "lantern", pieces: "units" };
      }
      if (p === "aurora_pond") {
        return { ask: `${guide.sound} Glide along the aurora ice from ${activity.start} to ${activity.target}!`, icon: "❄️", prop: "snowball", pieces: "hops" };
      }
      if (p === "kelp_forest") {
        const diff = activity.target - activity.start;
        if (diff < 0) {
          const take = -diff;
          return { ask: `${guide.sound} ${activity.start} otters float on the raft. ${take} swim away. Hop me back ${take}. How many stay?`, icon: "🦦", prop: "otto", pieces: "hops" };
        }
        return { ask: `${guide.sound} Hop me forward from ${activity.start} to ${activity.target} bubbles!`, icon: "🫧", prop: "otto", pieces: "hops" };
      }
      if (p === "shell_beach") {
        const diff = activity.target - activity.start;
        if (diff < 0) {
          const take = -diff;
          return { ask: `${guide.sound} The waves took ${take} of my ${activity.start} ${plural(activity.start, "shell", "shells")}. Hop me back ${take}. How many are left?`, icon: "🐚", prop: "shelly", pieces: "hops" };
        }
        return { ask: `${guide.sound} Hop me along the clams from ${activity.start} to ${activity.target}!`, icon: "🐚", prop: "shelly", pieces: "hops" };
      }
      return undefined; // Jungle number lines use the default handler below
    }
    case "balance_equation": {
      if (isBalanceTrueFalse(activity)) {
        if (p === "snow_lodge") return { ask: `${guide.sound} Are both sides of the alpine seesaw the same?`, icon: "❄️", prop: "snowball", pieces: "snowballs" };
        if (p === "baobab_bridge") return { ask: `${guide.sound} Are both sides of the baobab seesaw the same?`, icon: "🌳", prop: "pod", pieces: "pods" };
        if (p === "shell_beach") return { ask: `${guide.sound} Are both sides of my clam seesaw the same?`, icon: "🐚", prop: "shell", pieces: "shells" };
        return { ask: `${guide.sound} A puzzle for us! Are both sides of the log seesaw the same?`, icon: "🪨", prop: "stone", pieces: "stones" };
      }
      if (p === "shell_beach") {
        const shown = activity.missing === "right" ? activity.left : activity.right;
        const [whole, part] = typeof shown === "number" ? [shown, 0] : [shown.left, shown.right];
        return {
          ask: part > 0
            ? `${guide.sound} I had ${whole} ${plural(whole, "shell", "shells")}. ${part} ${plural(part, "is", "are")} in my clam. Put the rest on the empty side to level the clam!`
            : `${guide.sound} Put ${plural(whole, "shell", "shells")} on the empty clam until both sides match ${whole}!`,
          icon: "🐚",
          prop: "shell",
          pieces: "shells",
        };
      }
      if (p === "snow_lodge") return { ask: `${guide.sound} Add snowballs to the empty side until the alpine seesaw is level!`, icon: "❄️", prop: "snowball", pieces: "snowballs" };
      if (p === "baobab_bridge") return { ask: `${guide.sound} Add baobab pods to the empty side until the seesaw is level!`, icon: "🌳", prop: "pod", pieces: "pods" };
      return { ask: `${guide.sound} A puzzle for us! Put river stones on the log seesaw until both sides are level!`, icon: "🪨", prop: "stone", pieces: "stones" };
    }
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      const opWord = op === "+" ? "plus" : op === "-" ? "minus" : op === "*" ? "times" : "divided by";
      if (p === "waterhole") {
        return { ask: `${guide.sound} What is ${a} ${opWord} ${b}?`, icon: "💧", prop: "stone", pieces: "numbers" };
      }
      if (p === "kelp_forest") {
        if (activity.skills.includes("subtraction.missing_addend")) {
          return { ask: `${guide.sound} There were ${a} otters. ${b} are still here. Count on from ${b} to ${a}. How many swam away?`, icon: "🦦", prop: "otto", pieces: "numbers" };
        }
        return { ask: `${guide.sound} What is ${a} ${opWord} ${b}?`, icon: "🫧", prop: "otto", pieces: "numbers" };
      }
      return undefined;
    }
    case "compare_quantity": {
      if (p === "oasis") {
        return { ask: `${guide.sound} Two oasis piles of palm dates! Which side has more, or are they the same?`, icon: "🌴", prop: "date", pieces: "palm dates" };
      }
      return undefined;
    }
    case "base_ten_compose": {
      if (p === "switchback_trail") {
        return { ask: `${guide.sound} Build ${activity.value} with hundreds, tens, and ones trail blocks.`, icon: "⛰️", prop: "stone", pieces: "trail blocks" };
      }
      if (p === "moon_garden") {
        return { ask: `${guide.sound} Build ${activity.value} with ones, tenths, and hundredths star crystals.`, icon: "🌙", prop: "star_crystal", pieces: "star crystals" };
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

/**
 * The guide's ask for an activity at the CPA level it is shown at (default concrete). Both concrete
 * and pictorial tiers keep the habitat's real items and wording; only abstract asks for the number
 * in the box.
 */
export function storyFor(activity: Activity, level: CpaLevel = "concrete"): Story {
  if (isTreetopActivity(activity)) return treetopStory(activity, placeGuide(activity)?.sound ?? "Kraa!", level); // Palette's words, at every tier
  if (level === "abstract" && isSpatialActivity(activity)) {
    return { ask: "Can you help me? What number goes in the box?", icon: "🔢", prop: "plain", pieces: "numbers" };
  }
  const garden = gardenStory(activity, level); // Coral Garden, in Clementine's words
  if (garden) return garden;
  if (isExtraActivity(activity)) return storyExtraFor(activity, placeGuide(activity)?.sound ?? "", level);
  const reef = placeStory(activity, level);
  if (reef) return reef; // a place guide's own words (the reef, Hammock Hollow, Jaguar Rocks)
  switch (activity.type) {
    case "ten_frame_build": {
      const n = activity.target;
      if (n > 10 && activity.place !== "number_meadow") {
        return {
          ask: `Let's fill my crates with ${n} bamboo shoots together. Ten bamboo shoots fill one crate.`,
          icon: "🎋",
          prop: "shoot",
          pieces: "bamboo shoots",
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
        ask: `Let's build ${activity.value} together. Bamboo sticks are tens and bamboo shoots are ones.`,
        icon: "🎋",
        prop: "bamboo",
        pieces: "bamboo and bamboo shoots",
      };
    case "balance_equation":
      return {
        ask: isBalanceTrueFalse(activity)
          ? "A puzzle for us! Are both sides the same, or not the same?"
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
      const opWord = op === "+" ? "plus" : op === "-" ? "minus" : op === "*" ? "times" : "divided by";
      return {
        ask: `Ribbit, ribbit! What is ${a} ${opWord} ${b}?`,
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
    default:
      return storyExtraFor(activity, placeGuide(activity)?.sound ?? "", level);
  }
}

/** The concrete counter skin: bananas in Banana Grove, bamboo shoots in the teen crates, coconuts on the raft. */
function counterSkin(activity: Activity): PieceSkin {
  if (activity.type === "bar_model" || activity.type === "add_three") return "clownfish"; // Coral Garden (each fish's own shape: Stage skinOf)
  if (activity.type === "make_ten" || activity.type === "number_bond") return "coconut"; // number bond: Zen's coconuts
  if (activity.type === "ten_frame_build" && activity.target > 10) return "shoot";
  return "banana";
}

/**
 * The skin a scene entity kind wears for this activity's story. Every non-abstract tier keeps its
 * habitat's themed pieces (no generic dots, sticks, squares, or pins).
 */
export function skinFor(activity: Activity, kind: string, _tier: SceneTier = "concrete"): PieceSkin {
  if (activity.type === "pattern_strip") return treetopSkin(activity.unit[0], "concrete"); // each piece's own skin comes from the board (`pieceSkin`)
  if (activity.type === "sort_bins") return treetopSkin(activity.bins[0], "concrete");
  if (kind === "counter") return counterSkin(activity);
  if (kind === "unit") return "shoot";
  if (kind === "rod") return "bamboo";
  const theme = numberLineTheme(activity);
  if (kind === "marker") return theme === "tide" || theme === "kelp" ? reefMarker(activity) : theme === "pond" ? "frog" : "beaker";
  if (kind === "weight") {
    if (activity.place === "shell_beach") return "shell";
    if (activity.place === "snow_lodge") return "snowball";
    if (activity.place === "baobab_bridge") return "pod";
    return "stone";
  }
  return "plain";
}

/** What each skin is called when a screen reader names a piece. */
const SKIN_NOUN: Record<Exclude<PieceSkin, TreetopSkin>, string> = {
  banana: "banana",
  coconut: "coconut",
  shoot: "bamboo shoot",
  bamboo: "bamboo stick of ten",
  frog: "Rhythm the frog",
  beaker: "Beaker the monkey",
  monkey: "little monkey",
  stone: "stone",
  shell: "shell",
  date: "palm date",
  pinecone: "pinecone",
  pod: "baobab pod",
  snowball: "snowball",
  star_crystal: "star crystal",
  lantern: "sky lantern",
  raindrop: "cloud puff",
  shelly: "Shelly the hermit crab",
  otto: "Otto the sea otter",
  inky: "Inky the octopus",
  clownfish: "clownfish",
  tang: "blue tang",
  puffer: "puffer fish",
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
  if (skin === "bamboo") named = named.replace("(ten ones joined)", "(ten shoots joined)");
  if (skin === "shoot") named = named.replace(/from a ten$/, "from a bundle");
  return named;
}

function balanceValue(activity: Extract<Activity, { type: "balance_equation" }>): number {
  return balanceAnswerValue(activity);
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
  switch (activity.type) {
    case "ten_frame_build": {
      const n = activity.target;
      if (n > 10 && activity.place !== "number_meadow") return `${lead}You filled the crates with ${n} bamboo shoots, one at a time!`;
      return `${lead}You put in ${n} ${plural(n, "banana", "bananas")}, one at a time!`;
    }
    case "make_ten":
      return `${lead}${activity.addend} and ${10 - activity.addend} make 10!`;
    case "number_line_jump":
      switch (numberLineTheme(activity)) {
        case "sky":
          return `${lead}You measured to ${activity.target} along the kite line!`;
        case "polar":
          return `${lead}You glided along the aurora ice to ${activity.target}!`;
        case "tide":
        case "kelp": {
          const diff = activity.target - activity.start;
          if (diff < 0) {
            const take = -diff;
            const noun = reefMarker(activity) === "otto" ? plural(activity.target, "otter stays", "otters stay") : plural(activity.target, "shell is", "shells are");
            return `${lead}${activity.start} take away ${take} is ${activity.target}. ${activity.target} ${noun}!`;
          }
          return `${lead}You hopped from ${activity.start} to ${activity.target}!`;
        }
        case "bed":
          return `${lead}${activity.start} take away ${activity.start - activity.target} leaves ${activity.target} ${plural(activity.target, "monkey", "monkeys")} on the bed!`;
        case "vines":
          return `${lead}You swung me to ${activity.target}, one vine at a time!`;
        default:
          return `${lead}You leaped Rhythm to lily pad ${activity.target}!`;
      }
    case "base_ten_compose": {
      if (activity.mode === "decimals") return `${lead}You built ${activity.value} with place-value blocks!`;
      if (activity.mode === "hundreds") return `${lead}You grouped hundreds, tens, and ones for ${activity.value}!`;
      const tens = Math.floor(activity.value / 10);
      const ones = activity.value % 10;
      return `${lead}${tens} ${plural(tens, "ten", "tens")} and ${ones} ${plural(ones, "one", "ones")} make ${activity.value}!`;
    }
    case "balance_equation":
      if (isBalanceTrueFalse(activity)) return `${lead}You checked both sides carefully!`;
      if (activity.place === "shell_beach") return `${lead}Both sides are ${balanceValue(activity)}. The clam is level!`;
      if (activity.place === "snow_lodge") return `${lead}Both sides are ${balanceValue(activity)}. The alpine seesaw is level!`;
      if (activity.place === "baobab_bridge") return `${lead}Both sides are ${balanceValue(activity)}. The baobab seesaw is level!`;
      return `${lead}Both sides are ${balanceValue(activity)}. The seesaw is level!`;
    case "compare_quantity":
      return `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return `${lead}${a} ${op} ${b} = ${applyOp(a, op, b)}!`;
    }
    case "number_path": return pearlPathPraise(activity, lead, "concrete");
    case "bar_model":
    case "add_three": return gardenPraise(activity, lead);
    case "number_bond": return bondPraise(activity, lead);
    case "quick_look": return lookPraise(activity, lead);
    default: return praiseExtraFor(activity, lead, level);
  }
}
