import { describe, it, expect, vi } from "vitest"; // the test runner
import { render, screen } from "@testing-library/react"; // render and query the board
import userEvent from "@testing-library/user-event"; // real pointer and keyboard input
import GlowCave, { aimWords } from "./GlowCave"; // the board under test and its aim wording
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer } from "../../content/scienceKinds"; // real items and the grader
import { visibleObjects } from "../../scenes/sim/physics"; // the seeing rule
import type { ItemOf } from "./types"; // item narrowing

const items = scienceItems().filter((i): i is ItemOf<"light_dark_see"> => i.type === "light_dark_see"); // every real Glow Cave item

/** Press Tab until `el` has focus (keyboard only), failing if it is never reached. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await user.tab(); // walk the tab order
  expect(document.activeElement).toBe(el); // it is reachable by keyboard
}

/** The answer key's torch angle, and the nearest angle the torch's steps of 10 can reach. */
function workedAngles(item: ItemOf<"light_dark_see">): { key: number; reachable: number } {
  const worked = workedAnswer(item); // the answer key's setup
  if (worked.kind !== "torch") throw new Error("wrong worked kind"); // narrow
  return { key: worked.angle, reachable: Math.round(worked.angle / 10) * 10 }; // the key's angle may sit between two steps (the bat at 55)
}

/** The objects drawn in the cave right now, in cave order. */
function drawn(): string[] {
  return screen.queryAllByTestId(/^seen-/).map((el) => (el.getAttribute("data-testid") as string).replace("seen-", "")); // ids of the drawn objects
}

describe("GlowCave (light_dark_see)", () => { // groups the Glow Cave board tests
  it("has items to test", () => { // proves there are items to test
    expect(items.length).toBeGreaterThan(0); // the generator yields this kind
  });

  // proves each item's worked aim is reached with the turn buttons and graded correct
  it.each(items.map((i) => [i.id, i] as const))("the worked aim of %s is reached with the turn buttons and graded correct", async (_id, item) => {
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    render(<GlowCave item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    expect(drawn()).toEqual(visibleObjects(item.objects, null)); // torch off: only what glows is drawn
    await user.click(screen.getByTestId("torch")); // switch the torch on: straight ahead
    const { key, reachable } = workedAngles(item); // where to point
    const button = screen.getByRole("button", { name: reachable < 0 ? "Turn the torch left" : "Turn the torch right" }); // the way to turn
    for (let i = 0; i < Math.abs(reachable) / 10; i++) await user.click(button); // step there
    expect(drawn()).toEqual(visibleObjects(item.objects, reachable)); // what is drawn is what the table says is seen
    expect(drawn()).toContain(item.find); // the thing asked for is lit
    await user.click(screen.getByTestId("glow-cave-done")); // commit
    expect(onAnswer).toHaveBeenCalledWith({ kind: "torch", angle: reachable }); // the aim is committed
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // and graded correct
    expect(gradeScience(item, { kind: "torch", angle: key })).toBe(gradeScience(item, onAnswer.mock.calls[0][0])); // the same grade as the key's exact angle
  });

  it("a wrong aim (the far wall away from the target) is graded wrong", async () => { // proves a wrong aim is graded wrong
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[0]; // bat on the left
    const target = item.objects.find((o) => o.id === item.find)!; // where it is
    render(<GlowCave item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    await user.click(screen.getByTestId("torch")); // switch on
    const away = screen.getByRole("button", { name: target.angle < 0 ? "Turn the torch right" : "Turn the torch left" }); // turn away from it
    for (let i = 0; i < 9; i++) await user.click(away); // to the far wall
    expect(drawn()).not.toContain(item.find); // not lit, so not drawn
    await user.click(screen.getByTestId("glow-cave-done")); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(false); // the thing asked for is not seen
  });

  it("glowing things are always drawn, and Done waits for the torch", () => { // proves glowing things are always drawn and Done waits for the torch
    const item = items[0]; // includes a glow-worm
    render(<GlowCave item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    for (const o of item.objects.filter((x) => x.glows)) expect(screen.getByTestId(`seen-${o.id}`)).toBeInTheDocument(); // glowing ones are drawn
    for (const o of item.objects.filter((x) => !x.glows)) expect(screen.queryByTestId(`seen-${o.id}`)).toBeNull(); // the rest stay hidden in the dark
    expect(screen.getByTestId("glow-cave-done")).toBeDisabled(); // nothing to commit while the torch is off
  });

  // proves the keyboard alone switches the torch on, turns it and commits
  it("the keyboard-only path switches the torch on, turns it with the arrow keys and commits", async () => {
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[items.length - 1]; // the bat on the right, at 55
    render(<GlowCave item={item} onAnswer={onAnswer} reducedMotion={false} />); // draw the board
    const torch = screen.getByTestId("torch"); // the torch control
    await tabTo(user, torch); // reach it by Tab
    await user.keyboard("{Enter}"); // switch it on
    const { reachable } = workedAngles(item); // where to point
    for (let i = 0; i < Math.abs(reachable) / 10; i++) await user.keyboard(reachable < 0 ? "{ArrowLeft}" : "{ArrowRight}"); // turn by keys
    expect(screen.getByTestId("science-live")).toHaveTextContent(new RegExp(`Torch points ${aimWords(reachable)}\\. You can see .*the ${item.find}`)); // announced in words
    await tabTo(user, screen.getByTestId("glow-cave-done")); // reach Done
    await user.keyboard("{Enter}"); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // a correct commit
  });

  it("controls and seen objects have accessible names", async () => { // proves controls and seen objects have accessible names
    const user = userEvent.setup(); // pointer input
    const item = items[0]; // any item
    render(<GlowCave item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    expect(screen.getByRole("button", { name: /^Torch, off/ })).toBeInTheDocument(); // the torch, off
    await user.click(screen.getByTestId("torch")); // switch on
    expect(screen.getByRole("button", { name: /^Torch, pointing straight ahead/ })).toBeInTheDocument(); // the torch, on
    expect(screen.getByRole("button", { name: "Turn the torch left" })).toBeEnabled(); // left control
    expect(screen.getByRole("button", { name: "Turn the torch right" })).toBeEnabled(); // right control
    expect(screen.getByRole("img", { name: /^The dark cave\./ })).toBeInTheDocument(); // the cave is described
    expect(screen.getByAltText("torch")).toBeInTheDocument(); // the torch picture has alt text
    for (const el of screen.getAllByTestId(/^seen-/)) expect(el.querySelector("image")?.getAttribute("aria-label")).toBeTruthy(); // every drawn object's picture is named
    expect(screen.getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // the polite live region
  });

  it("says where the torch points in words, never a number or a degree sign", async () => { // proves the torch direction is said in words, never a number or degree sign
    const user = userEvent.setup(); // pointer input
    const { container } = render(<GlowCave item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    await user.click(screen.getByTestId("torch")); // switch on
    await user.click(screen.getByRole("button", { name: "Turn the torch left" })); // turn once
    expect(container.textContent).not.toMatch(/°|degree|\d/i); // no numbers or degrees in any text
    for (const el of container.querySelectorAll("[aria-label]")) expect(el.getAttribute("aria-label")).not.toMatch(/°|degree|\d/i); // nor in any spoken label
    expect(aimWords(-90)).toBe("far left"); // the words for each part of the cave
    expect(aimWords(-10)).toBe("a little left"); // near the middle
    expect(aimWords(0)).toBe("straight ahead"); // centre
    expect(aimWords(50)).toBe("right"); // halfway round
  });

  it("celebrating disables every control", async () => { // proves every control is disabled while celebrating
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn(); // captures any commit
    render(<GlowCave item={items[0]} onAnswer={onAnswer} reducedMotion celebrating />); // draw it mid-celebration
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled(); // nothing can be pressed
    await user.click(screen.getByTestId("torch")); // try to switch on
    expect(screen.queryByTestId("beam")).toBeNull(); // the torch stayed off
    expect(onAnswer).not.toHaveBeenCalled(); // no commit
  });
});
