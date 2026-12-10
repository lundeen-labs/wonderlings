/**
 * Auto-commit: a board answers by itself once the child has made it right.
 *
 * Tyler (2026-11-05): "if the kid completes the assignment, just move on to the next one. They don't need to
 * press next. Or the done. The system should automatically know when they get the right answer."
 *
 * How it works. The activity player provides {@link AutoCommitContext}: a check that says whether an answer is
 * correct (the kernel's `gradeAnswer`, the one grader). A board reports what its current answer would be on
 * every change with {@link useAutoCommit}. When that answer is correct and the board then stays unchanged for
 * {@link AUTO_COMMIT_SETTLE_MS}, the hook commits it, exactly as pressing Done would. Any change restarts the
 * wait, so a child counting past the target ("5" on the way to "7") is never cut off at 5 while still moving.
 *
 * What it never does: commit a wrong answer (a miss still needs Done, so the app never moves on with a
 * mistake), commit an untouched board, or commit twice. Free play has no provider, so nothing is graded there.
 */

import { createContext, useContext, useEffect, useRef } from "react"; // the context, and the hooks that run the settle timer
import { AUTO_COMMIT_SETTLE_MS } from "../core/constants"; // how long a correct board must stay still before it answers
import type { Answer } from "./kernel"; // the shape a board commits

/** Says whether an answer is correct for the item on screen; null where nothing is graded (free play). */
export type AutoCommitCheck = ((answer: Answer) => boolean) | null;

/** The check the activity player provides to every board inside it. */
export const AutoCommitContext = createContext<AutoCommitCheck>(null);

/**
 * Commit a board's answer by itself once it is correct and has settled.
 * Inputs: `answer`, the answer the board would commit now (null while there is none, e.g. an empty number box);
 * `changeKey`, anything that changes whenever the board changes (a scene version, the typed digits);
 * `enabled`, false while the board must not answer (e.g. untouched); `commit`, the board's own Done action, which
 * returns false to decline for now (a piece still in the hand). Returns nothing. Starts and clears one timer; commits
 * at most once per board.
 */
export function useAutoCommit(answer: Answer | null, changeKey: unknown, enabled: boolean, commit: () => boolean): void {
  const check = useContext(AutoCommitContext); // the player's grader, or null in free play
  const commitRef = useRef(commit); // the latest Done action, read when the timer fires
  commitRef.current = commit; // keep it current on every render
  const fired = useRef(false); // whether this board has already answered by itself
  const correct = enabled && check !== null && answer !== null && check(answer); // right now, would this answer be right?
  // biome-ignore lint/correctness/useExhaustiveDependencies: `changeKey` is the trigger: any board change restarts the settle wait
  useEffect(() => {
    if (!correct || fired.current) return; // not right yet, or already answered: no timer
    const id = setTimeout(() => { // wait for the board to hold still
      fired.current = commitRef.current(); // commit as Done does; a declined try (mid-drag) can fire again after the next change
    }, AUTO_COMMIT_SETTLE_MS);
    return () => clearTimeout(id); // any change (or leaving) restarts the wait
  }, [correct, changeKey]);
}
