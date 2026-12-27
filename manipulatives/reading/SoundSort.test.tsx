/**
 * Sound Sort board tests: basketing exactly the words with the sound commits a basket gradeReading marks
 * correct, a wrong basket is marked wrong, a card can be taken back out, the keyboard alone can sort (focus
 * follows the moved card), Done on an untouched board commits nothing, and the celebration beat takes no input.
 */

import { describe, it, expect, vi } from "vitest"; // the test runner's functions
import { render, screen, within } from "@testing-library/react"; // renders the board into happy-dom
import userEvent from "@testing-library/user-event"; // drives real pointer and keyboard events
import { type ReadingAnswer, gradeReading, readingItems } from "../../content/readingKinds"; // real items and the grader
import { phonemesOf } from "../../content/wordBank"; // each word's sounds, to find the right cards
import SoundSort from "./SoundSort"; // the board under test
import type { SoundSortItem } from "./types"; // the sound_sort item type

const ITEM = readingItems().find((i): i is SoundSortItem => i.type === "sound_sort") as SoundSortItem; // the first real sound_sort item
const HAVE = ITEM.words.filter((w) => phonemesOf(w)[ITEM.place] === ITEM.sound); // the words with the sound there
const LACK = ITEM.words.filter((w) => phonemesOf(w)[ITEM.place] !== ITEM.sound); // the words without it

describe("SoundSort", () => { // the Sound Sort board
  // the right basket is marked correct
  it("commits the basket of words with the sound, which gradeReading marks correct", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SoundSort item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (const word of HAVE) await user.click(screen.getByRole("button", { name: word })); // basket each right card
    expect(screen.getByTestId("sort-live")).toHaveTextContent(`${HAVE[1]} in the basket`); // announced politely
    for (const word of HAVE) expect(within(screen.getByTestId("sort-basket")).getByRole("button", { name: word })).toBeInTheDocument(); // they sit in the basket
    await user.click(screen.getByRole("button", { name: "Done" })); // commit
    expect(onAnswer.mock.calls[0][0]).toEqual({ kind: "basket", words: HAVE }); // the basket shape
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // and the grader agrees
  });

  // a wrong basket is marked wrong and a card can return
  it("commits a wrong basket that gradeReading marks wrong, and a card can come back out", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SoundSort item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: HAVE[0] })); // one right card in
    await user.click(screen.getByRole("button", { name: LACK[0] })); // one wrong card in
    await user.click(screen.getByRole("button", { name: HAVE[0] })); // the right card back out
    expect(screen.getByTestId("sort-live")).toHaveTextContent(`${HAVE[0]} out of the basket`); // announced politely
    expect(within(screen.getByTestId("sort-shelf")).getByRole("button", { name: HAVE[0] })).toBeInTheDocument(); // back on the shelf
    await user.click(screen.getByRole("button", { name: "Done" })); // commit
    expect(onAnswer.mock.calls[0][0]).toEqual({ kind: "basket", words: [LACK[0]] }); // only the wrong card
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(false); // the grader marks it wrong
  });

  // works by keyboard alone, focus following the card
  it("sorts by keyboard alone, with focus following each moved card", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SoundSort item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (const word of HAVE) { // each right card in turn
      const card = screen.getByRole("button", { name: word }); // its button on the shelf
      for (let i = 0; i < 10 && document.activeElement !== card; i += 1) await user.tab(); // tab to it (wrapping round if it is behind)
      await user.keyboard("{Enter}"); // put it in the basket
      expect(screen.getByRole("button", { name: word })).toHaveFocus(); // focus stayed on the card in its new place
    }
    const done = screen.getByRole("button", { name: "Done" }); // the commit button
    for (let i = 0; i < 10 && document.activeElement !== done; i += 1) await user.tab(); // tab to Done
    await user.keyboard(" "); // commit with Space
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // a correct basket
  });

  // Done with no moved card does nothing
  it("does nothing on Done when no card has moved", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<SoundSort item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: "Done" })); // Done on an untouched board
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
    expect(screen.getByTestId("sort-live")).toHaveTextContent("Put pictures in the basket first"); // a reminder instead
  });

  // cards and pictures are named
  it("names every card by its word and every picture by its alt text", () => {
    render(<SoundSort item={ITEM} onAnswer={vi.fn()} reducedMotion={false} />); // the board
    for (const word of ITEM.words) { // each of the four words
      expect(screen.getByRole("button", { name: word })).toBeInTheDocument(); // the card's name is the word
      expect(screen.getByRole("img", { name: word })).toBeInTheDocument(); // the picture's alt is the word
    }
    expect(screen.getByRole("group", { name: "Basket" })).toBeInTheDocument(); // the basket is a named group
  });

  // no input while celebrating, still under reduced motion
  it("takes no input while celebrating, and stays still under reduced motion", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<SoundSort item={ITEM} onAnswer={onAnswer} reducedMotion celebrating />); // celebrating, reduced motion
    const card = screen.getByRole("button", { name: HAVE[0] }); // a card
    expect(card).toBeDisabled(); // not tappable
    expect(card).not.toHaveAttribute("data-wiggle"); // no wiggle under reduced motion
    await user.click(card); // try anyway
    await user.click(screen.getByRole("button", { name: "Done" })); // and Done
    expect(card).toHaveAttribute("data-in-basket", "false"); // the card did not move
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
  });
});
