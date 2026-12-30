/**
 * Palette the Toucan's words for Toucan Treetops: the ask and the process praise of a pattern strip
 * and a sort, at every CPA tier. Palette's voice is a croaking "Kraa!" and an artist's eye ("What
 * comes next?"), from her guide card in `story/lands.ts`; the sound comes from that card, so the copy
 * and the cheer never drift apart.
 *
 * Tiers follow what is on screen: both concrete and pictorial boards keep the story pieces (feather,
 * berry, flower, leaf, mango) and Palette's nests, chicks and baskets; the abstract pattern board
 * names the letter code ("A, B, A, B").
 * A pattern is said aloud in groups for a growing pattern ("Feather, berry. Feather, berry, berry.").
 *
 * Praise names the work, never the child (Mueller and Dweck): "You found the part that repeats".
 */

import type { Activity, CpaLevel, TreetopPiece } from "../core/types";
import { countOf, expectedCounts, growthRuns, lastRun, PIECE_WORDS, patternLetters, type PatternStrip, type SortBins } from "../core/treetops";
import type { Story } from "./story";

/** The skins Toucan Treetops' pieces wear: the story piece, or its letter on the abstract tier. */
export type TreetopSkin = `tt-${TreetopPiece}` | "ttletter";

/** True for a Toucan Treetops skin (drawn by `game/treetops.tsx`). */
export function isTreetopSkin(skin: string): skin is TreetopSkin {
  return skin.startsWith("tt-") || skin === "ttletter";
}

/** The kinds of activity played in the treetops, which have a board at every tier (no number pad). */
export function isTreetopActivity(activity: Activity): activity is PatternStrip | SortBins {
  return activity.type === "pattern_strip" || activity.type === "sort_bins";
}

/** The skin of one treetops piece at a tier: always the real themed piece below abstract, letter tile at abstract. */
export function treetopSkin(piece: TreetopPiece, level: CpaLevel): TreetopSkin {
  if (level === "abstract") return "ttletter";
  return `tt-${piece}`;
}

/** A piece's name as the tier shows it: its themed piece name, or (the abstract tier) its letter. */
function nameAt(piece: TreetopPiece, level: CpaLevel, letters: Map<TreetopPiece, string>, many = false): string {
  if (level === "abstract") return letters.get(piece) ?? "A";
  const words = PIECE_WORDS[piece];
  return many ? words.many : words.one;
}

/** "feather, berry, feather, berry" (or "triangle, circle ..." or "A, B ..."). */
function say(seq: readonly TreetopPiece[], level: CpaLevel, letters: Map<TreetopPiece, string>): string {
  return seq.map((p) => nameAt(p, level, letters)).join(", ");
}

/** A growing pattern said group by group: "Feather, berry. Feather, berry, berry." */
function sayGroups(p: PatternStrip, seq: readonly TreetopPiece[], level: CpaLevel, letters: Map<TreetopPiece, string>): string {
  const runs = growthRuns(seq, p.unit) ?? [];
  const parts = runs.map((run) => say([p.unit[0], ...Array.from({ length: run }, () => p.unit[1])], level, letters));
  return parts.map((s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}.`).join(" ");
}

/** What the child fills: Palette's nests below abstract, or spots for letter tiles. */
function spots(n: number, level: CpaLevel): string {
  const word = level === "abstract" ? (n === 1 ? "spot" : "spots") : n === 1 ? "nest" : "nests";
  return `${n} ${word}`;
}

function patternStory(p: PatternStrip, sound: string, level: CpaLevel): Story {
  const letters = patternLetters(p.unit);
  const n = p.answer.length;
  const prop = treetopSkin(p.unit[0], level);
  const shown = p.mode === "grow" ? sayGroups(p, p.shown, level, letters) : say(p.shown, level, letters);
  const isSpace = p.place === "star_bridge";
  const spotWord = level === "abstract" ? "the empty spots" : isSpace ? "the star bridge" : "your nests";
  const ask =
    p.mode === "copy"
      ? `${sound} ${isSpace ? "Look at this star pattern:" : "I painted a pattern:"} ${shown}. Make one just like it in ${spotWord}!`
      : p.mode === "extend"
        ? `${sound} ${shown.charAt(0).toUpperCase()}${shown.slice(1)}. What comes next? Fill the next ${isSpace ? `${n} ${n === 1 ? "spot" : "spots"}` : spots(n, level)}!`
        : p.mode === "unit"
          ? `${sound} My pattern goes ${shown}. Which part repeats? Put it in the ${isSpace ? `${n} ${n === 1 ? "spot" : "spots"}` : spots(n, level)}.`
          : `${sound} My pattern grows! ${shown} What comes next? Fill the ${isSpace ? `${n} ${n === 1 ? "spot" : "spots"}` : spots(n, level)}.`;
  return { ask, icon: isSpace ? "⭐" : "🪶", prop: isSpace ? "star_crystal" : prop, pieces: level === "abstract" ? "letters" : "pieces" };
}

/** "mangoes and berries", "mangoes, berries and flowers". */
function list(words: readonly string[]): string {
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function sortStory(s: SortBins, sound: string, _tier: CpaLevel): Story {
  const letters = patternLetters(s.bins);
  const prop = treetopSkin(s.bins[0], "concrete");
  const pieces = "pieces";
  if (s.place === "cloud_meadow") {
    const groups = s.bins.map((kind) => nameAt(kind, "concrete", letters, true));
    if (s.mode === "match") {
      const n = s.bins.length;
      const item = nameAt(s.bins[0], "concrete", letters);
      const items = nameAt(s.bins[0], "concrete", letters, true);
      return { ask: `${sound} ${n} cloud baskets! Put one ${item} in each cloud. How many ${items} in all?`, icon: "☁️", prop: "raindrop", pieces };
    }
    return { ask: `${sound} Sort the sky treasures into the cloud baskets: ${list(groups)}. Count how many in each!`, icon: "☁️", prop: "raindrop", pieces };
  }
  if (s.mode === "match") {
    const n = s.bins.length;
    const item = nameAt(s.bins[0], "concrete", letters);
    const items = nameAt(s.bins[0], "concrete", letters, true);
    const ask = `${sound} ${n} hungry chicks! Give each chick one ${item}. Then count: how many ${items} did you give?`;
    return { ask, icon: "🐣", prop, pieces };
  }
  const groups = s.bins.map((kind) => nameAt(kind, "concrete", letters, true));
  return { ask: `${sound} Sort the pile into the baskets: ${list(groups)}. Then count how many are in each basket.`, icon: "🧺", prop, pieces };
}

/** Palette's ask for a treetops item at a tier. Input: the activity, its guide's sound, the tier. */
export function treetopStory(activity: PatternStrip | SortBins, sound: string, level: CpaLevel): Story {
  return activity.type === "pattern_strip" ? patternStory(activity, sound, level) : sortStory(activity, sound, level);
}

/**
 * Process praise for a treetops item: what the child did, in the tier's words, after `lead` (the
 * guide's cheer on a first try, the persistence after a miss).
 */
export function treetopPraise(activity: PatternStrip | SortBins, lead: string, tier: CpaLevel): string {
  if (activity.type === "pattern_strip") {
    const level = tier;
    const letters = patternLetters(activity.unit);
    switch (activity.mode) {
      case "copy":
        return `${lead}You copied it piece by piece: ${say(activity.answer, level, letters)}!`;
      case "extend":
        return `${lead}${say(activity.unit, level, letters)} repeats, so ${say(activity.answer, level, letters)} came next!`;
      case "unit":
        return `${lead}You found the part that repeats: ${say(activity.unit, level, letters)}!`;
      case "grow": {
        const next = lastRun(activity) + 1;
        return `${lead}Each group grew by one ${nameAt(activity.unit[1], level, letters)}. Now there ${next === 1 ? "is" : "are"} ${next}!`;
      }
    }
  }
  {
    const letters = patternLetters(activity.bins);
    const want = expectedCounts(activity);
    if (activity.mode === "match") {
      const n = activity.bins.length;
      const items = nameAt(activity.bins[0], "concrete", letters, true);
      if (activity.place === "cloud_meadow") return `${lead}One ${nameAt(activity.bins[0], "concrete", letters)} in each cloud: ${n} clouds, ${n} ${items}!`;
      return `${lead}One ${nameAt(activity.bins[0], "concrete", letters)} for each chick: ${n} chicks, ${n} ${items}!`;
    }
    const tally = list(activity.bins.map((kind, i) => countOf(want[i], kind)));
    return `${lead}You sorted every piece and counted: ${tally}!`;
  }
}

/** The noun a treetops skin is read as by a screen reader ("feather", or "letter"). */
export function treetopNoun(skin: TreetopSkin): string {
  if (skin === "ttletter") return "letter";
  const piece = skin.slice(skin.indexOf("-") + 1) as TreetopPiece;
  return PIECE_WORDS[piece].one;
}
