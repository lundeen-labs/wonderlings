import { describe, it, expect, vi } from "vitest"; // the test runner
import { render, screen } from "@testing-library/react"; // render and query the board
import userEvent from "@testing-library/user-event"; // real pointer and keyboard input
import NeedsGarden from "./NeedsGarden"; // the board under test
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer } from "../../content/scienceKinds"; // real items and the grader
import { NEEDS, PROVISIONS } from "../../content/scienceTables"; // the needs table
import type { ItemOf } from "./types"; // item narrowing

const items = scienceItems().filter((i): i is ItemOf<"needs_provider"> => i.type === "needs_provider"); // every real Needs Garden item

/** Press Tab until `el` has focus (keyboard only), failing if it is never reached. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await user.tab(); // walk the tab order
  expect(document.activeElement).toBe(el); // it is reachable by keyboard
}

describe("NeedsGarden (needs_provider)", () => { // the Needs Garden board
  it("has items to test", () => { // there are real items to test
    expect(items.length).toBeGreaterThan(0); // the generator yields this kind
  });

  it.each(items.map((i) => [i.id, i] as const))("the worked setup of %s is reached by tapping and graded correct", async (_id, item) => { // the worked setup of each item is tapped and graded correct
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    render(<NeedsGarden item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    const worked = workedAnswer(item); // the answer key's setup
    if (worked.kind !== "given") throw new Error("wrong worked kind"); // narrow
    for (const p of worked.items) await user.click(screen.getByRole("button", { name: p })); // give each need
    expect(screen.getByTestId("organism")).toHaveAttribute("data-mood", "thriving"); // the table says it thrives
    expect(screen.getByTestId("mood-word")).toHaveTextContent("thriving"); // and the word says so
    await user.click(screen.getByTestId("needs-garden-done")); // commit
    expect(onAnswer).toHaveBeenCalledTimes(1); // one commit
    const answer = onAnswer.mock.calls[0][0]; // what was emitted
    expect(answer).toEqual({ kind: "given", items: PROVISIONS.filter((p) => NEEDS[item.organism].includes(p)) }); // exactly its needs, tray order
    expect(gradeScience(item, answer)).toBe(true); // and the grader agrees
  });

  it("a wrong setup (a need plus a toy) droops and is graded wrong", async () => { // a need plus a toy droops and grades wrong
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[0]; // the first living thing
    render(<NeedsGarden item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    for (const p of NEEDS[item.organism]) await user.click(screen.getByRole("button", { name: p })); // every need
    await user.click(screen.getByRole("button", { name: "toy" })); // and a distractor
    expect(screen.getByTestId("organism")).toHaveAttribute("data-mood", "drooping"); // droops, never dies
    expect(screen.getByRole("button", { name: "toy" })).toHaveAttribute("aria-pressed", "true"); // the toggle shows it was given
    await user.click(screen.getByTestId("needs-garden-done")); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(false); // not exactly its needs
  });

  it("a second tap takes a provision back", async () => { // a second tap takes a provision back
    const user = userEvent.setup(); // pointer input
    render(<NeedsGarden item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    const water = screen.getByRole("button", { name: "water" }); // one provision
    await user.click(water); // give it
    expect(water).toHaveAttribute("aria-pressed", "true"); // given
    await user.click(water); // take it back
    expect(water).toHaveAttribute("aria-pressed", "false"); // not given
    expect(screen.getByTestId("science-live")).toHaveTextContent(/Took back water/); // and it was announced
  });

  it("the keyboard-only path gives the needs and commits", async () => { // the keyboard alone gives the needs and commits
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[items.length - 1]; // an animal
    render(<NeedsGarden item={item} onAnswer={onAnswer} reducedMotion={false} />); // draw the board
    for (const p of NEEDS[item.organism]) { // each need of the organism
      await tabTo(user, screen.getByRole("button", { name: p })); // reach it by Tab
      await user.keyboard("{Enter}"); // and press it
    }
    await tabTo(user, screen.getByTestId("needs-garden-done")); // reach Done
    await user.keyboard(" "); // Space presses it
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // a correct commit
  });

  it("every provision and the living thing have accessible names and pictures with alt text", () => { // every control and picture has an accessible name
    const item = items[0]; // any item
    render(<NeedsGarden item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    for (const p of PROVISIONS) expect(screen.getByRole("button", { name: p })).toBeInTheDocument(); // each tray button is named by the thing
    expect(screen.getByRole("img", { name: item.organism.replace(/_/g, " ") })).toBeInTheDocument(); // the living thing's picture has alt text
    for (const img of screen.getAllByRole("img")) expect(img.getAttribute("alt")).toBeTruthy(); // no picture without alt
    expect(screen.getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // the polite live region
  });

  it("shows no temperature number or degree sign, and never says it died", () => { // no degree sign and no death wording
    const { container } = render(<NeedsGarden item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    expect(container.textContent).not.toMatch(/°|degree/i); // no degrees
    expect(container.textContent).not.toMatch(/dead|die/i); // droops, never dies
  });

  it("celebrating disables every control", async () => { // celebrating disables every control
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn(); // captures any commit
    render(<NeedsGarden item={items[0]} onAnswer={onAnswer} reducedMotion celebrating />); // draw it mid-celebration
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled(); // nothing can be pressed
    await user.click(screen.getByTestId("needs-garden-done")); // try anyway
    expect(onAnswer).not.toHaveBeenCalled(); // no commit
  });
});
