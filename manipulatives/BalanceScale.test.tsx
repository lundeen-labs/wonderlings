import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BalanceScale from "./BalanceScale";
import type { Activity, Expr } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(left: Expr, right: Expr, missing: "left" | "right"): Activity {
  return {
    id: "bal",
    type: "balance_equation",
    left,
    right,
    missing,
    skills: ["equality.balance"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

// left = 3 + 4 (= 7), right = 7, missing = "right" -> child builds 7 weights.
const ACTIVITY = makeActivity({ left: 3, op: "+", right: 4 }, 7, "right");

/** Draggable stone buttons in the DOM mirror, in tab order. */
function weightNodes(): HTMLElement[] {
  return screen
    .getAllByTestId("entity-node")
    .filter((n) => n.getAttribute("aria-label")?.startsWith("stone"));
}

/**
 * Drive the DomBackend keyboard-drag path to place `n` weights on the pan.
 *
 * The DomBackend keyboard API:
 *   - focus a weight `<button data-testid="entity-node">`
 *   - Enter         → pick up (aria-pressed=true)
 *   - ArrowUp       → aim at the pan (the tray sits below the scene, the pan above)
 *   - Enter         → drop onto the pan → onMoveToSnap → pan occupied
 *
 * The pan is a high-capacity snap (not 1), so every dropped weight stacks on it;
 * placing `n` distinct weights yields a pan count of `n`.
 */
async function place(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  const weights = weightNodes();
  for (let i = 0; i < n; i++) {
    const w = weights[i];
    w.focus();
    await user.keyboard("{Enter}"); // pick up
    await user.keyboard("{ArrowUp}"); // aim at the pan above
    await user.keyboard("{Enter}"); // drop
  }
}

describe("BalanceScale (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror, the known side label, and a tray of weights", () => {
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // known (shown) side carries the expression label
    expect(screen.getByTestId("balance-known")).toHaveTextContent("3 + 4");
    // one pan snap region
    expect(screen.getByTestId(`snap-missing-pan`)).toBeInTheDocument();
    // a tray of draggable weights
    const weights = weightNodes();
    expect(weights.length).toBeGreaterThanOrEqual(7);
    for (const w of weights) {
      expect(w.getAttribute("aria-label")).toMatch(/^stone \d+$/);
    }
  });

  it("commits the placed weight count when Done is pressed (the key)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 7);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");

    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("a short count commits the wrong value and reads 'needs more'", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 5);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");

    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 });
  });

  it("an overshoot reads 'too many'", async () => {
    const user = userEvent.setup();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    await place(user, 9);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("too many");
  });

  it("an empty pan commits zero and reads 'needs more'", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 0 });
  });

  it("balance STATE is conveyed by text, not color alone (aria-live region)", async () => {
    const user = userEvent.setup();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    const state = screen.getByTestId("balance-state");
    // text content present and announced politely (not color-only)
    expect(state).toHaveAttribute("aria-live", "polite");
    expect(state.textContent?.trim().length ?? 0).toBeGreaterThan(0);
    await place(user, 7);
    expect(state).toHaveTextContent("balanced");
  });

  it("structural a11y: no interactive Pixi canvas in the test harness; mirror is present", () => {
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion is honored (no unguarded motion) and does not change the answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    // reducedMotion path must produce the identical committed answer; the beam
    // tilt animation is gated by tween.tilt() under reducedMotion (set-and-done),
    // so no rAF-driven motion runs — the legacy bug (tilt ignored reducedMotion).
    render(<BalanceScale activity={ACTIVITY} reducedMotion onAnswer={onAnswer} testHarness />);
    await place(user, 7);
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");
  });

  it("narrows only balance_equation activities (throws otherwise)", () => {
    const wrong = {
      id: "x",
      type: "ten_frame_build",
      target: 5,
      frames: 1,
      skills: [],
      cpa: "concrete",
      promptAudio: "a",
    } as unknown as Activity;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<BalanceScale activity={wrong} reducedMotion={false} onAnswer={vi.fn()} testHarness />),
    ).toThrow(/ten_frame_build/);
    spy.mockRestore();
  });
});

describe("BalanceScale: Seesaw River's equals puzzles", () => {
  const judge = (left: Expr, right: Expr): Activity => ({
    id: "tf",
    type: "balance_equation",
    left,
    right,
    missing: "neither",
    skills: ["equality.relation"],
    cpa: "concrete",
    promptAudio: "a",
  });

  it("a true-or-false equation shows both pans loaded and commits the child's verdict", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BalanceScale activity={judge(7, { left: 8, op: "-", right: 1 })} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("balance")).toHaveAttribute("data-judge", "true");
    expect(screen.getByTestId("judge-pan-left")).toBeInTheDocument();
    expect(screen.getByTestId("judge-pan-right")).toBeInTheDocument();
    expect(screen.queryByTestId("balance-done")).toBeNull(); // no stones to load, nothing to count
    expect(screen.getByTestId("judge-sentence")).toHaveTextContent("7 = 8 − 1"); // the = sign is always written
    await user.click(screen.getByTestId("judge-true"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "truth", value: true });
    await user.click(screen.getByTestId("judge-false"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "truth", value: false });
  });

  it("writes the sentence at the abstract tier, with True and False to choose", () => {
    render(
      <BalanceScale activity={judge({ left: 4, op: "+", right: 1 }, { left: 3, op: "+", right: 3 })} cpaLevel="abstract" reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("judge-sentence")).toHaveTextContent("4 + 1 = 3 + 3");
    expect(screen.getByTestId("judge-true")).toBeInTheDocument();
    expect(screen.getByTestId("judge-false")).toBeInTheDocument();
  });

  it("'? + 3 = 5': three stones already sit on the child's pan; the child adds the box", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const box: Activity = { ...makeActivity({ left: 2, op: "+", right: 3 }, 5, "left"), unknown: "left" } as Activity;
    render(<BalanceScale activity={box} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("balance-box-label")).toHaveTextContent("? + 3");
    await place(user, 2);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced"); // 3 already there and 2 more make 5
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 2 }); // the box, not the whole pan
  });
});

