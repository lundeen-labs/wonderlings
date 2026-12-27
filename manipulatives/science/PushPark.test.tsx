import { describe, it, expect, vi } from "vitest"; // the test runner
import { act, render, screen } from "@testing-library/react"; // render and query the board
import userEvent from "@testing-library/user-event"; // real pointer and keyboard input
import PushPark from "./PushPark"; // the board under test
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer } from "../../content/scienceKinds"; // real items and the grader
import { rollOutcome, type Push } from "../../scenes/sim/physics"; // the roll table
import type { ItemOf } from "./types"; // item narrowing

const items = scienceItems().filter((i): i is ItemOf<"push_pull"> => i.type === "push_pull"); // every real Push Park item

/** Press Tab until `el` has focus (keyboard only), failing if it is never reached. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await user.tab(); // walk the tab order
  expect(document.activeElement).toBe(el); // it is reachable by keyboard
}

/** The answer key's push for an item. */
function workedPush(item: ItemOf<"push_pull">): Push {
  const worked = workedAnswer(item); // the answer key's setup
  if (worked.kind !== "push") throw new Error("wrong worked kind"); // narrow
  return worked.push; // the second push
}

describe("PushPark (push_pull)", () => { // Push Park board tests
  it("has items to test", () => { // the generator yields items
    expect(items.length).toBeGreaterThan(0); // the generator yields this kind
  });

  // worked setup is reached by tapping and graded correct
  it.each(items.map((i) => [i.id, i] as const))("the worked setup of %s is reached by tapping and graded correct", async (_id, item) => {
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    render(<PushPark item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    expect(screen.getByTestId("first-stop")).toHaveAttribute("data-stone", String(rollOutcome(item.first))); // the first stop comes from the table
    const push = workedPush(item); // the key
    await user.click(screen.getByRole("button", { name: push.strength })); // choose the strength
    await user.click(screen.getByRole("button", { name: push.direction })); // choose the way
    await user.click(screen.getByTestId("push-button")); // push
    expect(onAnswer).toHaveBeenCalledWith({ kind: "push", push }); // the chosen push is committed
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // and graded correct
    expect(screen.getByTestId("second-stop")).toHaveAttribute("data-stone", String(rollOutcome(push))); // its stop is marked
    expect(screen.getByTestId("cart")).toHaveAttribute("data-stone", String(rollOutcome(push))); // reduced motion: the cart is already there
    expect(screen.getByTestId("first-stop")).toBeInTheDocument(); // both stops stay for comparing
  });

  // a two-change setup is graded wrong
  it("a wrong setup (both strength and direction changed) is graded wrong", async () => {
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items.find((i) => i.goal === "farther" && i.first.strength === "small")!; // a small first push, go farther
    render(<PushPark item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    await user.click(screen.getByRole("button", { name: "big" })); // stronger
    await user.click(screen.getByRole("button", { name: item.first.direction === "left" ? "right" : "left" })); // and the other way: two changes
    await user.click(screen.getByTestId("push-button")); // push
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(false); // not a fair change
  });

  // with motion the cart rolls to its stop
  it("with motion the cart starts at the start stone and rolls to its stop", async () => {
    const user = userEvent.setup(); // pointer input
    const item = items[0]; // any item
    render(<PushPark item={item} onAnswer={vi.fn()} reducedMotion={false} />); // draw with motion
    const push = workedPush(item); // the key
    await user.click(screen.getByRole("button", { name: push.strength })); // choose the strength
    await user.click(screen.getByTestId("push-button")); // push
    await act(async () => { // wait inside act for the animation frames
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))); // let the two start frames pass
    });
    expect(screen.getByTestId("cart")).toHaveAttribute("data-stone", String(rollOutcome(push))); // it rolled to its stop
  });

  // keyboard-only path commits a correct push
  it("the keyboard-only path chooses a push and commits it", async () => {
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items.find((i) => i.goal === "other_way")!; // an "other way" item
    const push = workedPush(item); // the key
    render(<PushPark item={item} onAnswer={onAnswer} reducedMotion={false} />); // draw the board
    await tabTo(user, screen.getByRole("button", { name: push.direction })); // reach the way
    await user.keyboard("{Enter}"); // choose it
    expect(screen.getByRole("button", { name: push.direction })).toHaveAttribute("aria-pressed", "true"); // chosen
    await tabTo(user, screen.getByTestId("push-button")); // reach Push
    await user.keyboard(" "); // press it
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // a correct commit
  });

  it("every control and the cart have accessible names", () => { // controls and cart have accessible names
    render(<PushPark item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    for (const n of ["small", "medium", "big", "left", "right", "Push"]) expect(screen.getByRole("button", { name: n })).toBeInTheDocument(); // named controls
    expect(screen.getByRole("img", { name: /Stone path/ })).toBeInTheDocument(); // the path is described
    expect(screen.getByAltText("cart")).toBeInTheDocument(); // the cart picture has alt text
    expect(screen.getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // the polite live region
  });

  it("shows no temperature number or degree sign", async () => { // no temperature number or degree sign
    const user = userEvent.setup(); // pointer input
    const { container } = render(<PushPark item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    await user.click(screen.getByTestId("push-button")); // push once, so every mark is drawn
    expect(container.textContent).not.toMatch(/°|degree/i); // no degrees anywhere
  });

  it("celebrating disables every control", async () => { // celebrating disables every control
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn(); // captures any commit
    render(<PushPark item={items[0]} onAnswer={onAnswer} reducedMotion celebrating />); // draw it mid-celebration
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled(); // nothing can be pressed
    await user.click(screen.getByTestId("push-button")); // try anyway
    expect(onAnswer).not.toHaveBeenCalled(); // no commit
  });
});
