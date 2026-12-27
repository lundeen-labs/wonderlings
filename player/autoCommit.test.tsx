// Tests for player/autoCommit.ts: a correct board answers by itself once it holds still; a wrong one never does.
import { act, render } from "@testing-library/react"; // renders the probe and flushes timers inside React
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"; // the test runner and its fake clock
import { AUTO_COMMIT_SETTLE_MS } from "../core/constants"; // how long a correct board must hold still
import { AutoCommitContext, useAutoCommit } from "./autoCommit"; // the hook and its provider under test
import type { Answer } from "./kernel"; // the answer shape

/** A board stand-in: reports `value` as its count answer and calls `commit` when the hook fires. */
function Probe({ value, commit }: { value: number | null; commit: () => boolean }) {
  useAutoCommit(value === null ? null : { kind: "count", value }, value, value !== null, commit); // the hook, keyed on the value
  return null; // draws nothing
}

/** The grader the player would provide: only 5 is right. */
const isFive = (a: Answer) => a.kind === "count" && a.value === 5; // the correct answer

/** Render the probe inside a provider (or none) and return the rerender helper and the commit spy. */
function mount(value: number | null, check: ((a: Answer) => boolean) | null, commit = vi.fn(() => true)) {
  const ui = (v: number | null) => <AutoCommitContext.Provider value={check}><Probe value={v} commit={commit} /></AutoCommitContext.Provider>; // the tree
  const utils = render(ui(value)); // first render
  return { commit, set: (v: number | null) => utils.rerender(ui(v)) }; // change the board's answer
}

describe("auto-commit", () => {
  beforeEach(() => vi.useFakeTimers()); // control the settle timer
  afterEach(() => vi.useRealTimers()); // put the real clock back

  it("commits a correct answer once it has held still for the settle time", () => { // the main path
    const { commit } = mount(5, isFive); // the right answer on the board
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS - 1); }); // just short of the settle time
    expect(commit).not.toHaveBeenCalled(); // not yet
    act(() => { vi.advanceTimersByTime(1); }); // the board has held still long enough
    expect(commit).toHaveBeenCalledTimes(1); // answered by itself
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 3); }); // much later
    expect(commit).toHaveBeenCalledTimes(1); // never twice
  });

  it("never commits a wrong answer: a miss still waits for Done", () => { // no auto-advance on a mistake
    const { commit } = mount(4, isFive); // a wrong answer
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 5); }); // a long wait
    expect(commit).not.toHaveBeenCalled(); // nothing committed
  });

  it("a child moving past the right answer is not cut off at it", () => { // counting 5 on the way to 7
    const { commit, set } = mount(5, isFive); // passes through the right answer
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS / 2); }); // still moving
    set(6); // keeps going
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 2); }); // then stops on 6
    expect(commit).not.toHaveBeenCalled(); // 5 was never committed
  });

  it("does nothing where nothing is graded (free play has no provider)", () => { // the sandbox
    const { commit } = mount(5, null); // no grader
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS * 2); }); // a long wait
    expect(commit).not.toHaveBeenCalled(); // nothing committed
  });

  it("a declined try (a piece still in the hand) fires again after the next change", () => { // mid-drag
    const commit = vi.fn().mockReturnValueOnce(false).mockReturnValue(true); // declines once, then answers
    const { set } = mount(5, isFive, commit); // the right answer, but a piece is being carried
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS); }); // the timer fires mid-drag
    expect(commit).toHaveBeenCalledTimes(1); // it tried, and declined
    set(4); // the piece moves...
    set(5); // ...and lands back on the right answer
    act(() => { vi.advanceTimersByTime(AUTO_COMMIT_SETTLE_MS); }); // holds still again
    expect(commit).toHaveBeenCalledTimes(2); // answered this time
  });
});
