import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NumberLine from "./NumberLine";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(start: number, target: number, step?: number): Extract<Activity, { type: "number_line_jump" }> {
  return {
    id: "nl",
    type: "number_line_jump",
    start,
    target,
    ...(step !== undefined ? { step } : {}),
    skills: ["number_sense.count_on"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** The single draggable marker button in the DOM mirror. */
function markerNode(): HTMLElement {
  const marker = screen
    .getAllByTestId("entity-node")
    .find((n) => /^(Beaker the monkey|Rhythm the frog)$/.test(n.getAttribute("aria-label") ?? ""));
  if (marker === undefined) throw new Error("marker entity node not found");
  return marker;
}

/**
 * Drive the DomBackend keyboard-drag path to hop the marker `n` ticks toward `dir`.
 *
 * The DomBackend keyboard API (read from `interaction/backends/DomBackend.tsx`):
 *   - focus the marker `<button data-testid="entity-node">`
 *   - Enter         → pick up (aria-pressed=true)
 *   - ArrowRight    → aim at the NEAREST accepting+empty snap to the right (the next tick)
 *   - Enter         → drop into the aimed snap → onMoveToSnap → marker moves one tick right
 *
 * Each drop fills the next tick and vacates the previous, so repeating the hop
 * `n` times walks the marker `n` integer ticks in `dir` along the axis.
 */
async function hop(
  user: ReturnType<typeof userEvent.setup>,
  n: number,
  dir: "{ArrowRight}" | "{ArrowLeft}" = "{ArrowRight}",
): Promise<void> {
  for (let i = 0; i < n; i++) {
    const marker = markerNode();
    marker.focus();
    await user.keyboard("{Enter}"); // pick up
    await user.keyboard(dir); // aim at the adjacent tick
    await user.keyboard("{Enter}"); // drop
  }
}

describe("NumberLine (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror with a tick snap per integer and one marker", () => {
    render(
      <NumberLine activity={makeActivity(0, 7)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // max = max(10, 7) = 10 → ticks 0..10
    for (let n = 0; n <= 10; n++) {
      expect(screen.getByTestId(`snap-tick-${n}`)).toBeInTheDocument();
    }
    // Counting on in Banana Grove: Beaker swings along the vine.
    expect(markerNode().getAttribute("aria-label")).toBe("Beaker the monkey");
  });

  it("is Leap Frog at Lily Pond: Rhythm on the lily pads", () => {
    const leap: Activity = { ...makeActivity(7, 13, 6), skills: ["fluency.add_within_20"] };
    render(<NumberLine activity={leap} reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(markerNode().getAttribute("aria-label")).toBe("Rhythm the frog");
    expect(document.querySelector('[data-board="pond"]')).not.toBeNull();
  });

  it("is Five Little Monkeys counting back: the bed holds the start, and the ones that fell sit beside it", async () => {
    const user = userEvent.setup();
    render(<NumberLine activity={makeActivity(5, 3, -2)} reducedMotion onAnswer={vi.fn()} testHarness />);
    const bed = () => document.querySelector('[data-board="bed"]');
    expect(bed()?.getAttribute("data-on-bed")).toBe("5");
    expect(bed()?.getAttribute("data-fell")).toBe("0");
    markerNode().focus();
    await user.keyboard("{Enter}{ArrowLeft}{Enter}");
    expect(bed()?.getAttribute("data-on-bed")).toBe("4");
    expect(bed()?.getAttribute("data-fell")).toBe("1");
  });

  it("an untouched line commits the start tick", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(3, 7)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 3 });
  });

  it("hopping the marker to the target commits { position, target }", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(0, 7)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 7); // 0 → 7
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 7 });
  });

  it("counting on from a non-zero start lands on the target", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(2, 6)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 4); // 2 → 6
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 6 });
  });

  it("stopping one tick short commits the wrong value", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(0, 5)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 4); // 0 → 4, target is 5
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 4 });
  });

  it("hopping left then back resolves to the marker's current tick", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(5, 5)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 2, "{ArrowLeft}"); // 5 → 3
    await hop(user, 1); // 3 → 4
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 4 });
  });

  it("structural a11y: no interactive Pixi canvas in the test harness; mirror is present", () => {
    render(
      <NumberLine activity={makeActivity(0, 7)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<NumberLine activity={makeActivity(0, 3)} reducedMotion onAnswer={onAnswer} testHarness />);
    await hop(user, 3);
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 3 });
  });

  it("supports fractions, decimals, and length scaled number lines", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const fracAct: Activity = {
      ...makeActivity(0, 0.75),
      unit: "fractions",
      denominator: 4,
      max: 1,
    };
    const { unmount } = render(<NumberLine activity={fracAct} reducedMotion onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("scaled-number-line")).toHaveAttribute("data-unit", "fractions");
    await user.click(screen.getByTestId("scaled-step-right"));
    await user.click(screen.getByTestId("scaled-step-right"));
    await user.click(screen.getByTestId("scaled-step-right"));
    expect(screen.getByTestId("scaled-readout")).toHaveTextContent("3/4");
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 0.75 });
    unmount();

    const lenAct: Activity = { ...makeActivity(0, 5), unit: "length", max: 10 };
    render(<NumberLine activity={lenAct} reducedMotion onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("scaled-number-line")).toHaveAttribute("data-unit", "length");
  });
});
