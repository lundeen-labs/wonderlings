import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuickLook from "./QuickLook";
import type { Activity, QuickLookArrangement } from "../core/types";
import type { Answer } from "../player/kernel";

function look(arrangement: QuickLookArrangement, groups: number[], cpa: Activity["cpa"] = "concrete"): Activity {
  return { id: "ql", type: "quick_look", count: groups.reduce((a, b) => a + b, 0), arrangement, groups, skills: ["number_sense.subitize"], cpa, place: "jaguar_rocks", promptAudio: "a" };
}

describe("QuickLook (Jaguar Rocks)", () => {
  it("shows the spots openly with stone number cards 1 to 5, each a named button", () => {
    render(<QuickLook activity={look("dice", [4, 1])} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByRole("img", { name: /a group of 4 and a group of 1: spots on Sage's rock/ })).toBeInTheDocument();
    expect(screen.getByTestId("look-things")).toHaveAttribute("data-count", "5");
    const cards = screen.getAllByRole("button");
    expect(cards.map((c) => c.getAttribute("aria-label"))).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("offers 1 to 10 for a structured look past five", () => {
    render(<QuickLook activity={look("ten_frame", [5, 3])} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getAllByRole("button")).toHaveLength(10);
    expect(screen.getByTestId("look-picture").querySelector('[data-arrangement="ten_frame"]')).not.toBeNull();
  });

  it("commits the tapped card's number, by pointer or keyboard", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<QuickLook activity={look("scatter", [3, 2])} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByRole("button", { name: "5" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 5 });
    screen.getByRole("button", { name: "3" }).focus();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 3 });
  });

  it("never hides the picture: it is still there long after it appears (no timer, no flash)", () => {
    vi.useFakeTimers();
    try {
      render(<QuickLook activity={look("fingers", [5, 2])} reducedMotion={false} onAnswer={vi.fn()} />);
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.getByTestId("look-picture")).toBeVisible();
      expect(screen.getByTestId("look-things")).toHaveAttribute("data-count", "7");
    } finally {
      vi.useRealTimers();
    }
  });

  it("rings each group during a hint, still when motion is off", () => {
    render(<QuickLook activity={look("domino", [2, 3])} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "quicklook-groups" }} />);
    const rings = screen.getAllByTestId("look-group-ring");
    expect(rings).toHaveLength(2);
    for (const ring of rings) expect(ring).not.toHaveClass("hint-ring-pulse");
    expect(screen.getAllByTestId("look-group-size").map((t) => t.textContent)).toEqual(["2", "3"]); // each ring says its part
  });

  it("rings the corners of a 5 one by one, so the middle is not inside their ring", () => {
    render(<QuickLook activity={look("dice", [4, 1])} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "quicklook-groups" }} />);
    const [corners, middle] = screen.getAllByTestId("look-group-ring");
    expect(corners.querySelectorAll("rect")).toHaveLength(8); // four rings, two strokes each
    expect(middle.querySelectorAll("rect")).toHaveLength(2);
  });

  it("names no size on a single group's ring (that would be the answer)", () => {
    render(<QuickLook activity={look("scatter", [3])} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "quicklook-groups" }} />);
    expect(screen.getAllByTestId("look-group-ring")).toHaveLength(1);
    expect(screen.queryByTestId("look-group-size")).toBeNull();
  });

  it("keeps themed jaguar spots at the pictorial tier and the groups as numbers at the abstract tier", () => {
    const { container, unmount } = render(<QuickLook activity={look("dice", [3, 3])} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByRole("img", { name: /spots on Sage's rock/ })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-testid="look-things"] > g')).toHaveLength(6);
    unmount();
    render(<QuickLook activity={look("dice", [3, 3])} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("look-sentence")).toHaveTextContent("3 + 3");
    expect(screen.queryByTestId("look-picture")).toBeNull();
  });

  it("disables the cards through the celebration", () => {
    render(<QuickLook activity={look("dice", [2])} reducedMotion onAnswer={vi.fn()} celebrating />);
    for (const card of screen.getAllByRole("button")) expect(card).toBeDisabled();
  });
});
