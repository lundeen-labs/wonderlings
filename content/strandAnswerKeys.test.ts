/**
 * Every reading and science item's answer key, checked by a second method (the strands' half of
 * `answerKeys.test.ts`). The game's own method is `gradeReading` / `gradeScience`, which read the word
 * bank's sounds and families and the fact and outcome tables. This file never asks them, `phonemesOf`,
 * `rhymesWith`, `workedAnswer` or the tables what the answer is. It reads each item as a child meets it:
 *   spelling   a CVC word's rime is its last two letters, a beat is a group of vowels, a sound is a letter;
 *   facts      what plants and animals need and where the creatures live, written out here a second time;
 *   counting   which pushes roll farther, where a canopy's shadow can fall, where a torch can point.
 * Then every answer the board can give is graded, and the grader must accept exactly the answers this
 * reading accepts: none missing, none extra. Where a board has one right answer, there must be one.
 * The last block breaks items in memory and expects every break to be caught.
 */
import { describe, expect, it } from "vitest";
import { gradeReading, readingItems, type ReadingAnswer, type ReadingItem } from "./readingKinds";
import { gradeScience, scienceItems, type ScienceAnswer, type ScienceItem } from "./scienceKinds";
import { LETTER_KEYWORD, LETTER_SOUND } from "./wordBank";
import { GROUND_CELLS, type Push } from "../scenes/sim/physics";

const upTo = (from: number, to: number, step = 1): number[] => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
/** Every subset of a list, in a stable order. */
const subsets = <T,>(list: readonly T[]): T[][] => list.reduce<T[][]>((all, x) => all.flatMap((s) => [s, [...s, x]]), [[]]);
/** Every way to give each thing one of the choices. */
const assignments = (things: readonly string[], choices: readonly string[]): Record<string, string>[] =>
  things.reduce<Record<string, string>[]>((all, thing) => all.flatMap((a) => choices.map((c) => ({ ...a, [thing]: c }))), [{}]);
/** Every ordered pick of `n` tiles (each tile used once). */
function orderings(tiles: readonly string[], n: number): string[][] {
  if (n === 0) return [[]];
  return tiles.flatMap((t, i) => orderings([...tiles.slice(0, i), ...tiles.slice(i + 1)], n - 1).map((rest) => [t, ...rest]));
}
const key = (a: unknown) => JSON.stringify(a);

// ---- Reading: from the spelling ----
const VOWEL_SOUND: Record<string, string> = { "/æ/": "a", "/ɛ/": "e", "/ɪ/": "i", "/ɑ/": "o", "/ʌ/": "u" };
/** The letters that spell a sound in a CVC word: the vowel's letter, or the consonant's own (/k/ is c or k). */
const SPELLED: Record<string, string[]> = { "/k/": ["c", "k"], "/dʒ/": ["j"], "/j/": ["y"], "/ks/": ["x"], "/kw/": ["q"] };
const lettersFor = (sound: string): string[] => (VOWEL_SOUND[sound] ? [VOWEL_SOUND[sound]] : (SPELLED[sound] ?? [sound.slice(1, -1)]));
/** The first sound a word or a letter's sound starts with: /kw/ (q) and /ks/ (x) both start with /k/. */
const opening = (sound: string) => (sound === "/kw/" || sound === "/ks/" ? "/k/" : sound);
/** Beats, the way a child claps them: one for each group of vowels (y counts as a vowel after a consonant). */
const beats = (word: string) => word.replace(/^y/, "").match(/[aeiouy]+/g)?.length ?? 0;

/** What the board can commit, and which of those the spelling says are right. */
function readReading(item: ReadingItem): { offered: ReadingAnswer[]; right: ReadingAnswer[]; one: boolean } {
  switch (item.type) {
    case "rhyme_pair": {
      const offered = item.options.map((word): ReadingAnswer => ({ kind: "pick", word }));
      return { offered, right: offered.filter((a) => a.kind === "pick" && a.word !== item.target && a.word.slice(1) === item.target.slice(1)), one: true };
    }
    case "letter_match": {
      const sound = opening(LETTER_SOUND[item.letter]);
      const starts = (word: string) => (item.letter === "x" ? word.endsWith("x") : opening(LETTER_SOUND[word[0]]) === sound); // x is heard at the end, as in fox
      const offered = item.options.map((word): ReadingAnswer => ({ kind: "pick", word }));
      return { offered, right: offered.filter((a) => a.kind === "pick" && starts(a.word)), one: true };
    }
    case "syllable_clap":
    case "sound_boxes": {
      const offered = upTo(0, item.type === "syllable_clap" ? 8 : 5).map((count): ReadingAnswer => ({ kind: "beats", count }));
      const want = item.type === "syllable_clap" ? beats(item.word) : [...item.word].length; // a CVC word: one sound per letter
      return { offered, right: offered.filter((a) => a.kind === "beats" && a.count === want), one: true };
    }
    case "sound_sort": {
      const want = item.words.filter((w) => lettersFor(item.sound).includes(w[item.place])).sort();
      const offered = subsets(item.words).map((words): ReadingAnswer => ({ kind: "basket", words }));
      if (want.length === 0 || want.length === item.words.length) return { offered, right: [], one: true }; // nothing to sort: every word in, or none
      return { offered, right: offered.filter((a) => a.kind === "basket" && key([...a.words].sort()) === key(want)), one: true };
    }
    case "tile_build": {
      const offered = upTo(1, item.tiles.length).flatMap((n) => orderings(item.tiles, n)).map((letters): ReadingAnswer => ({ kind: "tiles", letters }));
      const spelled = [...item.word];
      if (!spelled.every((l) => item.tiles.includes(l))) return { offered, right: [], one: true }; // a letter missing from the tray
      return { offered, right: offered.filter((a) => a.kind === "tiles" && key(a.letters) === key(spelled)), one: true };
    }
  }
}

// ---- Science: the facts written out again, and the outcomes counted ----
const PLANTS = ["sunflower", "bean_plant"];
/** Plants need water and light (they make their own food); animals need food, water and a safe place. */
const needsOf = (organism: string) => (PLANTS.includes(organism) ? ["water", "sunlight"] : ["water", "food", "shelter"]);
const LIVES_IN: Record<string, string> = {
  owl: "forest", squirrel: "forest", deer: "forest", frog: "pond", duck: "pond", fish: "pond", rabbit: "burrow", mole: "burrow", prairie_dog: "burrow",
};
/** Each object pressed, felt and bent. */
const FEELS: Record<string, [hardness: string, texture: string, flexibility: string]> = {
  rock: ["hard", "rough", "stiff"], spoon: ["hard", "smooth", "stiff"], pillow: ["soft", "smooth", "bendy"], sponge: ["soft", "rough", "bendy"],
  rope: ["soft", "rough", "bendy"], ribbon: ["soft", "smooth", "bendy"], brick: ["hard", "rough", "stiff"], marble: ["hard", "smooth", "stiff"],
};
const PROPERTY_INDEX = { hardness: 0, texture: 1, flexibility: 2 } as const;
const BINS = { hardness: ["hard", "soft"], texture: ["rough", "smooth"], flexibility: ["bendy", "stiff"] } as const;
const STRENGTHS = ["small", "medium", "big"] as const; // a stronger push rolls the cart farther
const TRAY = ["water", "sunlight", "food", "shelter", "toy", "hat", "music"] as const;

function readScience(item: ScienceItem): { offered: ScienceAnswer[]; right: ScienceAnswer[]; one: boolean } {
  switch (item.type) {
    case "needs_provider": {
      const want = key([...needsOf(item.organism)].sort());
      const offered = subsets(TRAY).map((items): ScienceAnswer => ({ kind: "given", items }));
      return { offered, right: offered.filter((a) => a.kind === "given" && key([...a.items].sort()) === want), one: true };
    }
    case "habitat_sort": {
      const offered = assignments(item.creatures, ["forest", "pond", "burrow"]).map((homes): ScienceAnswer => ({ kind: "placed", homes }));
      return { offered, right: offered.filter((a) => a.kind === "placed" && item.creatures.every((c) => a.homes[c] === LIVES_IN[c])), one: true };
    }
    case "material_sort": {
      const offered = assignments(item.objects, BINS[item.property]).map((homes): ScienceAnswer => ({ kind: "placed", homes }));
      const feel = (o: string) => FEELS[o][PROPERTY_INDEX[item.property]];
      return { offered, right: offered.filter((a) => a.kind === "placed" && item.objects.every((o) => a.homes[o] === feel(o))), one: true };
    }
    case "push_pull": {
      const offered = STRENGTHS.flatMap((strength) => (["left", "right"] as const).map((direction): ScienceAnswer => ({ kind: "push", push: { strength, direction } })));
      const rank = (p: Push) => STRENGTHS.indexOf(p.strength);
      const fair = (p: Push) => item.goal === "farther" // change one thing only: harder the same way, or as hard the other way
        ? p.direction === item.first.direction && rank(p) > rank(item.first)
        : p.strength === item.first.strength && p.direction !== item.first.direction;
      return { offered, right: offered.filter((a) => a.kind === "push" && fair(a.push)), one: item.goal === "other_way" };
    }
    case "sun_shade": {
      // The shadow is the canopy moved one spot away from the sun; it must cover the whole picnic.
      const away = item.sunFrom === "left" ? 1 : -1;
      const covers = (at: number) => item.picnic.every((cell) => cell >= at + away && cell <= at + away + item.width - 1);
      const offered = upTo(-1, GROUND_CELLS - item.width + 1).map((at): ScienceAnswer => ({ kind: "canopy", at }));
      return { offered, right: offered.filter((a) => a.kind === "canopy" && covers(a.at)), one: false };
    }
    case "light_dark_see": {
      // A 40-degree beam: the torch lights what sits within 20 degrees of where it points.
      const at = item.objects.find((o) => o.id === item.find);
      const offered = upTo(-90, 90, 10).map((angle): ScienceAnswer => ({ kind: "torch", angle }));
      return { offered, right: at === undefined ? [] : offered.filter((a) => a.kind === "torch" && Math.abs(a.angle - at.angle) <= 20), one: false };
    }
  }
}

type Strand = ReadingItem | ScienceItem;
const READING_IDS = new Set(readingItems().map((r) => r.id));
const isReading = (item: Strand): item is ReadingItem => READING_IDS.has(item.id);

/** Everything wrong with one item's key; an empty list is a sound item. */
function problems(item: Strand, grade?: (answer: ReadingAnswer | ScienceAnswer) => boolean): string[] {
  try {
    return check(item, grade);
  } catch (e) {
    return [`${item.id}: ${(e as Error).message}`];
  }
}

function check(item: Strand, grade?: (answer: ReadingAnswer | ScienceAnswer) => boolean): string[] {
  const { offered, right, one } = isReading(item) ? readReading(item) : readScience(item as ScienceItem);
  const graded = grade ?? ((a: ReadingAnswer | ScienceAnswer) => (isReading(item) ? gradeReading(item, a as ReadingAnswer) : gradeScience(item as ScienceItem, a as ScienceAnswer)));
  const accepted = offered.filter(graded).map(key);
  const out: string[] = [];
  if (right.length === 0) out.push(`${item.id}: no answer the board can give is right`);
  if (one && right.length > 1) out.push(`${item.id}: ${right.length} right answers: ${right.map(key).join(" and ")}`);
  if (key(accepted) !== key(right.map(key))) out.push(`${item.id}: the reading says ${right.map(key).join(" or ") || "nothing"}, the grader accepts ${accepted.join(" or ") || "nothing"}`);
  return out;
}

const STRAND_ITEMS: Strand[] = [...readingItems(), ...scienceItems()];
const KINDS = [...new Set(STRAND_ITEMS.map((i) => i.type))];
const ofKind = (kind: string) => STRAND_ITEMS.filter((i) => i.type === kind);

describe("every reading and science answer key, checked a second way", () => {
  it("covers all twelve kinds", () => {
    expect(KINDS.sort()).toEqual(["habitat_sort", "letter_match", "light_dark_see", "material_sort", "needs_provider", "push_pull", "rhyme_pair", "sound_boxes", "sound_sort", "sun_shade", "syllable_clap", "tile_build"]);
  });

  it.each(KINDS.map((kind) => [kind, ofKind(kind).length] as const))("%s: all %i items grade exactly the answers the second reading accepts", (kind) => {
    expect(ofKind(kind).flatMap((item) => problems(item))).toEqual([]);
  });

  // Worked out by hand, so the readings above are themselves checked.
  it("agrees with answers worked out by hand", () => {
    const find = (id: string) => STRAND_ITEMS.find((i) => i.id === id) as Strand;
    const ok = (id: string, a: ReadingAnswer | ScienceAnswer) => {
      const item = find(id);
      return isReading(item) ? gradeReading(item, a as ReadingAnswer) : gradeScience(item as ScienceItem, a as ScienceAnswer);
    };
    expect(ok("syllable_clap:watermelon", { kind: "beats", count: 4 })).toBe(true);
    expect(ok("syllable_clap:pineapple", { kind: "beats", count: 3 })).toBe(true);
    expect(ok("sound_boxes:cat", { kind: "beats", count: 3 })).toBe(true);
    expect(ok("letter_match:x", { kind: "pick", word: LETTER_KEYWORD.x })).toBe(true);
    expect(ok("needs_provider:sunflower", { kind: "given", items: ["sunlight", "water"] })).toBe(true);
    expect(ok("needs_provider:sunflower", { kind: "given", items: ["sunlight", "water", "food"] })).toBe(false);
    expect(ok("push_pull:farther-small-left", { kind: "push", push: { strength: "big", direction: "left" } })).toBe(true);
    expect(ok("push_pull:farther-small-left", { kind: "push", push: { strength: "medium", direction: "right" } })).toBe(false);
  });
});

// ---- Proof that the check bites: break items in memory, never in the content ----
/** The item with what the child sees made wrong: a lost answer, a thing no table knows, a goal no move reaches. */
function breakItem(item: Strand): Strand {
  switch (item.type) {
    case "rhyme_pair": return { ...item, options: item.options.filter((w) => w.slice(1) !== item.target.slice(1)) }; // the rhyme taken away
    case "letter_match": return { ...item, options: item.options.filter((w) => w !== LETTER_KEYWORD[item.letter]) };
    case "syllable_clap": case "sound_boxes": return { ...item, word: `${item.word}${item.word}` }; // twice the beats and sounds
    case "sound_sort": return { ...item, words: item.words.map((w) => (lettersFor(item.sound).includes(w[item.place]) ? w : item.words.find((x) => lettersFor(item.sound).includes(x[item.place])) ?? w)) }; // every word has the sound
    case "tile_build": return { ...item, tiles: item.tiles.filter((t) => t !== item.word[0]) };
    case "needs_provider": return { ...item, organism: "rock" } as unknown as Strand; // a thing that is not alive
    case "habitat_sort": return { ...item, creatures: [...item.creatures.slice(1), "unicorn"] };
    case "material_sort": return { ...item, objects: [...item.objects.slice(1), "cloud"] };
    case "push_pull": return { ...item, first: { ...item.first, strength: "big" }, goal: "farther" }; // a big push cannot be beaten
    case "sun_shade": return { ...item, picnic: [GROUND_CELLS, GROUND_CELLS + 1] }; // a picnic off the ground
    case "light_dark_see": return { ...item, find: "dragon" };
  }
}

describe.each(KINDS)("a broken %s key is caught", (kind) => {
  it("when the grader takes a wrong answer too, or turns a right one down", () => {
    const flip = (item: Strand) => (a: ReadingAnswer | ScienceAnswer) => {
      const { right } = isReading(item) ? readReading(item) : readScience(item as ScienceItem);
      return !right.map(key).includes(key(a)); // accepts every wrong answer and no right one
    };
    expect(ofKind(kind).filter((item) => problems(item, flip(item)).length === 0).map((i) => i.id)).toEqual([]);
  });
  it("when an item's data is wrong", () => {
    const broken = ofKind(kind).map(breakItem);
    expect(broken.filter((b) => problems(b).length === 0).map((b) => b.id)).toEqual([]);
  });
});
