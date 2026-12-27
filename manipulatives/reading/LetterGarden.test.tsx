/**
 * Letter Garden board tests: the keyword picture commits a pick gradeReading marks correct, another keyword is
 * marked wrong, the keyboard alone can answer, the letter shows in both cases with one clear name, every
 * picture button is named by its word, the keyword is not always first, and the celebration beat takes no input.
 */

import { describe, it, expect, vi } from "vitest"; // the test runner's functions
import { render, screen, within } from "@testing-library/react"; // renders the board into happy-dom
import userEvent from "@testing-library/user-event"; // drives real pointer and keyboard events
import { type ReadingAnswer, gradeReading, readingItems } from "../../content/readingKinds"; // real items and the grader
import { LETTER_KEYWORD } from "../../content/wordBank"; // each letter's keyword picture
import LetterGarden from "./LetterGarden"; // the board under test
import { orderById } from "./shared"; // the deterministic order the board uses
import type { LetterMatchItem } from "./types"; // the letter_match item type

const ITEMS = readingItems().filter((i): i is LetterMatchItem => i.type === "letter_match"); // every real letter_match item
const ITEM = ITEMS[0]; // the first one (the letter s)
const KEYWORD = LETTER_KEYWORD[ITEM.letter]; // its keyword picture
const OTHER = ITEM.options.find((o) => o !== KEYWORD) as string; // another letter's keyword

describe("LetterGarden", () => { // the Letter Garden board
  // a right pick is marked correct
  it("commits the keyword picture as a pick that gradeReading marks correct", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<LetterGarden item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: KEYWORD })); // tap the keyword
    expect(onAnswer).toHaveBeenCalledWith({ kind: "pick", word: KEYWORD }); // the pick shape
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // and the grader agrees
  });

  // a wrong pick is marked wrong
  it("commits another letter's keyword as a pick that gradeReading marks wrong", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<LetterGarden item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: OTHER })); // tap the wrong keyword
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(false); // the grader marks it wrong
  });

  // works by keyboard alone
  it("answers by keyboard alone (Tab to the picture, Space to pick)", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<LetterGarden item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    const target = screen.getByRole("button", { name: KEYWORD }); // the keyword's button
    for (let i = 0; i < 5 && document.activeElement !== target; i += 1) await user.tab(); // tab until it has focus
    expect(target).toHaveFocus(); // the keyboard reached it
    await user.keyboard(" "); // pick it with Space
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // a correct pick
  });

  // upper and lower case with one name, and every picture named
  it("shows the letter in upper and lower case with one name, and names every picture", () => {
    render(<LetterGarden item={ITEM} onAnswer={vi.fn()} reducedMotion={false} />); // the board
    const letter = screen.getByTestId("garden-letter"); // the big letter
    expect(within(letter).getByText(ITEM.letter.toUpperCase())).toBeInTheDocument(); // the capital letter
    expect(within(letter).getByText(ITEM.letter)).toBeInTheDocument(); // the small letter
    expect(within(letter).getByText(`The letter ${ITEM.letter}`)).toBeInTheDocument(); // the one spoken name
    for (const word of ITEM.options) { // each keyword option
      expect(screen.getByRole("button", { name: word })).toBeInTheDocument(); // the button's name is the word
      expect(screen.getByRole("img", { name: word })).toBeInTheDocument(); // the picture's alt is the word
    }
  });

  // option order follows the item id
  it("orders the options by the item id, and the keyword is not always first", () => {
    const places = new Set(ITEMS.map((it) => orderById(it.id, it.options).indexOf(LETTER_KEYWORD[it.letter]))); // where the keyword lands per item
    expect(places.size).toBeGreaterThan(1); // it moves between places across letters
  });

  // no input while celebrating
  it("takes no input while celebrating", async () => {
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<LetterGarden item={ITEM} onAnswer={onAnswer} reducedMotion celebrating />); // celebrating
    const button = screen.getByRole("button", { name: KEYWORD }); // the keyword's button
    expect(button).toBeDisabled(); // not tappable
    await user.click(button); // try anyway
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
  });
});
