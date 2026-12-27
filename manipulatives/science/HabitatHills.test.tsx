import { describe, it, expect, vi } from "vitest"; // the test runner
import { render, screen } from "@testing-library/react"; // render and query the board
import userEvent from "@testing-library/user-event"; // real pointer and keyboard input
import HabitatHills from "./HabitatHills"; // the board under test
import { gradeScience, scienceItems, workedAnswer, type ScienceAnswer } from "../../content/scienceKinds"; // real items and the grader
import { HABITATS } from "../../content/scienceTables"; // the three homes
import type { ItemOf } from "./types"; // item narrowing

const items = scienceItems().filter((i): i is ItemOf<"habitat_sort"> => i.type === "habitat_sort"); // every real Habitat Hills item
/** Turn a creature id into its child-facing name (underscores become spaces). Input: the id. Returns the name; changes nothing. */
const name = (id: string) => id.replace(/_/g, " "); // a creature's child-facing name

/** Press Tab until `el` has focus (keyboard only), failing if it is never reached. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await user.tab(); // walk the tab order
  expect(document.activeElement).toBe(el); // it is reachable by keyboard
}

/** The answer key's mapping for an item. */
function workedHomes(item: ItemOf<"habitat_sort">): Record<string, string> {
  const worked = workedAnswer(item); // the answer key's setup
  if (worked.kind !== "placed") throw new Error("wrong worked kind"); // narrow
  return worked.homes; // creature → home
}

describe("HabitatHills (habitat_sort)", () => { // groups the Habitat Hills board tests
  it("has items to test", () => { // proves there are items to test
    expect(items.length).toBeGreaterThan(0); // the generator yields this kind
  });

  // proves each item's worked setup is placed by tapping and graded correct
  it.each(items.map((i) => [i.id, i] as const))("the worked setup of %s is reached by tapping and graded correct", async (_id, item) => {
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    render(<HabitatHills item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    const homes = workedHomes(item); // the key
    const done = screen.getByTestId("habitat-hills-done"); // the commit button
    for (const [creature, home] of Object.entries(homes)) { // place every creature in its worked home
      expect(done).toBeDisabled(); // Done waits until every creature is placed
      await user.click(screen.getByRole("button", { name: name(creature) })); // pick the creature
      await user.click(screen.getByRole("button", { name: home })); // tap its home
    }
    await user.click(done); // commit
    const answer = onAnswer.mock.calls[0][0]; // what was emitted
    expect(answer).toEqual({ kind: "placed", homes }); // the same mapping as the key
    expect(gradeScience(item, answer)).toBe(true); // and the grader agrees
  });

  it("a wrong setup (every creature in the pond) is graded wrong", async () => { // proves a wrong setup is graded wrong
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[0]; // the first set of creatures
    render(<HabitatHills item={item} onAnswer={onAnswer} reducedMotion />); // draw the board
    for (const creature of item.creatures) { // put every creature in the pond
      await user.click(screen.getByRole("button", { name: name(creature) })); // pick it
      await user.click(screen.getByRole("button", { name: "pond" })); // everyone in the pond
    }
    await user.click(screen.getByTestId("habitat-hills-done")); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(false); // not each at home
  });

  // proves a placed creature can be picked again and moved
  it("a placed creature can be picked again and moved with the home buttons beside it", async () => {
    const user = userEvent.setup(); // pointer input
    const item = items[0]; // forest, pond, burrow creatures
    render(<HabitatHills item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    const first = name(item.creatures[0]); // a forest creature
    await user.click(screen.getByRole("button", { name: first })); // pick it
    await user.click(screen.getByRole("button", { name: `Put ${first} in the pond` })); // the wrong home, by the picked creature's buttons
    expect(screen.getByTestId("bin-pond")).toContainElement(screen.getByRole("button", { name: first })); // it sits in the pond
    await user.click(screen.getByRole("button", { name: first })); // pick it again
    await user.click(screen.getByRole("button", { name: `Put ${first} in the forest` })); // move it home
    expect(screen.getByTestId("bin-forest")).toContainElement(screen.getByRole("button", { name: first })); // now in the forest
    expect(screen.getByTestId("science-live")).toHaveTextContent(`${first} is in the forest.`); // announced
  });

  it("the keyboard-only path places every creature and commits", async () => { // proves the keyboard alone places every creature and commits
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: ScienceAnswer) => void>(); // captures the commit
    const item = items[1]; // a second set
    const homes = workedHomes(item); // the key
    render(<HabitatHills item={item} onAnswer={onAnswer} reducedMotion={false} />); // draw the board
    for (const creature of item.creatures) { // place each creature by keyboard
      await tabTo(user, screen.getByRole("button", { name: name(creature) })); // reach the creature
      await user.keyboard("{Enter}"); // pick it
      await tabTo(user, screen.getByRole("button", { name: homes[creature] })); // reach its home
      await user.keyboard("{Enter}"); // put it there
    }
    await tabTo(user, screen.getByTestId("habitat-hills-done")); // reach Done
    await user.keyboard("{Enter}"); // commit
    expect(gradeScience(item, onAnswer.mock.calls[0][0])).toBe(true); // a correct commit
  });

  it("creatures and homes have accessible names and every picture has alt text", () => { // proves every control has an accessible name and every picture has alt text
    const item = items[0]; // any item
    render(<HabitatHills item={item} onAnswer={vi.fn()} reducedMotion />); // draw the board
    for (const c of item.creatures) expect(screen.getByRole("button", { name: name(c) })).toBeInTheDocument(); // creature buttons
    for (const h of HABITATS) expect(screen.getByRole("button", { name: h })).toBeInTheDocument(); // home buttons
    for (const c of item.creatures) expect(screen.getByRole("img", { name: name(c) })).toBeInTheDocument(); // creature pictures with alt text
    expect(screen.getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // the polite live region
  });

  it("shows no temperature number or degree sign", () => { // proves no number or degree sign is shown
    const { container } = render(<HabitatHills item={items[0]} onAnswer={vi.fn()} reducedMotion />); // draw the board
    expect(container.textContent).not.toMatch(/°|degree|\d/i); // no numbers, no degrees
  });

  it("celebrating disables every control", async () => { // proves every control is disabled while celebrating
    const user = userEvent.setup(); // pointer input
    const onAnswer = vi.fn(); // captures any commit
    const first = name(items[0].creatures[0]); // a creature
    render(<HabitatHills item={items[0]} onAnswer={onAnswer} reducedMotion celebrating />); // draw it mid-celebration
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled(); // nothing can be pressed
    await user.click(screen.getByRole("button", { name: first })); // try to pick
    expect(screen.getByRole("button", { name: first })).toHaveAttribute("aria-pressed", "false"); // nothing picked
    expect(onAnswer).not.toHaveBeenCalled(); // no commit
  });
});
