import { describe, it, expect } from "vitest"; // test runner functions
import { gradeReading, readingItems, type ReadingAnswer, type ReadingItem } from "./readingKinds"; // the reading grader and items under test
import { LETTER_KEYWORD, isDecodable, phonemesOf, rhymesWith, wordOf } from "./wordBank"; // the word bank used as the test's own key

const items = readingItems(); // every Wave B item

/** One correct answer for an item, built straight from the word bank (the test's own key). */
function keyOf(item: ReadingItem): ReadingAnswer {
  switch (item.type) { // pick the key by item kind
    case "rhyme_pair":
      return { kind: "pick", word: item.options.find((o) => rhymesWith(item.target).includes(o))!} // the rhyming option
    case "syllable_clap": // syllable clap
      return { kind: "beats", count: wordOf(item.word)!.syllables.length} // its beats
    case "sound_boxes": // sound boxes
      return { kind: "beats", count: 3} // three sounds in a CVC word
    case "sound_sort": // sound sort
      return { kind: "basket", words: item.words.filter((w) => phonemesOf(w)[item.place] === item.sound)} // the words with the sound
    case "letter_match": // letter match
      return { kind: "pick", word: LETTER_KEYWORD[item.letter]} // the keyword
    case "tile_build": // tile build
      return { kind: "tiles", letters: [...item.word]} // the word's letters
  }
}

describe("Wave B reading kinds", () => { // suite: reading kinds
  it("has all six kinds, unique ids, and range in each", () => { // test: all kinds with unique ids
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length); // no id twice
    const types = new Set(items.map((i) => i.type)); // the kinds present
    expect([...types].sort()).toEqual(["letter_match", "rhyme_pair", "sound_boxes", "sound_sort", "syllable_clap", "tile_build"]); // all six
    for (const t of types) expect(items.filter((i) => i.type === t).length, t).toBeGreaterThanOrEqual(10); // at least ten items a kind
  });

  it("is solvable: every item's key grades correct", () => { // test: every key grades correct
    for (const item of items) expect(gradeReading(item, keyOf(item)), item.id).toBe(true); // the key from the bank works
  });

  it("offers exactly one rhyme, and a same-first-sound distractor that does not rhyme", () => { // test: one rhyme and a non-rhyming distractor
    for (const item of items.filter((i) => i.type === "rhyme_pair")) { // each rhyme item
      if (item.type !== "rhyme_pair") continue; // narrow
      expect(item.options.filter((o) => rhymesWith(item.target).includes(o)), item.id).toHaveLength(1); // one rhyme only
      expect(item.options.some((o) => o[0] === item.target[0] && !rhymesWith(item.target).includes(o)), item.id).toBe(true); // the classic mix-up is offered
    }
  });

  it("grades sounds, not letters, and accepts the basket in any order", () => { // test: sounds graded, basket order free
    const box = items.find((i) => i.type === "sound_boxes")!; // any sound-boxes item
    expect(gradeReading(box, { kind: "beats", count: 4 })).toBe(false); // too many boxes
    const sort = items.find((i) => i.type === "sound_sort")!; // any sound-sort item
    const key = keyOf(sort); // its words
    if (key.kind === "basket") expect(gradeReading(sort, { kind: "basket", words: [...key.words].reverse() })).toBe(true); // order does not matter
  });

  it("only asks a child to build words decodable at that point, never offering both b and d", () => { // test: words are decodable, no b/d pair
    for (const item of items) { // each item
      if (item.type !== "tile_build") continue; // only the build kind shows a word to read
      expect(isDecodable(item.word, item.taught), item.id).toBe(true); // every letter taught
      for (const extra of item.tiles.slice(3)) expect(isDecodable(extra, item.taught), `${item.id} ${extra}`).toBe(true); // distractors are taught letters too
      const extras = item.tiles.slice(3); // the distractor tiles
      const reversal = (extras.includes("b") && item.word.includes("d")) || (extras.includes("d") && item.word.includes("b")); // a distractor that mirrors a letter of the word
      expect(reversal, item.id).toBe(false); // no b/d reversal offered as a distractor ("bed" itself may hold both)
    }
  });
});
