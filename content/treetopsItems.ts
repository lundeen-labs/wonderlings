/**
 * Toucan Treetops (the Jungle's fifth place, Palette the Toucan): pattern strips and sort bins, each
 * item tagged `place: "toucan_treetops"` so the guide, the board, the pieces and the words are the
 * treetops' (and so the Godot export, which plays the original Jungle only, leaves them out).
 *
 * - patterns.repeat: copy an AB, AAB or ABC pattern under Palette's, piece by piece.
 * - patterns.extend_create: put the next pieces after a pattern, and build the part that repeats.
 * - patterns.growing: "feather, berry; feather, berry, berry; ..." each group one longer (2.NBT.2 readiness).
 * - data.sort_classify: sort fruit, flowers, leaves and feathers into labelled baskets, then count each (K.MD.3).
 * - number_sense.match: one berry (or mango) for each chick, then count how many were given (K.CC.4a).
 *
 * Patterns use the four pieces that differ most by shape (feather, berry, flower, leaf); every
 * piece differs from the others by shape as well as colour (`game/treetops.tsx`).
 */

import type { Activity, CpaLevel, PatternMode, TreetopPiece } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

const PLACE = "toucan_treetops";
const PATTERN_PIECES: readonly TreetopPiece[] = ["feather", "berry", "flower", "leaf"];
const SORT_PIECES: readonly TreetopPiece[] = ["mango", "berry", "flower", "leaf", "feather"];

/** Every ordered pair of different pattern pieces (12). */
function pairs(): [TreetopPiece, TreetopPiece][] {
  const out: [TreetopPiece, TreetopPiece][] = [];
  for (const x of PATTERN_PIECES) for (const y of PATTERN_PIECES) if (x !== y) out.push([x, y]);
  return out;
}

/** Eight of the 24 ordered triples of different pattern pieces (every third, so each piece leads twice). */
function triples(): [TreetopPiece, TreetopPiece, TreetopPiece][] {
  const all: [TreetopPiece, TreetopPiece, TreetopPiece][] = [];
  for (const x of PATTERN_PIECES) for (const y of PATTERN_PIECES) for (const z of PATTERN_PIECES) if (x !== y && y !== z && x !== z) all.push([x, y, z]);
  return all.filter((_, i) => i % 3 === 0);
}

/** `unit` repeated to `length` pieces (a last partial repeat allowed). */
function repeat(unit: readonly TreetopPiece[], length: number): TreetopPiece[] {
  return Array.from({ length }, (_, i) => unit[i % unit.length]);
}

/** A growing pattern's groups: `a` then `run` of `b`, for each run. */
function groups(a: TreetopPiece, b: TreetopPiece, runs: readonly number[]): TreetopPiece[] {
  return runs.flatMap((run) => [a, ...Array.from({ length: run }, () => b)]);
}

function pattern(mode: PatternMode, skill: string, unit: TreetopPiece[], shown: TreetopPiece[], answer: TreetopPiece[], cpa: CpaLevel, tag: string): Activity {
  const key = `${unit.join("-")}${tag}`;
  return {
    id: `tt:${mode}:${key}`,
    type: "pattern_strip",
    mode,
    unit,
    shown,
    answer,
    skills: [skill],
    cpa,
    place: PLACE,
    grade: "PK",
    promptAudio: `tt.${mode}.${key}`,
    misconceptionTags: PRODUCIBLE_TAGS.pattern_strip,
  };
}

export function patternStripItems(): Activity[] {
  const items: Activity[] = [];
  const ab = pairs();
  const abc = triples();
  // Copy (patterns.repeat + number_sense.match): two repeats of AB, AAB and ABC.
  ab.forEach(([x, y], i) => items.push(pattern("copy", i < 4 ? "number_sense.match" : "patterns.repeat", [x, y], repeat([x, y], 4), repeat([x, y], 4), "concrete", "")));
  for (const [x, y] of ab) items.push(pattern("copy", "patterns.repeat", [x, x, y], repeat([x, x, y], 6), repeat([x, x, y], 6), "concrete", ""));
  abc.forEach((u, i) => items.push(pattern("copy", i < 2 ? "data.sort_classify" : "patterns.repeat", u, repeat(u, 6), repeat(u, 6), i % 2 === 0 ? "concrete" : "pictorial", "")));
  // Extend (patterns.extend_create): the next three pieces after two or three repeats.
  for (const [x, y] of ab) items.push(pattern("extend", "patterns.extend_create", [x, y], repeat([x, y], 6), repeat([x, y], 9).slice(6), "concrete", ""));
  for (const [x, y] of ab) items.push(pattern("extend", "patterns.extend_create", [x, x, y], repeat([x, x, y], 6), [x, x, y], "concrete", ""));
  for (const [x, y] of ab) items.push(pattern("extend", "patterns.extend_create", [x, y, y], repeat([x, y, y], 6), [x, y, y], "pictorial", ""));
  for (const u of abc) {
    items.push(pattern("extend", "patterns.extend_create", u, repeat(u, 6), repeat(u, 9).slice(6), "concrete", ""));
    items.push(pattern("extend", "patterns.extend_create", u, repeat(u, 7), repeat(u, 10).slice(7), "concrete", ":mid")); // stops part way through a repeat
  }
  // The part that repeats (patterns.extend_create): three repeats shown, build one.
  for (const [x, y] of ab) items.push(pattern("unit", "patterns.extend_create", [x, y], repeat([x, y], 6), [x, y], "concrete", ""));
  for (const [x, y] of ab) items.push(pattern("unit", "patterns.extend_create", [x, x, y], repeat([x, x, y], 9), [x, x, y], "concrete", ""));
  for (const u of abc) items.push(pattern("unit", "patterns.extend_create", u, repeat(u, 9), u, "concrete", ""));
  // Growing (patterns.growing): one more each group; the next group goes in the nests.
  for (const [x, y] of ab) {
    items.push(pattern("grow", "patterns.growing", [x, y], groups(x, y, [1, 2]), groups(x, y, [3]), "concrete", ":1-2"));
    items.push(pattern("grow", "patterns.growing", [x, y], groups(x, y, [2, 3]), groups(x, y, [4]), "concrete", ":2-3"));
  }
  return items;
}

/** Deal the pieces into a mixed pile: one of each kind in turn, so a pile is never already sorted. */
function deal(kinds: readonly TreetopPiece[], counts: readonly number[]): TreetopPiece[] {
  const left = [...counts];
  const pile: TreetopPiece[] = [];
  while (left.some((n) => n > 0)) {
    for (let i = kinds.length - 1; i >= 0; i--) {
      if (left[i] > 0) {
        pile.push(kinds[i]);
        left[i]--;
      }
    }
  }
  return pile;
}

function sort(kinds: TreetopPiece[], counts: number[], cpa: CpaLevel): Activity {
  const key = kinds.map((k, i) => `${k}${counts[i]}`).join("-");
  return {
    id: `tt:sort:${key}`,
    type: "sort_bins",
    mode: "sort",
    items: deal(kinds, counts),
    bins: kinds,
    skills: ["data.picture_graph"],
    cpa,
    place: "cloud_meadow",
    grade: "2",
    promptAudio: `tt.sort.${key}`,
    misconceptionTags: PRODUCIBLE_TAGS.sort_bins,
  };
}

export function sortBinsItems(): Activity[] {
  const items: Activity[] = [];
  // Two baskets: every pair of kinds, twice, with different counts (up to 7 pieces).
  const twoCounts: [number, number][] = [[2, 3], [4, 2], [3, 1], [1, 4], [3, 3]];
  let k = 0;
  for (let i = 0; i < SORT_PIECES.length; i++) {
    for (let j = i + 1; j < SORT_PIECES.length; j++) {
      for (const c of [twoCounts[k % 5], twoCounts[(k + 2) % 5]]) items.push(sort([SORT_PIECES[i], SORT_PIECES[j]], c, "concrete"));
      k++;
    }
  }
  // Three baskets: every three kinds, 1 to 3 of each (up to 9 pieces).
  const threeCounts: [number, number, number][] = [[1, 2, 3], [3, 1, 2], [2, 3, 1], [2, 2, 1], [3, 2, 2]];
  k = 0;
  for (let i = 0; i < SORT_PIECES.length; i++) {
    for (let j = i + 1; j < SORT_PIECES.length; j++) {
      for (let m = j + 1; m < SORT_PIECES.length; m++) {
        items.push(sort([SORT_PIECES[i], SORT_PIECES[j], SORT_PIECES[m]], threeCounts[k % 5], k % 3 === 2 ? "pictorial" : "concrete"));
        k++;
      }
    }
  }
  // One for each chick (number_sense.match): 2 to 6 chicks, a pile with none, one or two to spare.
  for (const kind of ["berry", "mango"] as const) {
    for (let chicks = 2; chicks <= 6; chicks++) {
      for (let spare = 0; spare <= 2; spare++) {
        items.push({
          id: `tt:match:${kind}:${chicks}+${spare}`,
          type: "sort_bins",
          mode: "match",
          items: Array.from({ length: chicks + spare }, () => kind),
          bins: Array.from({ length: chicks }, () => kind),
          skills: ["data.bar_graph"],
          cpa: chicks <= 4 ? "concrete" : "pictorial",
          place: "cloud_meadow",
          grade: "2",
          promptAudio: `tt.match.${kind}.${chicks}.${spare}`,
          misconceptionTags: PRODUCIBLE_TAGS.sort_bins,
        });
      }
    }
  }
  return items;
}
