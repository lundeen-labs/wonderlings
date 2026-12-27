/**
 * Every shipped question's answer key, checked by a second method. The game's own method is
 * `gradeAnswer`; this file never asks it, a generator or a key helper (`barKey`, `expectedCounts`,
 * `correctEntry`) what the answer is. It reads the question as a child meets it and counts it out:
 *   words     the guide's ask is read back ("9 fish swim in my garden. 4 swim home.");
 *   sentence  every number the pad can type is tried in the box ("5 + ? = 8");
 *   picture   dots, bunches, pans, piles and nests are counted or paired off;
 *   id        the item's own name says the numbers it was written for.
 * All readings must agree, and of ALL the answers a screen can give the grader must accept that one
 * only: a wrong key, two right answers, or a right answer the screen can't show each fail. The last
 * block breaks every key in memory and expects every break to be caught.
 */
import { describe, it, expect } from "vitest";
import { CONTENT } from "./index";
import type { Activity, CpaLevel, TreetopPiece } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";
import { storyFor } from "../game/story";
import { lookLayout, LOOK_H, LOOK_W } from "../game/rocksArt";
import { abstractSentence, answerFromEntry, isSpatialActivity, type AbstractSentence, type SentenceToken } from "../manipulatives/abstractSentence";
import { asBalance } from "../manipulatives/balanceLayout";
import { asNumberPath, windowNumbers } from "../manipulatives/numberPathLayout";
import { cardNumbers } from "../manipulatives/QuickLook";
import type { Scene } from "../interaction/scene";
import { buildAddThreeScene } from "../scenes/addThreeScene";
import { buildBalanceScene } from "../scenes/balanceScene";
import { buildBarModelScene } from "../scenes/barModelScene";
import { buildMakeTenScene } from "../scenes/makeTenScene";
import { buildNumberBondScene } from "../scenes/numberBondScene";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import { patternLayout } from "../scenes/patternStripScene";
import { buildTenFrameScene } from "../scenes/tenFrameScene";

type Kind = Activity["type"];
type Of<K extends Kind> = Extract<Activity, { type: K }>;
type Grader = (activity: Activity, answer: Answer) => { correct: boolean };
type Sorted = Extract<Answer, { kind: "sort" }>;
interface Reading { from: string; right: Answer }

// ---- Arithmetic by counting, one at a time ----
const upTo = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i);
const each = (n: number, thing: string): string[] => Array.from({ length: n }, () => thing);
/** Count on: start at the first number and go up one for each of the rest. */
function together(first: number, ...rest: number[]): number {
  let n = first;
  for (const more of rest) for (let i = 0; i < more; i++) n++;
  return n;
}
/** Count back one at a time; NaN when there is nothing left to take. */
function takeAway(from: number, gone: number): number {
  let n = from;
  for (let i = 0; i < gone; i++) n = n > 0 ? n - 1 : Number.NaN;
  return n;
}
/** Try every number; exactly one may fit. */
function theOnly(fits: (x: number) => boolean, max = 150): number {
  const found = upTo(max).filter(fits);
  if (found.length !== 1) throw new Error(`${found.length} numbers fit: ${found.join(", ")}`);
  return found[0];
}
const missingPart = (known: number, whole: number) => theOnly((x) => together(known, x) === whole);
const howManyLeft = (whole: number, stayed: number) => theOnly((x) => takeAway(whole, x) === stayed);

// ---- The words: each guide's ask, read back and counted out ----
type Rule = [RegExp, (...n: number[]) => number];
const same = (n: number) => n;
const onFrom = (more: number, start: number) => together(start, more);
const backFrom = (less: number, start: number) => takeAway(start, less);
const WORDS: Partial<Record<Kind, Rule[]>> = {
  ten_frame_build: [[/(?:Put|Hook|crates with) (\d+) \w+/, same]],
  make_ten: [[/(\d+) \w+ (?:is|are) .* up to (\d+)!/, missingPart]],
  base_ten_compose: [[/build (\d+)\b/, same]],
  number_line_jump: [
    [/^(\d+) little monkeys jumping on the bed! (\d+) fell off/, takeAway],
    [/(?:Swing me to|Leap frog to lily pad|Hop to) (\d+)!/, same],
    [/on (?:vine|lily pad) (\d+)\. (?:Swing|Leap) (\d+) more/, together],
    [/took (\d+) of my (\d+) shells/, backFrom],
    [/(\d+) otters float on the raft\. (\d+) swim away/, takeAway],
  ],
  number_path: [
    [/on pearl (\d+)\. (?:Swim me to the pearl that is (?=10 more)|Count on )(\d+)/, together],
    [/on pearl (\d+)\. (?:Swim me to the pearl that is (?=10 less)|Count back )(\d+)/, takeAway],
    [/(?:Find (?=10 more)|Count on )(\d+) (?:more than|from) (\d+)!/, onFrom],
    [/(?:Find (?=10 less)|Count back )(\d+) (?:less than|from) (\d+)!/, backFrom],
  ],
  balance_equation: [[/had (\d+) shells\. (\d+) (?:is|are) in my shell/, takeAway]],
  fact_recall: [
    [/What is (\d+) plus (\d+)\?/, together],
    [/What is (\d+) minus (\d+)\?/, takeAway],
    [/There were (\d+) otters\. (\d+) are still here/, howManyLeft],
  ],
  bar_model: [
    [/(\d+) fish swim in my garden\. (\d+) more swim in/, together],
    [/(\d+) fish swim in my garden\. Some more swim in\. Now there are (\d+)/, missingPart],
    [/Then (\d+) more joined\. Now there are (\d+)\. How many were there at first/, (b, now) => theOnly((x) => together(x, b) === now)],
    [/(\d+) fish swim in my garden\. (\d+) swim home\. How many stay/, takeAway],
    [/(\d+) fish swim in my garden\. Some swim home, and (\d+) stay/, howManyLeft],
    [/(\d+) swam home and (\d+) stayed\. How many were there at first/, (left, stayed) => theOnly((x) => takeAway(x, left) === stayed)],
    [/The parts are (\d+) and (\d+)\. Put dots in the whole/, together],
    [/The whole is (\d+)\. One part is (\d+)\. Put dots in the empty part/, howManyLeft],
  ],
  add_three: [[/(\d+), (\d+) and (\d+)/, together]],
  number_bond: [
    [/(\d+) and (\d+)\. How many in all/, together],
    [/had (\d+) coconuts\. I shared some with Rhythm\. Now I have (\d+)/, howManyLeft],
    [/had (\d+) coconuts?\. Beaker brought me some more\. Now I have (\d+)/, missingPart],
    [/(\d+) coconuts in all, in two nests\. (\d+) (?:is|are) in this nest/, howManyLeft],
    [/(\d+) coconuts? in this nest, (\d+) in that nest/, together],
    [/had (\d+) coconuts in my hammock\. (\d+) rolled out/, takeAway],
  ],
};

// ---- The ids: what each item was written to ask ----
const second = (_: number, b: number) => b;
const IDS: Rule[] = [
  [/^(?:ten_frame_build:(?:chain-)?|base_ten:|rocks:(?:dice|frame|hands):)(\d+)$/, same],
  [/^make_ten:(\d+)$/, (a) => missingPart(a, 10)],
  [/^(?:number_line_jump:(?:leap-)?|reef:octopus_cave:(?:count|tens):)(\d+)-(\d+)$/, second],
  [/^(?:hollow:)?fact:(\d+)\+(\d+)$|^balance:(\d+)\+(\d+):[lr]$/, together],
  [/^(?:fact|hollow:(?:fact|roll|shares|split)|reef:\w+:(?:hop|fact|parts)):(\d+)-(\d+)$/, takeAway],
  [/^garden:bar:(?:join-result|leave-start):(\d+)-(\d+)$|^hollow:(?:join|quick):(\d+)-(\d+)$/, together],
  [/^(?:garden:bar:(?:join|leave)-change|hollow:brings):(\d+)-(\d+)$/, second],
  [/^garden:bar:(?:join-start|leave-result):(\d+)-\d+$/, same],
  [/^(?:garden:three|rocks:(?:scatter|domino)):(\d+)(?:-(\d+))?(?:-(\d+))?$/, together],
];

/** The number the first rule that reads `text` counts out, or null when none does. */
function readBy(rules: Rule[], text: string): number | null {
  for (const [pattern, count] of rules) {
    const m = pattern.exec(text);
    if (m) return count(...m.slice(1).filter((g) => g !== undefined).map(Number));
  }
  return null;
}

/** Solve a number sentence by putting every number the pad can type in the box. */
function solve({ tokens, maxDigits }: AbstractSentence): number {
  const eq = tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
  const side = (part: SentenceToken[], x: number) => {
    const [first, ...rest] = part.flatMap((t) => (t.kind === "number" ? [t.value] : t.kind === "unknown" ? [x] : []));
    return part.some((t) => t.kind === "operator" && t.symbol === "-") ? takeAway(first, rest[0]) : together(first, ...rest);
  };
  return theOnly((x) => side(tokens.slice(0, eq), x) === side(tokens.slice(eq + 1), x), 10 ** maxDigits - 1);
}

/** A number as the answer its board commits. Tens are counted out ten ones at a time. */
function asAnswer(item: Activity, n: number): Answer {
  if (item.type === "number_line_jump" || item.type === "number_path") return { kind: "position", value: n };
  if (item.type !== "base_ten_compose") return { kind: "count", value: n };
  let [tens, ones] = [0, n];
  for (; ones >= 10; tens++) ones = takeAway(ones, 10);
  return { kind: "compose", tens, ones };
}

const LEVELS: CpaLevel[] = ["concrete", "pictorial", "abstract"];
const asks = (item: Activity) => LEVELS.map((level) => ({ level, ask: storyFor(item, level).ask }));

function readNumber(item: Activity): Reading[] {
  const out: Reading[] = [];
  const add = (from: string, n: number) => out.push({ from, right: asAnswer(item, n) });
  for (const { ask, level } of asks(item).slice(0, 2)) {
    const n = readBy(WORDS[item.type] ?? [], ask);
    if (n !== null) add(`${level} words`, n);
    else if (/\d/.test(ask)) throw new Error(`no rule reads "${ask}"`); // new wording must be taught here, never skipped
  }
  if (isSpatialActivity(item)) add("sentence", solve(abstractSentence(item)));
  if (item.type === "balance_equation") {
    const [, a, minus, b] = /^(\d+)(?: ([+-]) (\d+))?$/.exec(asBalance(item).shownLabel) ?? [];
    add("known pan", b === undefined ? Number(a) : minus === "-" ? takeAway(Number(a), Number(b)) : together(Number(a), Number(b)));
  }
  if (item.type === "quick_look") {
    const seen = lookLayout(item).filter((t) => t.x > 0 && t.x < LOOK_W && t.y > 0 && t.y < LOOK_H);
    add("picture", new Set(seen.map((t) => `${t.x},${t.y}`)).size); // two things on one spot look like one
    add("groups", together(0, ...item.groups));
  }
  const named = readBy(IDS, item.id);
  if (named === null) throw new Error("no rule reads its id");
  add("id", named);
  return out;
}

/** Pair the two bunches off, one banana from each, until one runs out. */
function pairOff(a: number, b: number): Answer {
  let [left, right] = [a, b];
  while (left > 0 && right > 0) [left, right] = [left - 1, right - 1];
  return { kind: "choice", value: left > 0 ? "a" : right > 0 ? "b" : "equal" };
}

function readCompare(item: Of<"compare_quantity">): Reading[] {
  const [, a, b] = /^compare:(\d+)v(\d+)$/.exec(item.id) ?? [];
  return [{ from: "bunches", right: pairOff(item.a, item.b) }, { from: "id", right: pairOff(Number(a), Number(b)) }];
}

// ---- Toucan Treetops: names, patterns and piles ----
const NAMES: Record<string, TreetopPiece> = {
  feather: "feather", berry: "berry", flower: "flower", leaf: "leaf", mango: "mango",
  feathers: "feather", berries: "berry", flowers: "flower", leaves: "leaf", mangoes: "mango",
  triangle: "feather", circle: "berry", star: "flower", diamond: "leaf", square: "mango",
  triangles: "feather", circles: "berry", stars: "flower", diamonds: "leaf", squares: "mango",
};

/** What comes next, by every repeat length that fits at least twice. All of them must agree. */
function nextPieces(shown: string[], nests: number): string[] {
  const guesses = new Set<string>();
  for (let period = 1; period * 2 <= shown.length; period++) {
    if (!shown.every((p, i) => i < period || p === shown[i - period])) continue;
    const strip = [...shown];
    while (strip.length < shown.length + nests) strip.push(strip[strip.length - period]);
    guesses.add(strip.slice(shown.length).join());
  }
  if (guesses.size !== 1) throw new Error(`${guesses.size} ways to go on: ${[...guesses].join(" / ")}`);
  return [...guesses][0].split(",");
}

function readPattern(item: Of<"pattern_strip">): Reading[] {
  const kinds = [...new Set(item.shown)]; // the letter tiles: A is the first kind seen, B the second
  const piece = (word: string) => NAMES[word.toLowerCase()] ?? kinds[word.toUpperCase().charCodeAt(0) - 65];
  const say = /^\S+ (?:I painted a pattern: |My pattern goes |My pattern grows! )?(.+?)\.? (?:Make one just|What comes next|Which part repeats)/;
  return asks(item).map(({ level, ask }) => {
    const groups = (say.exec(ask)?.[1] ?? "").split(". ").map((g) => g.split(", ").map(piece));
    const shown = groups.flat();
    if (shown.join() !== item.shown.join()) throw new Error(`the ${level} words say ${shown.join()}, the board shows ${item.shown.join()}`);
    const nests = Number(/Fill the (?:next )?(\d+)|in the (\d+)/.exec(ask)?.slice(1).find(Boolean) ?? shown.length);
    if (nests !== patternLayout(item).slots.length) throw new Error(`the words say ${nests} nests, the board has ${patternLayout(item).slots.length}`);
    let value: string[];
    if (item.mode === "copy") value = shown;
    else if (item.mode === "extend") value = nextPieces(shown, nests);
    else if (item.mode === "unit") {
      const shortest = upTo(shown.length).slice(1).find((n) => shown.every((p, i) => p === shown[i % n]));
      value = shown.slice(0, shortest);
    } else {
      const [before, last] = groups.slice(-2); // each group is the one before it and one more
      if (before.length + 1 !== last.length || before.some((p, i) => p !== last[i])) throw new Error("the pattern does not grow by one");
      value = [...last, last[last.length - 1]];
    }
    if (value.length !== nests) throw new Error(`the answer has ${value.length} pieces for ${nests} nests`);
    return { from: `${level} words`, right: { kind: "sequence", value } };
  });
}

function readSort(item: Of<"sort_bins">): Reading[] {
  const out: Reading[] = [];
  const add = (from: string, bins: string[][], counts: number[]) => out.push({ from, right: { kind: "sort", bins, counts } });
  for (const { level, ask } of asks(item)) {
    const pile: string[] = [...item.items];
    const pick = (kind: string) => pile.includes(kind) && pile.splice(pile.indexOf(kind), 1).length === 1; // take one off the pile
    if (item.mode === "match") {
      const [, n, name] = /(\d+) (?:hungry chicks|empty spots)\D+? one (\w+)/.exec(ask) ?? [];
      const given = each(Number(n), NAMES[name]);
      if (!given.every((p) => pick(p))) throw new Error("not enough in the pile for every chick");
      add(`${level} words`, given.map((p) => [p]), [given.length]);
    } else {
      const kinds = (/(?:baskets|boxes): (.+?)\. Then/.exec(ask)?.[1] ?? "").split(/, | and /).map((w) => NAMES[w]);
      const bins = kinds.map((kind) => { let n = 0; while (pick(kind)) n++; return each(n, kind); });
      if (pile.length > 0) throw new Error(`no basket takes the ${pile.join()}`);
      add(`${level} words`, bins, bins.map((bin) => bin.length));
    }
  }
  const match = /^tt:match:(\w+):(\d+)\+\d+$/.exec(item.id);
  const named = match ? each(Number(match[2]), match[1]).map((p) => [p]) : [...item.id.slice("tt:sort:".length).matchAll(/([a-z]+)(\d+)/g)].map(([, kind, n]) => each(Number(n), kind));
  add("id", named, match ? [named.length] : named.map((bin) => bin.length));
  return out;
}

// ---- Every answer a screen can give ----
/** 0 up to as many pieces as the tray holds and the open places take. */
function dropped(scene: Scene): Answer[] {
  const free = [...scene.entities.values()].filter((e) => e.draggable).length;
  const room = scene.snaps.reduce((n, s) => n + (s.accepts.length > 0 ? s.capacity - s.occupants.length : 0), 0);
  return upTo(Math.min(free, room)).map((value) => ({ kind: "count", value }));
}
const product = <T,>(lists: T[][]): T[][] => lists.reduce<T[][]>((all, list) => all.flatMap((head) => list.map((x) => [...head, x])), [[]]);

/** Every way to put the pile (or part of it) in the bins, then every count the tiles can show. */
function sortings(item: Of<"sort_bins">, right: Sorted): Answer[] {
  const kinds = [...new Set(item.items)];
  const spreads = kinds.map((kind) => {
    const pieces = item.items.filter((p) => p === kind).length;
    return product(item.bins.map(() => upTo(item.mode === "match" ? 1 : pieces))).filter((s) => together(0, ...s) <= pieces);
  });
  const placed = product(spreads).map((s): Answer => ({ kind: "sort", bins: item.bins.map((_, b) => kinds.flatMap((kind, k) => each(s[k][b], kind))), counts: right.counts }));
  const miscounts = product(right.counts.map(() => [null, ...upTo(item.items.length)])).filter((c) => c.join() !== right.counts.join());
  return [...placed, ...miscounts.map((counts): Answer => ({ kind: "sort", bins: right.bins, counts }))];
}

/** The boards a child fills with loose pieces. */
const DRAG = {
  ten_frame_build: buildTenFrameScene, make_ten: buildMakeTenScene, balance_equation: buildBalanceScene,
  bar_model: buildBarModelScene, add_three: buildAddThreeScene, number_bond: buildNumberBondScene,
};

function board(item: Activity, right: Answer): Answer[] {
  switch (item.type) {
    case "number_line_jump": return buildNumberLineScene(item, "concrete").snaps.map((s) => ({ kind: "position", value: Number(s.id.slice("tick-".length)) }));
    case "number_path": return windowNumbers(asNumberPath(item)).map((value) => ({ kind: "position", value }));
    case "base_ten_compose": return product([upTo(10), upTo(9)]).map(([tens, ones]) => ({ kind: "compose", tens, ones })); // the ones mat trades ten ones for a ten
    case "compare_quantity": return (["a", "b", "equal"] as const).map((value) => ({ kind: "choice", value }));
    case "fact_recall": return upTo(99).map((value) => ({ kind: "count", value })); // a two-digit pad
    case "quick_look": return cardNumbers(item).map((value) => ({ kind: "count", value }));
    case "pattern_strip": {
      const tray = ["", ...new Set(patternLayout(item).tray.map((t) => t.piece))];
      return product(item.answer.map(() => tray)).map((value) => ({ kind: "sequence", value }));
    }
    case "sort_bins": return sortings(item, right as Sorted);
    default: return dropped(DRAG[item.type](item, "concrete")); // a new kind without a board here fails the typecheck
  }
}

const READERS: { [K in Kind]?: (item: Of<K>) => Reading[] } = { compare_quantity: readCompare, pattern_strip: readPattern, sort_bins: readSort };

/** Everything wrong with one question's key; an empty list is a sound question. */
function problems(item: Activity, grade: Grader = gradeAnswer): string[] {
  try {
    const readings = ((READERS[item.type] as ((a: Activity) => Reading[]) | undefined) ?? readNumber)(item);
    const right = readings[0].right;
    const key = JSON.stringify(right);
    if (readings.length < 2) return [`${item.id}: read only one way`];
    if (readings.some((r) => JSON.stringify(r.right) !== key)) return [`${item.id}: readings disagree: ${readings.map((r) => `${r.from} ${JSON.stringify(r.right)}`).join("; ")}`];
    const screens: [string, Answer[]][] = [["board", board(item, right)]];
    if (isSpatialActivity(item)) screens.push(["pad", upTo(10 ** abstractSentence(item).maxDigits - 1).map((n) => answerFromEntry(item, n))]);
    const out = screens.flatMap(([name, offered]) => {
      const accepted = offered.filter((a) => grade(item, a).correct).map((a) => JSON.stringify(a));
      return accepted.length === 1 && accepted[0] === key ? [] : [`${item.id}: counting says ${key}, the ${name} accepts ${accepted.join(" and ") || "nothing it can show"}`];
    });
    // Done on an untouched board gives a hint, not a grade, so a drag board can't take 0 or "stay put".
    const untouched = item.type === "number_line_jump" || item.type === "number_path" ? item.start : isSpatialActivity(item) ? 0 : null;
    if (untouched !== null && key === JSON.stringify(asAnswer(item, untouched))) out.push(`${item.id}: the answer is the untouched board`);
    return out;
  } catch (e) {
    return [`${item.id}: ${(e as Error).message}`];
  }
}

const KINDS = [...new Set(CONTENT.map((item) => item.type))];
const ofKind = (kind: Kind) => CONTENT.filter((item) => item.type === kind);

describe("every answer key, checked by counting", () => {
  it.each(KINDS.map((kind) => [kind, ofKind(kind).length] as const))("%s: all %i questions have one right answer, and it is the key", (kind) => {
    expect(ofKind(kind).flatMap((item) => problems(item))).toEqual([]);
  });

  // Worked out by hand, so the counting above is itself checked. Zero, equal groups, ends of ranges.
  const byHand: Record<string, number | Answer> = {
    "fact:0+0": 0, "fact:7-7": 0, "fact:8-0": 8, "fact:10+10": 20, "hollow:fact:0+5": 5, "reef:kelp_forest:fact:18-13": 5,
    "reef:shell_beach:hop:5-5": 0, "number_line_jump:leap-9-17": 17, "reef:octopus_cave:count:99-101": 101, "reef:octopus_cave:tens:110-120": 120,
    "make_ten:5": 5, "ten_frame_build:20": 20, "base_ten:50": 50, "balance:3+3:l": 6, "hollow:split:10-5": 5, "rocks:domino:5-5": 10,
    "garden:bar:join-result:10-10": 20, "garden:bar:leave-start:4-4": 8, "garden:three:9-8-1": 18,
    "compare:5v5": { kind: "choice", value: "equal" }, "compare:1v0": { kind: "choice", value: "a" }, "compare:9v10": { kind: "choice", value: "b" },
    "tt:grow:feather-berry:1-2": { kind: "sequence", value: ["feather", "berry", "berry", "berry"] },
    "tt:match:berry:3+0": { kind: "sort", bins: [["berry"], ["berry"], ["berry"]], counts: [3] },
  };
  it.each(Object.entries(byHand))("%s has the answer worked out by hand", (id, right) => {
    const item = CONTENT.find((i) => i.id === id);
    expect(item && gradeAnswer(item, typeof right === "number" ? asAnswer(item, right) : right).correct).toBe(true);
  });
});

// ---- Proof that the check bites: break keys in memory, never in the content ----
const turn = <T,>(list: T[]): T[] => [...list.slice(1), list[0]];

/** The same item with its stored key (or, where the key is worked out, its numbers) made wrong. */
function breakKey(item: Activity): Activity {
  switch (item.type) {
    case "ten_frame_build": case "number_line_jump": case "number_path": return { ...item, target: item.target + 1 };
    case "make_ten": return { ...item, addend: item.addend + 1 };
    case "base_ten_compose": return { ...item, value: item.value + 1 };
    case "balance_equation": return { ...item, [item.missing]: asBalance(item).shownValue + 1 };
    case "compare_quantity": return item.a === item.b ? { ...item, a: item.a + 1 } : { ...item, a: item.b, b: item.a };
    case "fact_recall": return { ...item, fact: [item.fact[0] + 1, item.fact[1], item.fact[2]] };
    case "bar_model": return { ...item, parts: [item.parts[0] + 1, item.parts[1] + 1] };
    case "add_three": return { ...item, addends: [item.addends[0] + 1, item.addends[1], item.addends[2]] };
    case "number_bond": return item.missing === "whole" ? { ...item, whole: item.whole + 1 } : { ...item, parts: [item.parts[0], item.parts[1] + 1] };
    case "quick_look": return { ...item, count: item.count + 1 };
    case "pattern_strip": return { ...item, answer: turn(item.answer) };
    case "sort_bins": return item.mode === "sort" ? { ...item, items: item.items.slice(1) } : { ...item, bins: item.bins.slice(1) };
  }
}

/** A neighbouring wrong answer: one more, the next choice, the pieces shifted along. */
function nudge(a: Answer): Answer {
  switch (a.kind) {
    case "count": case "position": return { ...a, value: a.value + 1 };
    case "choice": return { ...a, value: a.value === "a" ? "b" : a.value === "b" ? "equal" : "a" };
    case "compose": return { ...a, ones: a.ones + 1 };
    case "sequence": return { ...a, value: turn(a.value) };
    case "sort": return { ...a, counts: a.counts.map((c) => (c === null ? null : c + 1)) };
  }
}

describe.each(KINDS)("a broken %s key is caught", (kind) => {
  const missed = (check: (item: Activity) => string[]) => ofKind(kind).filter((item) => check(item).length === 0).map((item) => item.id);

  it("when any item's data is wrong", () => expect(missed((item) => problems(breakKey(item)))).toEqual([]));
  it("when the grader wants a neighbouring answer", () => expect(missed((item) => problems(item, (a, ans) => gradeAnswer(a, nudge(ans))))).toEqual([]));
  it("when the grader takes a second answer too", () => {
    const loose: Grader = (a, ans) => ({ correct: gradeAnswer(a, ans).correct || gradeAnswer(a, nudge(ans)).correct });
    const caught = ofKind(kind).filter((item) => problems(item, loose).join().includes(" and ")); // "the board accepts 4 and 5"
    expect(caught.length).toBeGreaterThan(ofKind(kind).length / 2); // not all: one less than 0 is no answer
  });
});
