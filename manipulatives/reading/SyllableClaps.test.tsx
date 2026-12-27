/**
 * Syllable Claps board tests: tapping the drum once per beat commits a count gradeReading marks correct, a
 * wrong count is marked wrong, Undo takes a beat back, the keyboard alone can answer, Done on an untouched
 * board commits nothing, the beat marks are numbered and announced, and the celebration beat takes no input.
 */

import { describe, it, expect, vi } from "vitest"; // the test runner's functions
import { render, screen } from "@testing-library/react"; // renders the board into happy-dom
import userEvent from "@testing-library/user-event"; // drives real pointer and keyboard events
import { type ReadingAnswer, gradeReading, readingItems } from "../../content/readingKinds"; // real items and the grader
import { wordOf } from "../../content/wordBank"; // the word bank, for each word's beats
import SyllableClaps from "./SyllableClaps"; // the board under test
import type { SyllableClapItem } from "./types"; // the syllable_clap item type

const ITEMS = readingItems().filter((i): i is SyllableClapItem => i.type === "syllable_clap"); // every real syllable_clap item
const ITEM = ITEMS.find((i) => (wordOf(i.word)?.syllables.length ?? 0) === 3) as SyllableClapItem; // a three-beat word (banana)
const BEATS = wordOf(ITEM.word)?.syllables.length ?? 0; // its beat count

describe("SyllableClaps", () => { // suite: SyllableClaps board
  it("commits one beat per drum tap, which gradeReading marks correct", async () => { // test: taps commit a correct count
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SyllableClaps item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (let i = 0; i < BEATS; i += 1) await user.click(screen.getByTestId("clap-drum")); // one tap per beat
    expect(screen.getAllByTestId("beat-mark")).toHaveLength(BEATS); // one mark per tap
    expect(screen.getByTestId("clap-live")).toHaveTextContent(`${BEATS} beats`); // announced politely
    await user.click(screen.getByRole("button", { name: "Done" })); // commit
    expect(onAnswer).toHaveBeenCalledWith({ kind: "beats", count: BEATS }); // the beats shape
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // and the grader agrees
  });

  it("commits a wrong count that gradeReading marks wrong, and Undo takes a beat back", async () => { // test: wrong count and Undo
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SyllableClaps item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (let i = 0; i < BEATS + 2; i += 1) await user.click(screen.getByTestId("clap-drum")); // two taps too many
    await user.click(screen.getByRole("button", { name: "Undo one beat" })); // take one back
    expect(screen.getAllByTestId("beat-mark")).toHaveLength(BEATS + 1); // one fewer mark
    await user.click(screen.getByRole("button", { name: "Done" })); // commit the wrong count
    expect(onAnswer).toHaveBeenCalledWith({ kind: "beats", count: BEATS + 1 }); // still one too many
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(false); // the grader marks it wrong
  });

  it("answers by keyboard alone (Space on the drum, Enter on Done)", async () => { // test: keyboard-only play
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SyllableClaps item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.tab(); // focus the drum, the first control
    expect(screen.getByTestId("clap-drum")).toHaveFocus(); // the keyboard reached it
    for (let i = 0; i < BEATS; i += 1) await user.keyboard(" "); // one Space per beat
    const done = screen.getByRole("button", { name: "Done" }); // the commit button
    for (let i = 0; i < 5 && document.activeElement !== done; i += 1) await user.tab(); // tab to Done
    await user.keyboard("{Enter}"); // commit
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // a correct count
  });

  it("does nothing on Done when the drum was never tapped", async () => { // test: Done before any tap does nothing
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<SyllableClaps item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: "Done" })); // Done on an untouched board
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
    expect(screen.getByTestId("clap-live")).toHaveTextContent("Tap the drum first"); // a reminder instead
  });

  it("names the drum and the picture, and numbers each beat mark", async () => { // test: accessible names and beat numbering
    const user = userEvent.setup(); // a user driving the board
    render(<SyllableClaps item={ITEM} onAnswer={vi.fn()} reducedMotion />); // the board, reduced motion
    expect(screen.getByRole("img", { name: ITEM.word })).toBeInTheDocument(); // the picture's alt is its word
    await user.click(screen.getByRole("button", { name: `Drum. Tap once for each beat of ${ITEM.word}` })); // the drum is named
    await user.click(screen.getByTestId("clap-drum")); // a second beat
    expect(screen.getByRole("list", { name: "2 beats" })).toHaveTextContent(/^1\s*2$/); // the marks read 1, 2
    expect(screen.getByTestId("beat-marks").querySelector(".jg-pop")).toBeNull(); // no pop under reduced motion
  });

  it("takes no input while celebrating", async () => { // test: no input while celebrating
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<SyllableClaps item={ITEM} onAnswer={onAnswer} reducedMotion={false} celebrating />); // celebrating
    await user.click(screen.getByTestId("clap-drum")); // try the drum
    await user.click(screen.getByRole("button", { name: "Done" })); // and Done
    expect(screen.queryAllByTestId("beat-mark")).toHaveLength(0); // no beat was added
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
  });
});
