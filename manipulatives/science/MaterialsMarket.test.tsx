import { describe, it, expect, vi } from "vitest"; // the test runner
import { render, screen } from "@testing-library/react"; // render and query the board
import userEvent from "@testing-library/user-event"; // real pointer and keyboard input
import MaterialsMarket from "./MaterialsMarket"; // the board under test
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer } from "../../content/scienceKinds"; // real items and the grader
import { PROPERTY_VALUES } from "../../content/scienceTables"; // the bin words
import type { ItemOf } from "./types"; // item narrowing

const items = scienceItems().filter((i): i is ItemOf<"material_sort"> => i.type === "material_sort"); // every real Materials Market item

/** Press Tab until `el` has focus (keyboard only), failing if it is never reached. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await user.tab(); // walk the tab order
  expect(document.activeElement).toBe(el); // it is reachable by keyboard
}

/** The answer key's mapping for an item. */
function workedHomes(item: ItemOf<"material_sort">): Record<string, string> {
  const worked = workedAnswer(item); // the answer key's setup
  if (worked.kind !== "placed") throw new Error("wrong worked kind"); // narrow
  return worked.homes; // object → bin word
}

describe("MaterialsMarket (material_sort)", () => { // Materials Market board tests
  it("has items to test", () => { // items exist to test
    expect(items.length).toBeGreaterThan(0); // the generator yields this kind
  });

  // each item's worked setup is reachable by tapping and graded correct
  it.each(items.map((i) => [i.id, i] as const))("the worked setup of %s is reached by tapping and graded correct", async (_id, item) => {
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    render(<MaterialsMarket item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    const homes = workedHomes(item); // the key
    for (const word of PROPERTY_VALUES[item.property]) expect(screen.getByRole("button", { name: word })).toBeInTheDocument(); // both bins, named by their words
    for (const [object, bin] of Object.entries(homes)) { // each object and its bin from the key
      await user.click(screen.getByRole("button", { name: object })); // pick the object
      await user.click(screen.getByRole("button", { name: bin })); // tap its bin
    }
    await user.click(screen.getByTestId("materials-market-done")); // commit
    const answer = onAnswer.mock.calls[0][0]; // what was emitted
    expect(answer).toEqual({ kind: "placed", homes }); // the same mapping as the key
    expect(gradeScience(item, answer)).toBe(true); // and the grader agrees
  });

  it("a wrong setup (everything in one bin) is graded wrong", async () => { // everything in one bin is graded wrong
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[0]; // hardness, first set
    render(<MaterialsMarket item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    const [firstWord] = PROPERTY_VALUES[item.property]; // one bin for everything
    for (const object of item.objects) { // each object goes in the same bin
      await user.click(screen.getByRole("button", { name: object })); // pick it
      await user.click(screen.getByRole("button", { name: firstWord })); // same bin every time
    }
    await user.click(screen.getByTestId("materials-market-done")); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(false); // not sorted
  });

  // Done waits for every object, and an empty-handed bin tap gives a hint
  it("Done waits until every object is in a bin, and a bin tapped empty-handed says what to do", async () => {
    const user = userEvent.setup(); // pointer input
    const item = items[0]; // any item
    render(<MaterialsMarket item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    expect(screen.getByTestId("materials-market-done")).toBeDisabled(); // nothing placed yet
    await user.click(screen.getByRole("button", { name: PROPERTY_VALUES[item.property][1] })); // a bin, with nothing picked
    expect(screen.getByTestId("science-live")).toHaveTextContent("Pick a thing first, then its bin."); // the hint
  });

  it("the keyboard-only path sorts every object and commits", async () => { // the keyboard path sorts every object and commits
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[items.length - 1]; // flexibility, second set
    const homes = workedHomes(item); // the key
    render(<MaterialsMarket item={item} onAnswer={onAnswer} reducedMotion={false} />); // draw the board
    for (const object of item.objects) { // each object in turn
      await tabTo(user, screen.getByRole("button", { name: object })); // reach the object
      await user.keyboard("{Enter}"); // pick it
      await tabTo(user, screen.getByRole("button", { name: `Put ${object} in the ${homes[object]} bin` })); // reach the bin button beside it
      await user.keyboard("{Enter}"); // put it there
    }
    await tabTo(user, screen.getByTestId("materials-market-done")); // reach Done
    await user.keyboard("{Enter}"); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // a correct commit
  });

  it("objects and bins have accessible names and every picture has alt text", () => { // objects and bins have accessible names and alt text
    const item = items[0]; // any item
    render(<MaterialsMarket item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    for (const o of item.objects) expect(screen.getByRole("button", { name: o })).toBeInTheDocument(); // object buttons
    for (const o of item.objects) expect(screen.getByRole("img", { name: o })).toBeInTheDocument(); // object pictures with alt text
    expect(screen.getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // the polite live region
  });

  it("shows no temperature number or degree sign", () => { // no number or degree sign is shown
    const { container } = render(<MaterialsMarket item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    expect(container.textContent).not.toMatch(/°|degree|\d/i); // no numbers, no degrees
  });

  it("celebrating disables every control", async () => { // celebrating disables every control
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn(); // captures any commit
    render(<MaterialsMarket item={items[0]} onAnswer={onAnswer} reducedMotion celebrating />); // draw it mid-celebration
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled(); // nothing can be pressed
    await user.click(screen.getByTestId("materials-market-done")); // try anyway
    expect(onAnswer).not.toHaveBeenCalled(); // no commit
  });
});
