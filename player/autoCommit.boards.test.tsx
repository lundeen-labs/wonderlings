// Board-level tests for player/autoCommit.ts: real boards inside the player's grader answer by themselves when
// right, wait for Done when wrong, and every one of the 14 board kinds is accounted for.
import { act, render, screen } from "@testing-library/react"; // renders a board and flushes timers inside React
import userEvent from "@testing-library/user-event"; // taps and keys as a child makes them
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"; // the test runner and its fake clock
import { AUTO_COMMIT_SETTLE_MS } from "../core/constants"; // how long a correct board must hold still
import type { Activity } from "../core/types"; // the activity union
import FactRecall from "../manipulatives/FactRecall"; // the number pad board
import TenFrame from "../manipulatives/TenFrame"; // a scene board on the interaction runtime
import { AutoCommitContext } from "./autoCommit"; // the provider the player wraps every board in
import { type Answer, gradeAnswer } from "./kernel"; // the answer shape and the one grader

/**
 * How each board kind finishes. "auto": a correct board answers by itself through useAutoCommit and keeps its Done
 * button for a wrong one (every scene board via useInteraction, the number pad, and the abstract pad that the
 * spatial boards show at the abstract tier). "tap": a single tap is the answer, so there is no Done to skip.
 * `satisfies` makes a new board kind a compile error here until someone decides which it is.
 */
const FINISH = {
  ten_frame_build: "auto",
  number_line_jump: "auto",
  base_ten_compose: "auto",
  balance_equation: "auto", // the true/false seesaw tier is "tap" (judge buttons); its scene never changes
  compare_quantity: "tap", // Counters: tap more, fewer or same
  make_ten: "auto",
  fact_recall: "auto",
  number_path: "auto",
  bar_model: "auto",
  add_three: "auto",
  pattern_strip: "auto",
  sort_bins: "auto", // the counts under the baskets re-render the board, so a count change re-checks it
  number_bond: "auto",
  quick_look: "tap", // QuickLook: tap the number seen
} as const satisfies Record<Activity["type"], "auto" | "tap">;

const fact: Activity = { id: "fact:3+5", type: "fact_recall", fact: [3, "+", 5], skills: ["fluency.add_within_20"], cpa: "abstract", promptAudio: "fact.3.add.5" };
const frame: Activity = { id: "tf", type: "ten_frame_build", target: 2, frames: 1, skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a" };

/** Wrap a board in the grader the activity player provides for this activity. */
function graded(activity: Activity, board: React.ReactNode) {
  return <AutoCommitContext.Provider value={(a: Answer) => gradeAnswer(activity, a).correct}>{board}</AutoCommitContext.Provider>;
}

/** Place `n` bananas into cells through the accessible mirror's keyboard path (pick up, aim up, drop). */
async function place(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  const bananas = screen.getAllByTestId("entity-node").filter((b) => b.getAttribute("aria-label")?.startsWith("banana"));
  for (let i = 0; i < n; i++) {
    bananas[i].focus(); // the next banana in the tray
    await user.keyboard("{Enter}{ArrowUp}{Enter}"); // pick up, aim at the nearest empty cell, drop
  }
}

describe("auto-commit on real boards", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true })); // userEvent needs time to pass; the settle timer is driven by hand
  afterEach(() => vi.useRealTimers()); // put the real clock back

  it("every board kind either answers by itself or answers on a tap", () => { // the 14 kinds are all decided
    expect(Object.keys(FINISH)).toHaveLength(14); // main's 14 boards
  });

  it("the number pad: the right number typed and left alone answers by itself", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime }); // taps under the fake clock
    const onAnswer = vi.fn<(a: Answer) => void>(); // what the board commits
    render(graded(fact, <FactRecall activity={fact} reducedMotion={false} onAnswer={onAnswer} />));
    await user.click(screen.getByTestId("pad-8")); // 3 + 5 = 8
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS); }); // holds still
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 8 }); // answered with no Done
  });

  it("the number pad: a wrong number waits for Done", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(graded(fact, <FactRecall activity={fact} reducedMotion={false} onAnswer={onAnswer} />));
    await user.click(screen.getByTestId("pad-7")); // wrong
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 4); }); // a long wait
    expect(onAnswer).not.toHaveBeenCalled(); // nothing moved on
    await user.click(screen.getByTestId("fact-done")); // Done still grades it
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("a scene board: the right bananas placed answer by themselves, once", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(graded(frame, <TenFrame activity={frame} reducedMotion={false} onAnswer={onAnswer} testHarness />));
    await place(user, 2); // the two asked for
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 3); }); // well past the settle time
    expect(onAnswer).toHaveBeenCalledTimes(1); // answered by itself, never twice
    expect(gradeAnswer(frame, onAnswer.mock.calls[0][0]).correct).toBe(true); // with the right answer
  });

  it("a scene board outside the player (free play, the warm-up) never answers by itself", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={frame} reducedMotion={false} onAnswer={onAnswer} testHarness />); // no grader above it
    await place(user, 2);
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 3); });
    expect(onAnswer).not.toHaveBeenCalled(); // waits for Done
  });
});
