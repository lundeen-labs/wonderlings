/**
 * Sound Boxes board tests: one counter per sound commits a count gradeReading marks correct, a wrong count is
 * marked wrong, a filled box gives its counter back, five boxes always show (the row never gives the count
 * away), the keyboard alone can answer, Done on an untouched board commits nothing, and the celebration beat
 * takes no input.
 */

import { describe, it, expect, vi } from "vitest"; // the test runner's functions
import { render, screen } from "@testing-library/react"; // renders the board into happy-dom
import userEvent from "@testing-library/user-event"; // drives real pointer and keyboard events
import { type ReadingAnswer, gradeReading, readingItems } from "../../content/readingKinds"; // real items and the grader
import { phonemesOf } from "../../content/wordBank"; // each word's sounds
import SoundBoxes, { BOX_COUNT } from "./SoundBoxes"; // the board under test and its box count
import type { SoundBoxItem } from "./types"; // the sound_boxes item type

const ITEM = readingItems().find((i): i is SoundBoxItem => i.type === "sound_boxes") as SoundBoxItem; // the first real sound_boxes item
const SOUNDS = phonemesOf(ITEM.word).length; // its sound count (three)

describe("SoundBoxes", () => { // Sound Boxes board tests
  it("commits one counter per sound, which gradeReading marks correct", async () => { // one counter per sound commits and grades correct
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SoundBoxes item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (let i = 0; i < SOUNDS; i += 1) await user.click(screen.getByTestId("sound-box-tray")); // push one counter per sound
    expect(screen.getByTestId("sound-box-live")).toHaveTextContent(`${SOUNDS} counters in the boxes`); // announced politely
    await user.click(screen.getByRole("button", { name: "Done" })); // commit
    expect(onAnswer).toHaveBeenCalledWith({ kind: "beats", count: SOUNDS }); // the beats shape
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // and the grader agrees
  });

  it("gives a counter back from a filled box, and a wrong count is marked wrong", async () => { // a counter can be taken back, and a wrong count is wrong
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SoundBoxes item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: "Box 1, empty" })); // an empty box takes the next counter
    await user.click(screen.getByTestId("sound-box-tray")); // a second counter
    expect(screen.getByTestId("sound-box-1")).toHaveAttribute("data-filled", "true"); // it went into box 2
    await user.click(screen.getByRole("button", { name: "Box 1, counter in it. Tap to take it back" })); // take box 1's back
    expect(screen.getByTestId("sound-box-0")).toHaveAttribute("data-filled", "false"); // box 1 is empty again
    await user.click(screen.getByRole("button", { name: "Done" })); // commit one counter
    expect(onAnswer).toHaveBeenCalledWith({ kind: "beats", count: 1 }); // one, not three
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(false); // the grader marks it wrong
  });

  it("always shows five boxes and stops when they are full", async () => { // five boxes always show and fill up
    const user = userEvent.setup(); // a user driving the board
    render(<SoundBoxes item={ITEM} onAnswer={vi.fn()} reducedMotion={false} />); // the board
    expect(screen.getAllByRole("button", { name: /^Box \d/ })).toHaveLength(BOX_COUNT); // five boxes, whatever the word
    for (let i = 0; i < BOX_COUNT + 1; i += 1) await user.click(screen.getByTestId("sound-box-tray")); // one push too many
    expect(screen.getByTestId("sound-box-live")).toHaveTextContent("All boxes are full"); // says why nothing moved
  });

  it("answers by keyboard alone (Enter on the tray, Space on Done)", async () => { // keyboard alone answers the board
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<SoundBoxes item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    const tray = screen.getByTestId("sound-box-tray"); // the counter tray
    for (let i = 0; i < 10 && document.activeElement !== tray; i += 1) await user.tab(); // tab to it
    for (let i = 0; i < SOUNDS; i += 1) await user.keyboard("{Enter}"); // one Enter per sound
    await user.tab(); // Done follows the tray
    expect(screen.getByRole("button", { name: "Done" })).toHaveFocus(); // the keyboard reached Done
    await user.keyboard(" "); // commit with Space
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // a correct count
  });

  it("does nothing on Done when no counter has moved, and names the picture", async () => { // Done does nothing before any counter moves, and the picture is named
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<SoundBoxes item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    expect(screen.getByRole("img", { name: ITEM.word })).toBeInTheDocument(); // the picture's alt is its word
    await user.click(screen.getByRole("button", { name: "Done" })); // Done on an untouched board
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
    expect(screen.getByTestId("sound-box-live")).toHaveTextContent("Push a counter first"); // a reminder instead
  });

  it("takes no input while celebrating, and stays still in calm mode", async () => { // no input while celebrating, and still in calm mode
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<SoundBoxes item={ITEM} onAnswer={onAnswer} reducedMotion={false} calmMode celebrating />); // celebrating, calm
    expect(screen.getByTestId("sound-box-tray")).not.toHaveAttribute("data-wiggle"); // no wiggle in calm mode
    await user.click(screen.getByTestId("sound-box-tray")); // try the tray
    await user.click(screen.getByRole("button", { name: "Done" })); // and Done
    expect(screen.getByTestId("sound-box-0")).toHaveAttribute("data-filled", "false"); // nothing moved
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
  });
});
