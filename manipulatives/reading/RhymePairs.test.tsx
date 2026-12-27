/**
 * Rhyme Pairs board tests: a rhyme commits a pick gradeReading marks correct, a non-rhyme one it marks wrong,
 * the keyboard alone can answer, every picture button is named by its word, the option order is fixed by the
 * item id and is not always rhyme-first, and the celebration beat takes no input.
 */

import { describe, it, expect, vi } from "vitest"; // the test runner's functions
import { render, screen } from "@testing-library/react"; // renders the board into happy-dom
import userEvent from "@testing-library/user-event"; // drives real pointer and keyboard events
import { type ReadingAnswer, gradeReading, readingItems } from "../../content/readingKinds"; // real items and the grader
import { rhymesWith } from "../../content/wordBank"; // the rhyme families, to find the right option
import RhymePairs from "./RhymePairs"; // the board under test
import { orderById } from "./shared"; // the deterministic order the board uses
import type { RhymePairItem } from "./types"; // the rhyme_pair item type

const ITEMS = readingItems().filter((i): i is RhymePairItem => i.type === "rhyme_pair"); // every real rhyme_pair item
const ITEM = ITEMS[0]; // the first one, played in most tests
const RHYME = ITEM.options.find((o) => rhymesWith(ITEM.target).includes(o)) as string; // the option that rhymes
const MISS = ITEM.options.find((o) => !rhymesWith(ITEM.target).includes(o)) as string; // an option that does not

describe("RhymePairs", () => { // suite: the Rhyme Pairs board
  it("commits the rhyming picture as a pick that gradeReading marks correct", async () => { // test: a rhyming pick grades correct
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<RhymePairs item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: RHYME })); // tap the rhyme
    expect(onAnswer).toHaveBeenCalledWith({ kind: "pick", word: RHYME }); // the pick shape
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // and the grader agrees
  });

  it("commits a non-rhyme as a pick that gradeReading marks wrong", async () => { // test: a non-rhyming pick grades wrong
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<RhymePairs item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: MISS })); // tap a non-rhyme
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(false); // the grader marks it wrong
  });

  it("answers by keyboard alone (Tab to the picture, Enter to pick)", async () => { // test: the keyboard alone can answer
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<RhymePairs item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    const target = screen.getByRole("button", { name: RHYME }); // the rhyme's button
    for (let i = 0; i < 5 && document.activeElement !== target; i += 1) await user.tab(); // tab until it has focus
    expect(target).toHaveFocus(); // the keyboard reached it
    await user.keyboard("{Enter}"); // pick it with Enter
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // a correct pick
  });

  it("names every picture by its word, and the target picture too", () => { // test: every picture button is named by its word
    render(<RhymePairs item={ITEM} onAnswer={vi.fn()} reducedMotion={false} />); // the board
    for (const word of ITEM.options) expect(screen.getByRole("button", { name: word })).toBeInTheDocument(); // each option button is named by its word
    expect(screen.getByRole("img", { name: ITEM.target })).toBeInTheDocument(); // the target picture's alt is its word
  });

  it("orders the options by the item id, and the rhyme is not always first", () => { // test: option order follows the item id
    render(<RhymePairs item={ITEM} onAnswer={vi.fn()} reducedMotion={false} />); // the board
    const shown = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label")); // the options as shown
    expect(shown).toEqual(orderById(ITEM.id, ITEM.options)); // the id's fixed order
    const places = new Set(ITEMS.map((it) => orderById(it.id, it.options).findIndex((o) => rhymesWith(it.target).includes(o)))); // where the rhyme lands per item
    expect(places.size).toBeGreaterThan(1); // the rhyme moves between places across items
  });

  it("takes no input while celebrating, and stays still in calm mode", async () => { // test: no input while celebrating, no wiggle in calm mode
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<RhymePairs item={ITEM} onAnswer={onAnswer} reducedMotion={false} calmMode celebrating />); // celebrating, calm
    const button = screen.getByRole("button", { name: RHYME }); // the rhyme's button
    expect(button).toBeDisabled(); // not tappable
    await user.click(button); // try anyway
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
    expect(button).not.toHaveAttribute("data-wiggle"); // no wiggle in calm mode
  });
});
