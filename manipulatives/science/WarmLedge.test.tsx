import { describe, it, expect, vi } from "vitest"; // the test runner
import { render, screen } from "@testing-library/react"; // render and query the board
import userEvent from "@testing-library/user-event"; // real pointer and keyboard input
import WarmLedge from "./WarmLedge"; // the board under test
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer } from "../../content/scienceKinds"; // real items and the grader
import { GROUND_CELLS, cellWarmth, shadedCells } from "../../scenes/sim/physics"; // the shade and warmth tables
import type { ItemOf } from "./types"; // item narrowing

const items = scienceItems().filter((i): i is ItemOf<"sun_shade"> => i.type === "sun_shade"); // every real Warm Ledge item

/** Press Tab until `el` has focus (keyboard only), failing if it is never reached. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await user.tab(); // walk the tab order
  expect(document.activeElement).toBe(el); // it is reachable by keyboard
}

/** The answer key's canopy place for an item. */
function workedAt(item: ItemOf<"sun_shade">): number {
  const worked = workedAnswer(item); // the answer key's setup
  if (worked.kind !== "canopy") throw new Error("wrong worked kind"); // narrow
  return worked.at; // the canopy's first spot
}

/** Every spot's shown warmth matches `cellWarmth` for the canopy where it stands now. */
function expectWarmthFromTable(item: ItemOf<"sun_shade">) {
  const at = Number(screen.getByTestId("canopy").getAttribute("data-at")); // where the canopy stands
  const shade = shadedCells(at, item.width, item.sunFrom); // the table's shade
  for (let spot = 0; spot < GROUND_CELLS; spot++) { // each ground spot
    const el = screen.getByTestId(`spot-${spot}`); // the spot on screen
    const warmth = cellWarmth(spot, shade); // the table's word
    expect(el).toHaveAttribute("data-warmth", warmth); // drawn from the table
    expect(el).toHaveTextContent(warmth); // with the word itself, not colour alone
  }
}

describe("WarmLedge (sun_shade)", () => { // suite: the Warm Ledge board
  it("has items to test", () => { // test: items exist
    expect(items.length).toBeGreaterThan(0); // the generator yields this kind
  });

  it.each(items.map((i) => [i.id, i] as const))("the worked setup of %s is reached with the move buttons and graded correct", async (_id, item) => { // test per item: move buttons reach the worked setup, graded correct
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    render(<WarmLedge item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    expect(screen.getByTestId("sun")).toHaveAttribute("data-side", item.sunFrom); // the sun on its side
    const target = workedAt(item); // the key
    const start = Number(screen.getByTestId("canopy").getAttribute("data-at")); // where it starts
    const button = screen.getByRole("button", { name: target < start ? "Move the canopy left" : "Move the canopy right" }); // the way to go
    for (let i = 0; i < Math.abs(target - start); i++) await user.click(button); // step there
    expect(screen.getByTestId("canopy")).toHaveAttribute("data-at", String(target)); // arrived
    expectWarmthFromTable(item); // every spot reads from the table
    for (const p of item.picnic) expect(screen.getByTestId(`spot-${p}`)).toHaveAttribute("data-warmth", "cooler"); // the picnic is cooler
    await user.click(screen.getByTestId("warm-ledge-done")); // commit
    expect(onAnswer).toHaveBeenCalledWith({ kind: "canopy", at: target }); // the place is committed
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // and graded correct
  });

  it("the starting place leaves the picnic warmer, and committing it is graded wrong", async () => { // test: the start place is graded wrong
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[0]; // any item
    render(<WarmLedge item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    expectWarmthFromTable(item); // every spot reads from the table
    await user.click(screen.getByTestId("warm-ledge-done")); // commit without moving
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(false); // the picnic is not shaded
  });

  it("the keyboard-only path moves the canopy with the arrow keys and commits", async () => { // test: the keyboard-only path
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[items.length - 1]; // sun on the right
    render(<WarmLedge item={item} onAnswer={onAnswer} reducedMotion={false} />); // draw the board
    const canopy = screen.getByTestId("canopy"); // the canopy control
    await tabTo(user, canopy); // reach it by Tab
    const target = workedAt(item); // the key
    const start = Number(canopy.getAttribute("data-at")); // where it starts
    for (let i = 0; i < Math.abs(target - start); i++) await user.keyboard(target < start ? "{ArrowLeft}" : "{ArrowRight}"); // step there by keys
    expect(canopy).toHaveAttribute("data-at", String(target)); // arrived
    expect(screen.getByTestId("science-live")).toHaveTextContent(/Canopy moved (left|right), the picnic is cooler\./); // announced
    await tabTo(user, screen.getByTestId("warm-ledge-done")); // reach Done
    await user.keyboard("{Enter}"); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // a correct commit
  });

  it("the canopy stops at the edge of its track and says so", async () => { // test: the canopy stops at the track edge
    const user = userEvent.setup(); // pointer input
    const item = items[0]; // any item
    render(<WarmLedge item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    const left = screen.getByRole("button", { name: "Move the canopy left" }); // the left button
    for (let i = 0; i < GROUND_CELLS + 2; i++) await user.click(left); // push past the edge
    expect(screen.getByTestId("canopy")).toHaveAttribute("data-at", "-1"); // held at the track's left end
    expect(screen.getByTestId("science-live")).toHaveTextContent("The canopy cannot go farther left."); // and said
  });

  it("controls, the sun, the canopy and the picnic have accessible names", () => { // test: accessible names
    const item = items[0]; // any item
    render(<WarmLedge item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    expect(screen.getByRole("button", { name: "Move the canopy left" })).toBeInTheDocument(); // left control
    expect(screen.getByRole("button", { name: "Move the canopy right" })).toBeInTheDocument(); // right control
    expect(screen.getByRole("button", { name: /^Canopy\./ })).toBeInTheDocument(); // the canopy itself
    expect(screen.getByRole("img", { name: `The sun, on the ${item.sunFrom}` })).toBeInTheDocument(); // the sun
    expect(screen.getAllByAltText("picnic")).toHaveLength(item.picnic.length); // one picnic picture per picnic spot
    expect(screen.getByAltText("canopy")).toBeInTheDocument(); // the canopy picture has alt text
    expect(screen.getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // the polite live region
  });

  it("shows no temperature number or degree sign anywhere, only warmer and cooler", async () => { // test: no temperature numbers or degrees
    const user = userEvent.setup(); // pointer input
    const { container } = render(<WarmLedge item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    await user.click(screen.getByRole("button", { name: "Move the canopy right" })); // one move, so the caption is filled
    expect(container.textContent).not.toMatch(/°|degree|\d/i); // no numbers or degrees in any text
    for (const el of container.querySelectorAll("[aria-label]")) expect(el.getAttribute("aria-label")).not.toMatch(/°|degree|\d/i); // nor in any spoken label
    expect(container.textContent).toMatch(/warmer/); // the words that are used instead
  });

  it("celebrating disables every control", async () => { // test: celebrating disables every control
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn(); // captures any commit
    render(<WarmLedge item={items[0]} onAnswer={onAnswer} reducedMotion celebrating />); // draw it mid-celebration
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled(); // nothing can be pressed
    const before = screen.getByTestId("canopy").getAttribute("data-at"); // where it stands
    await user.click(screen.getByRole("button", { name: "Move the canopy right" })); // try to move
    expect(screen.getByTestId("canopy")).toHaveAttribute("data-at", before as string); // it did not
    expect(onAnswer).not.toHaveBeenCalled(); // no commit
  });
});
