import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NumberBond from "./NumberBond";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function bond(whole: number, known: number, missing: "whole" | "part", cpa: Activity["cpa"] = "concrete"): Activity {
  return { id: "nb", type: "number_bond", whole, parts: [known, whole - known], missing, skills: ["operations.number_bonds_10"], cpa, place: "hammock_hollow", promptAudio: "a" };
}

/** The coconuts (or dots) in the tray, as the accessible mirror names them. */
function pieces(noun: RegExp): HTMLElement[] {
  return screen.getAllByTestId("entity-node").filter((n) => noun.test(n.getAttribute("aria-label") ?? ""));
}

/** Keyboard path: focus a piece, Enter to pick up, Enter again to drop it in the one open circle. */
async function place(user: ReturnType<typeof userEvent.setup>, n: number, noun = /^coconut \d+$/): Promise<void> {
  const tray = pieces(noun);
  for (let i = 0; i < n; i++) {
    tray[i].focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowUp}");
    await user.keyboard("{Enter}");
  }
}

describe("NumberBond (Hammock Hollow)", () => {
  it("draws Zen's hammock and two nests, with the known numbers on their tags and the missing one as ?", () => {
    render(<NumberBond activity={bond(7, 3, "part")} reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("number-bond")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("bond-tag-whole")).toHaveTextContent("7");
    expect(screen.getByTestId("bond-tag-left")).toHaveTextContent("3");
    expect(screen.getByTestId("bond-tag-right")).toHaveTextContent("?");
    expect(screen.getByTestId("bond-tag-right")).toHaveAttribute("data-missing", "true");
    expect(screen.getByTestId("bond-known-whole")).toHaveAttribute("data-count", "7"); // the hammock holds its 7 coconuts
    expect(screen.getByTestId("bond-known")).toHaveTextContent("The whole is 7. One part is 3.");
    expect(screen.getByTestId("snap-bond-missing")).toBeInTheDocument();
    expect(pieces(/^coconut \d+$/).length).toBeGreaterThanOrEqual(4); // enough coconuts for the missing part
  });

  it("commits how many coconuts are in the empty nest, and says the count in words", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<NumberBond activity={bond(7, 3, "part")} reducedMotion onAnswer={onAnswer} testHarness />);
    await place(user, 4);
    expect(screen.getByTestId("bond-count")).toHaveTextContent("4 coconuts in the nest");
    expect(screen.getByTestId("bond-tag-right")).toHaveTextContent("4");
    await user.click(screen.getByTestId("bond-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
  });

  it("fills the hammock when the whole is missing", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<NumberBond activity={bond(5, 2, "whole")} reducedMotion onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("bond-tag-whole")).toHaveTextContent("?");
    expect(screen.getByTestId("bond-tag-left")).toHaveTextContent("2");
    expect(screen.getByTestId("bond-tag-right")).toHaveTextContent("3");
    await place(user, 5);
    await user.click(screen.getByTestId("bond-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 });
  });

  it("asks for a hint instead of grading an untouched board", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const onUntouchedDone = vi.fn();
    render(<NumberBond activity={bond(6, 4, "part")} reducedMotion onAnswer={onAnswer} onUntouchedDone={onUntouchedDone} testHarness />);
    await user.click(screen.getByTestId("bond-done"));
    expect(onUntouchedDone).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("keeps Zen's hammock, nests, and coconuts at the pictorial tier, with the same moves", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const { container } = render(<NumberBond activity={bond(8, 5, "part")} cpaLevel="pictorial" reducedMotion onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("number-bond")).toHaveAttribute("data-tier", "pictorial");
    expect(container.querySelector('[data-board="hammock-bond"]')).not.toBeNull();
    expect(container.querySelector('[data-board="bond-drawing"]')).toBeNull();
    await place(user, 3, /^coconut \d+$/);
    await user.click(screen.getByTestId("bond-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
  });

  it("answers the sentence on the number pad at the abstract tier", () => {
    render(<NumberBond activity={bond(7, 3, "part")} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("abstract-pad")).toBeInTheDocument();
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("3 plus what number equals 7?");
  });

  it("rings the empty circle during a narrowed hint", () => {
    render(<NumberBond activity={bond(7, 3, "part")} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "bond-missing" }} testHarness />);
    expect(screen.getAllByTestId("hint-ring").length).toBe(1);
  });
});
