import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BarModel from "./BarModel";
import AddThree from "./AddThree";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

const story: Activity = {
  id: "garden:bar:join-change:5-3",
  type: "bar_model",
  parts: [5, 3],
  action: "join",
  unknown: "change",
  skills: ["operations.story_problems_20"],
  cpa: "concrete",
  place: "coral_garden",
  promptAudio: "garden.bar.join.change.5.3",
};

const schools: Activity = {
  id: "garden:three:7-5-3",
  type: "add_three",
  addends: [7, 5, 3],
  skills: ["operations.properties"],
  cpa: "concrete",
  place: "coral_garden",
  promptAudio: "garden.three.7.5.3",
};

/** The fish the child can move, in tab order. */
const fish = () => screen.getAllByTestId("entity-node");

/** Place `n` pieces from the keyboard: focus, Enter to pick up, Enter again to drop in the next open place. */
async function placeByKeyboard(user: ReturnType<typeof userEvent.setup>, n: number) {
  const pieces = fish();
  for (let i = 0; i < n; i++) {
    pieces[i].focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
  }
}

describe("BarModel (Coral Garden story problems)", () => {
  it("draws the bar as rooms: the known school home, the unknown room open, fish to swim in", () => {
    render(<BarModel activity={story} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("bar-model")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("snap-bar-whole")).toHaveAttribute("aria-label", expect.stringContaining("the whole room, 8"));
    expect(screen.getByTestId("snap-bar-part-0")).toHaveAttribute("aria-label", expect.stringMatching(/first part room, 5: filled, 5 of 5/));
    expect(screen.getByTestId("snap-bar-part-1")).toHaveAttribute("aria-label", expect.stringContaining("how many?"));
    expect(fish().length).toBeGreaterThan(3); // more fish than the answer
    expect(fish()[0]).toHaveAccessibleName("blue tang 1"); // the second school's own fish
    expect(fish().every((n) => n.tagName === "BUTTON")).toBe(true); // every piece a real button
  });

  it("commits the fish in the open room from the keyboard, and grades it with the story's key", async () => {
    const onAnswer = vi.fn<(a: Answer) => void>();
    const user = userEvent.setup();
    render(<BarModel activity={story} reducedMotion onAnswer={onAnswer} />);
    await placeByKeyboard(user, 3);
    await user.click(screen.getByTestId("barmodel-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
  });

  it("keeps themed fish on the pictorial tier, and plays the abstract tier on the pad", () => {
    const { unmount } = render(<BarModel activity={story} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial");
    expect(fish()[0]).toHaveAccessibleName("blue tang 1");
    unmount();
    render(<BarModel activity={story} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("5 plus what number equals 8?");
  });
});

describe("AddThree (Coral Garden's three schools)", () => {
  it("draws three schools of three shapes and twenty coral cells", () => {
    render(<AddThree activity={schools} reducedMotion onAnswer={vi.fn()} />);
    expect(fish()).toHaveLength(15);
    const names = fish().map((n) => n.getAttribute("aria-label") ?? "");
    expect(names.filter((n) => n.startsWith("clownfish"))).toHaveLength(7);
    expect(names.filter((n) => n.startsWith("blue tang"))).toHaveLength(5);
    expect(names.filter((n) => n.startsWith("puffer fish"))).toHaveLength(3);
    for (let i = 0; i < 20; i++) expect(screen.getByTestId(`snap-cell-${i}`)).toBeInTheDocument();
  });

  it("counts the fish swum into the ten-frames", async () => {
    const onAnswer = vi.fn<(a: Answer) => void>();
    const user = userEvent.setup();
    render(<AddThree activity={schools} reducedMotion onAnswer={onAnswer} />);
    await placeByKeyboard(user, 15);
    expect(screen.getByTestId("snap-cell-14")).toHaveAttribute("aria-label", expect.stringContaining("filled"));
    await user.click(screen.getByTestId("addthree-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 15 });
  });

  it("rings the first ten-frame for the narrowed hint", () => {
    render(<AddThree activity={schools} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }} />);
    expect(screen.getAllByTestId("hint-ring")).toHaveLength(10);
  });
});
