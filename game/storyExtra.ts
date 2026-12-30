/**
 * Extended story framing, process praise, and concrete noun labels for the 14 PK–5
 * Math, Reading, and Science activity types added alongside the original 14.
 * Extracted from `game/story.ts` and `player/ActivityPlayer.tsx` so both stay
 * well under their legacy SRP line ceilings.
 *
 * Praise rule: strictly process praise (effort/strategy/action), <= 12 words,
 * warm tone, zero timers, zero streaks, zero ability labels.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { PieceSkin, Story } from "./story";

/** The 14 newly added Math, Reading, and Science activity types. */
export type ExtraActivity = Extract<
  Activity,
  {
    type:
      | "clock_time"
      | "shape_forge"
      | "array_grid"
      | "fraction_bar"
      | "coin_tray"
      | "coordinate_grid"
      | "rhyme_match"
      | "syllable_drum"
      | "sound_sort"
      | "sound_boxes"
      | "word_build"
      | "sentence_build"
      | "science_lab"
      | "science_sort";
  }
>;

/** Concrete prop noun for "Show me with ..." buttons — every habitat item has a real name. */
export const CONCRETE_NOUN: Record<PieceSkin, string> = {
  banana: "bananas",
  coconut: "coconuts",
  shoot: "bamboo shoots",
  bamboo: "bamboo and shoots",
  frog: "Rhythm",
  beaker: "Beaker",
  monkey: "little monkeys",
  stone: "stones",
  shell: "shells",
  date: "palm dates",
  pinecone: "pinecones",
  pod: "baobab pods",
  snowball: "snowballs",
  star_crystal: "star crystals",
  lantern: "sky lanterns",
  raindrop: "cloud puffs",
  shelly: "Shelly's shells",
  otto: "Otto's bubbles",
  inky: "Inky's pearls",
  clownfish: "clownfish",
  tang: "blue tangs",
  puffer: "puffer fish",
  plain: "pieces",
  "tt-feather": "feathers",
  "tt-berry": "berries",
  "tt-flower": "flowers",
  "tt-leaf": "leaves",
  "tt-mango": "mangoes",
  ttletter: "letter tiles",
};

const EXTRA_TYPES: ReadonlySet<Activity["type"]> = new Set<ExtraActivity["type"]>([
  "clock_time",
  "shape_forge",
  "array_grid",
  "fraction_bar",
  "coin_tray",
  "coordinate_grid",
  "rhyme_match",
  "syllable_drum",
  "sound_sort",
  "sound_boxes",
  "word_build",
  "sentence_build",
  "science_lab",
  "science_sort",
]);

export function isExtraActivity(activity: Activity): activity is ExtraActivity {
  return EXTRA_TYPES.has(activity.type);
}

function formatClock(hour: number, minute: number): string {
  const hh = hour === 0 ? 12 : hour;
  return `${hh}:${String(minute).padStart(2, "0")}`;
}

function formatCents(cents: number): string {
  const dollars = Math.floor(cents / 100);
  const rem = cents % 100;
  if (dollars > 0 && rem === 0) return `${dollars} dollar${dollars === 1 ? "" : "s"}`;
  if (dollars > 0) return `$${dollars}.${String(rem).padStart(2, "0")}`;
  return `${cents} cents`;
}

/** Story prompt for the 14 newer Math, Reading, and Science activities. */
export function storyExtraFor(activity: ExtraActivity, sound: string, _level: CpaLevel): Story {
  const prefix = sound ? `${sound} ` : "";
  switch (activity.type) {
    case "clock_time": {
      if (activity.mode === "elapsed") {
        const end = formatClock(activity.endHour ?? activity.hour, activity.endMinute ?? activity.minute);
        return {
          ask: `${prefix}From ${formatClock(activity.hour, activity.minute)} to ${end}. How many minutes passed?`,
          icon: "🕐",
          prop: "stone",
          pieces: "minutes",
        };
      }
      if (activity.mode === "set") {
        return {
          ask: `${prefix}Set the clock hands to ${formatClock(activity.hour, activity.minute)}.`,
          icon: "🕐",
          prop: "stone",
          pieces: "clock hands",
        };
      }
      return {
        ask: `${prefix}Read the clock hands. What time is it?`,
        icon: "🕐",
        prop: "stone",
        pieces: "hours and minutes",
      };
    }
    case "shape_forge": {
      const hint = activity.promptHint ? ` ${activity.promptHint}` : "";
      const ask =
        activity.mode === "sides"
          ? `${prefix}Count the straight sides on this shape.${hint}`
          : activity.mode === "corners"
            ? `${prefix}Count the corners on this shape.${hint}`
            : activity.mode === "dimension"
              ? `${prefix}Is this shape flat or solid?${hint}`
              : activity.mode === "classify"
                ? `${prefix}Pick the shape that fits this rule.${hint}`
                : `${prefix}Which shape matches the clue?${hint}`;
      return { ask, icon: "🔷", prop: "stone", pieces: "shapes" };
    }
    case "array_grid": {
      const ask =
        activity.mode === "perimeter"
          ? `${prefix}Walk around the edge. What is the perimeter of ${activity.rows} by ${activity.cols}?`
          : activity.mode === "area"
            ? `${prefix}Fill the grid. What is the area of ${activity.rows} rows of ${activity.cols}?`
            : activity.mode === "volume"
              ? `${prefix}Count all cubes in ${activity.layers ?? 1} layers of ${activity.rows} by ${activity.cols}.`
              : activity.mode === "distributive"
                ? `${prefix}Split the grid to count ${activity.rows} rows of ${activity.cols}.`
                : `${prefix}Count the equal rows: ${activity.rows} rows of ${activity.cols}.`;
      return { ask, icon: "▦", prop: "stone", pieces: "tiles" };
    }
    case "fraction_bar": {
      const ask =
        activity.mode === "compare"
          ? `${prefix}Compare the shaded bars. Which fraction is bigger, or are they equal?`
          : activity.mode === "equivalent"
            ? `${prefix}Build a bar equal to ${activity.numerator}/${activity.denominator}.`
            : activity.mode === "add_unlike"
              ? `${prefix}Add ${activity.numerator}/${activity.denominator} and ${activity.otherNumerator ?? 0}/${activity.otherDenominator ?? 1} on the bar.`
              : `${prefix}Shade ${activity.numerator} out of ${activity.denominator} equal parts.`;
      return { ask, icon: "▬", prop: "shell", pieces: "equal parts" };
    }
    case "coin_tray": {
      const ask =
        activity.mode === "change" && activity.paidCents !== undefined && activity.priceCents !== undefined
          ? `${prefix}Paid ${formatCents(activity.paidCents)} for ${formatCents(activity.priceCents)}. Put the change on the tray.`
          : `${prefix}Put coins on the tray to make ${formatCents(activity.targetCents)}.`;
      return { ask, icon: "🪙", prop: "stone", pieces: "coins" };
    }
    case "coordinate_grid": {
      const ask =
        activity.mode === "read"
          ? `${prefix}Find the star's address: across first, then up.`
          : activity.mode === "line_plot"
            ? `${prefix}Plot each point on the star map.`
            : `${prefix}Tap the star at (${activity.targetX}, ${activity.targetY}). Across first, then up.`;
      return { ask, icon: "⭐", prop: "stone", pieces: "points" };
    }
    case "rhyme_match": {
      const ask =
        activity.mode === "letter"
          ? `${prefix}Tap the letter that matches ${activity.cue}.`
          : activity.mode === "sight"
            ? `${prefix}Listen, then tap the word ${activity.cue}.`
            : activity.mode === "decode"
              ? `${prefix}Sound it out and match ${activity.cue}.`
              : `${prefix}Which word rhymes with ${activity.cue}?`;
      return { ask, icon: "🎵", prop: "shell", pieces: "word cards" };
    }
    case "syllable_drum": {
      const ask =
        activity.mode === "split"
          ? `${prefix}Split the word ${activity.word} into its parts.`
          : `${prefix}Tap the drum once for each beat in ${activity.word}.`;
      return { ask, icon: "🥁", prop: "bamboo", pieces: "beats" };
    }
    case "sound_sort": {
      const label =
        activity.mode === "initial"
          ? "beginning sound"
          : activity.mode === "final"
            ? "ending sound"
            : activity.mode === "medial"
              ? "middle sound"
              : "special sound";
      const spot = activity.place === "digraph_docks" ? "dock" : "pool";
      return { ask: `${prefix}Sort each word into its ${label} ${spot}.`, icon: "🔊", prop: activity.place === "digraph_docks" ? "stone" : "shell", pieces: "words" };
    }
    case "sound_boxes":
      return { ask: `${prefix}Push one pebble for each sound in ${activity.word}.`, icon: "🪨", prop: "stone", pieces: "pebbles" };
    case "word_build": {
      const ask =
        activity.mode === "swap" && activity.startWord
          ? `${prefix}Swap one sound in ${activity.startWord} to build ${activity.targetWord}.`
          : activity.mode === "chain" && activity.startWord
            ? `${prefix}Climb the word ladder from ${activity.startWord} to ${activity.targetWord}.`
            : activity.mode === "vowel"
              ? `${prefix}Pick the vowel pattern to build ${activity.targetWord}.`
              : `${prefix}Slide the sound tiles together to build ${activity.targetWord}.`;
      return { ask, icon: "🔤", prop: "ttletter", pieces: "letter tiles" };
    }
    case "sentence_build": {
      const ask =
        activity.mode === "comprehend"
          ? `${prefix}${activity.question ?? "Read the story and choose the answer."}`
          : activity.mode === "grammar"
            ? `${prefix}Choose the sentence that reads clearly.`
            : `${prefix}Put the word tiles in order to build the sentence.`;
      return { ask, icon: "📖", prop: "tt-leaf", pieces: "word tiles" };
    }
    case "science_lab":
      return { ask: `${prefix}${activity.predictQuestion}`, icon: "🔬", prop: "tt-leaf", pieces: "test tools" };
    case "science_sort":
      return { ask: `${prefix}Inspect the clues and sort each item into its group.`, icon: "🧪", prop: "tt-leaf", pieces: "specimens" };
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * Short, warm process praise (<= 12 words total including lead, zero ability words)
 * for all 14 new Math, Reading, and Science activity types.
 */
export function praiseExtraFor(activity: ExtraActivity, lead: string, _level: CpaLevel): string {
  const shortLead = lead.trim();
  const tail = (() => {
    switch (activity.type) {
      case "clock_time":
        return activity.mode === "elapsed"
          ? `You counted ${activity.elapsedMinutes} minutes passed.`
          : `You read ${formatClock(activity.hour, activity.minute)} carefully.`;
      case "shape_forge":
        return "You checked every side and corner.";
      case "array_grid":
        return activity.mode === "perimeter"
          ? "You traced the whole edge."
          : activity.mode === "volume"
            ? "You counted every cube layer."
            : "You counted equal rows cleanly.";
      case "fraction_bar":
        return activity.mode === "compare"
          ? "You compared both equal bars."
          : "You shaded the matching equal parts.";
      case "coin_tray":
        return `You counted ${formatCents(activity.targetCents)} step by step.`;
      case "coordinate_grid":
        return "You moved across first, then up.";
      case "rhyme_match":
        return "You listened closely to the sounds.";
      case "syllable_drum":
        return `You found every beat in ${activity.word}.`;
      case "sound_sort":
        return "You sorted every word by sound.";
      case "sound_boxes":
        return "You pushed one pebble per sound.";
      case "word_build":
        return `You blended ${activity.targetWord} tile by tile.`;
      case "sentence_build":
        return activity.mode === "comprehend"
          ? "You used clues from the story."
          : "You built a clear sentence.";
      case "science_lab":
        return "You tested first, then explained why.";
      case "science_sort":
        return "You used each clue to sort.";
      default: {
        const _exhaustive: never = activity;
        return _exhaustive;
      }
    }
  })();
  return shortLead ? `${shortLead} ${tail}` : tail;
}
