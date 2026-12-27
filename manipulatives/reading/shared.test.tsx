/**
 * Shared reading-board pieces: the id-driven order is a fixed permutation (same id, same order; the input is
 * untouched), the picture path comes from the word bank under the base path, and the board map covers every
 * reading kind with its own board.
 */

import { describe, it, expect } from "vitest"; // the test runner's functions
import { readingItems } from "../../content/readingKinds"; // real items, for the map's coverage
import { READING_BOARDS, readingBoardFor } from "./index"; // the type-to-board map and its lookup
import { hashId, orderById, pictureSrc } from "./shared"; // the helpers under test

describe("reading board helpers", () => { // suite: reading board helpers
  it("orders a list the same way every time for one id, without changing the input", () => { // test: stable order per id, input unchanged
    const list = ["cat", "hat", "map"]; // a real rhyme_pair option list
    const first = orderById("rhyme_pair:bat", list); // one ordering
    expect(orderById("rhyme_pair:bat", list)).toEqual(first); // the same id gives the same order
    expect([...first].sort()).toEqual([...list].sort()); // a permutation: nothing lost or added
    expect(list).toEqual(["cat", "hat", "map"]); // the input is untouched
    expect(hashId("a")).not.toBe(hashId("b")); // different ids hash apart
  });

  it("finds a word's picture under the app's base path", () => { // test: picture path uses the base path
    expect(pictureSrc("cat")).toBe(`${import.meta.env.BASE_URL}sprites/words/cat.webp`); // a bank word's picture
    expect(pictureSrc("igloo")).toBe(`${import.meta.env.BASE_URL}sprites/words/igloo.webp`); // a letter keyword's picture
  });

  it("maps every reading item type to a board", () => { // test: every item type has a board
    const types = new Set(readingItems().map((i) => i.type)); // every kind the content makes
    for (const type of types) expect(READING_BOARDS[type], type).toBeTypeOf("function"); // each has a board component
    expect(new Set(Object.values(READING_BOARDS)).size).toBe(6); // six distinct boards
    for (const item of readingItems()) expect(readingBoardFor(item)).toBe(READING_BOARDS[item.type]); // the lookup picks the item's own board
  });
});
