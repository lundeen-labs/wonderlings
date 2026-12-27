/**
 * Tile Builder board tests: placing the word's tiles in order commits letters gradeReading marks correct, a
 * wrong order is marked wrong, a filled slot sends its tile back, the keyboard alone can build (focus moves on
 * to the next tile), Done does nothing until all three slots are filled, the tray never spells the word at its
 * front, and the celebration beat takes no input.
 */

import { describe, it, expect, vi } from "vitest"; // the test runner's functions
import { render, screen } from "@testing-library/react"; // renders the board into happy-dom
import userEvent from "@testing-library/user-event"; // drives real pointer and keyboard events
import { type ReadingAnswer, gradeReading, readingItems } from "../../content/readingKinds"; // real items and the grader
import TileBuilder, { trayOrder } from "./TileBuilder"; // the board under test and its tray order
import type { TileBuildItem } from "./types"; // the tile_build item type

const ITEMS = readingItems().filter((i): i is TileBuildItem => i.type === "tile_build"); // every real tile_build item
const ITEM = ITEMS[0]; // the first one in teaching order
const LETTERS = [...ITEM.word]; // the word's letters, in order

describe("TileBuilder", () => { // suite: tile builder
  it("commits the tiles in order, which gradeReading marks correct", async () => { // test: ordered tiles grade correct
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<TileBuilder item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (const letter of LETTERS) await user.click(screen.getByRole("button", { name: letter })); // place each letter in turn
    expect(screen.getByTestId("tile-live")).toHaveTextContent(`${LETTERS[2]} in slot 3`); // announced politely
    await user.click(screen.getByRole("button", { name: "Done" })); // commit
    expect(onAnswer).toHaveBeenCalledWith({ kind: "tiles", letters: LETTERS }); // the tiles shape
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // and the grader agrees
  });

  it("sends a slot's tile back, and a wrong word is marked wrong", async () => { // test: slot sends tile back, wrong word is wrong
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<TileBuilder item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    const extra = ITEM.tiles[3]; // a distractor letter
    await user.click(screen.getByRole("button", { name: extra })); // the distractor into slot 1
    await user.click(screen.getByRole("button", { name: `Slot 1, ${extra}. Tap to send it back` })); // send it back
    expect(screen.getByTestId("tile-slot-0")).toHaveAttribute("data-letter", ""); // slot 1 is empty again
    expect(screen.getByRole("button", { name: extra })).toBeInTheDocument(); // the tile is back in the tray
    for (const letter of [LETTERS[2], LETTERS[1], LETTERS[0]]) await user.click(screen.getByRole("button", { name: letter })); // the word backwards
    await user.click(screen.getByRole("button", { name: "Done" })); // commit
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(false); // the grader marks it wrong
  });

  it("builds by keyboard alone, with focus moving on to the next tile and then to Done", async () => { // test: keyboard-only build
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn<(a: ReadingAnswer) => void>(); // records the commit
    render(<TileBuilder item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    for (const letter of LETTERS) { // each letter in order
      const tile = screen.getByRole("button", { name: letter }); // its tile in the tray
      for (let i = 0; i < 12 && document.activeElement !== tile; i += 1) await user.tab(); // tab to it (wrapping round if it is behind)
      await user.keyboard("{Enter}"); // place it
    }
    expect(screen.getByRole("button", { name: "Done" })).toHaveFocus(); // focus went to Done once the slots were full
    await user.keyboard("{Enter}"); // commit
    expect(gradeReading(ITEM, onAnswer.mock.calls[0][0])).toBe(true); // a correct word
  });

  it("does nothing on Done until all three slots are filled", async () => { // test: Done waits for all slots
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<TileBuilder item={ITEM} onAnswer={onAnswer} reducedMotion={false} />); // the board
    await user.click(screen.getByRole("button", { name: "Done" })); // Done on an untouched board
    await user.click(screen.getByRole("button", { name: LETTERS[0] })); // one tile placed
    await user.click(screen.getByRole("button", { name: "Done" })); // Done with two slots empty
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
    expect(screen.getByTestId("tile-live")).toHaveTextContent("Fill all three slots first"); // a reminder instead
  });

  it("names the picture, every slot and every tile, and never spells the word at the tray's front", () => { // test: names and tray order
    render(<TileBuilder item={ITEM} onAnswer={vi.fn()} reducedMotion />); // the board, reduced motion
    expect(screen.getByRole("img", { name: ITEM.word })).toBeInTheDocument(); // the picture's alt is its word
    for (let i = 1; i <= 3; i += 1) expect(screen.getByRole("button", { name: `Slot ${i}, empty` })).toBeInTheDocument(); // three named slots
    for (const letter of ITEM.tiles) expect(screen.getByRole("button", { name: letter })).toBeInTheDocument(); // each tile is named by its letter
    expect(screen.getByRole("button", { name: ITEM.tiles[0] })).not.toHaveAttribute("data-wiggle"); // no wiggle under reduced motion
    for (const it of ITEMS) expect(trayOrder(it).slice(0, 3).map((i) => it.tiles[i]).join(""), it.id).not.toBe(it.word); // no tray starts with its word
  });

  it("takes no input while celebrating", async () => { // test: no input while celebrating
    const user = userEvent.setup(); // a user driving the board
    const onAnswer = vi.fn(); // records any commit
    render(<TileBuilder item={ITEM} onAnswer={onAnswer} reducedMotion={false} celebrating />); // celebrating
    await user.click(screen.getByRole("button", { name: LETTERS[0] })); // try a tile
    expect(screen.getByTestId("tile-slot-0")).toHaveAttribute("data-letter", ""); // it did not move
    await user.click(screen.getByRole("button", { name: "Done" })); // and Done
    expect(onAnswer).not.toHaveBeenCalled(); // nothing committed
  });
});
