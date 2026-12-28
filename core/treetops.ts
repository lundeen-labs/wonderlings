/**
 * Pure facts about Toucan Treetops' two activity kinds, shared by grading, diagnosis, hints, the
 * story copy and the scenes so they can never disagree: what each piece is called, how many of each
 * kind a sort should count, and whether a pattern really repeats (or grows) the way it says.
 * Dependency-free, like the rest of `core/`.
 */

import type { Activity, TreetopPiece } from "./types";

export type PatternStrip = Extract<Activity, { type: "pattern_strip" }>;
export type SortBins = Extract<Activity, { type: "sort_bins" }>;

/** Every piece, in the order the trays and the tests list them. */
export const TREETOP_PIECES: readonly TreetopPiece[] = ["feather", "berry", "flower", "leaf", "mango"];

/** One and many of each piece's name, as the story and the screen reader say them. */
export const PIECE_WORDS: Record<TreetopPiece, { one: string; many: string }> = {
  feather: { one: "feather", many: "feathers" },
  berry: { one: "berry", many: "berries" },
  flower: { one: "flower", many: "flowers" },
  leaf: { one: "leaf", many: "leaves" },
  mango: { one: "mango", many: "mangoes" },
};

/** "3 berries", "1 leaf". */
export function countOf(n: number, piece: TreetopPiece): string {
  return `${n} ${n === 1 ? PIECE_WORDS[piece].one : PIECE_WORDS[piece].many}`;
}

/**
 * The letter code of each piece in a pattern (A for the first kind seen, B for the next ...): the
 * abstract tier of a pattern ("A B A B"). Input: a pattern's unit. Returns piece → letter.
 */
export function patternLetters(unit: readonly TreetopPiece[]): Map<TreetopPiece, string> {
  const letters = new Map<TreetopPiece, string>();
  for (const p of unit) if (!letters.has(p)) letters.set(p, String.fromCharCode(65 + letters.size));
  return letters;
}

/** True when `seq` is `unit` over and over (a last partial repeat allowed). */
export function repeatsUnit(seq: readonly TreetopPiece[], unit: readonly TreetopPiece[]): boolean {
  return unit.length > 0 && seq.every((p, i) => p === unit[i % unit.length]);
}

/**
 * The groups of a growing pattern: `A` then a run of `B`s, each run one longer than the last
 * ("A B, A B B, A B B B"). Input: the sequence and its two pieces. Returns the run lengths, or null
 * when the sequence is not made of such groups.
 */
export function growthRuns(seq: readonly TreetopPiece[], unit: readonly TreetopPiece[]): number[] | null {
  const [a, b] = unit;
  const runs: number[] = [];
  let i = 0;
  while (i < seq.length) {
    if (seq[i] !== a) return null;
    i++;
    let run = 0;
    while (i < seq.length && seq[i] === b) {
      run++;
      i++;
    }
    if (run === 0) return null;
    runs.push(run);
  }
  return runs;
}

/** True when every group of a growing pattern has one more `B` than the group before. */
export function growsByOne(seq: readonly TreetopPiece[], unit: readonly TreetopPiece[]): boolean {
  const runs = growthRuns(seq, unit);
  return runs !== null && runs.length >= 2 && runs.every((r, i) => i === 0 || r === runs[i - 1] + 1);
}

/** How many `B`s the last group Palette painted holds (a growing pattern). */
export function lastRun(activity: PatternStrip): number {
  const runs = growthRuns(activity.shown, activity.unit);
  return runs === null || runs.length === 0 ? 0 : runs[runs.length - 1];
}

/**
 * The counts a sort asks for, one per basket in order; a match asks for one count, how many items
 * the chicks were given (one each).
 */
export function expectedCounts(activity: SortBins): number[] {
  if (activity.mode === "match") return [activity.bins.length];
  return activity.bins.map((kind) => activity.items.filter((p) => p === kind).length);
}
