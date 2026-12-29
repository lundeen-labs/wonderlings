import { WORKED_EXAMPLE_THRESHOLD } from "../core/constants";
import type { HintStep } from "../core/types";
import type { Grade } from "./kernel";

// Re-exported so existing importers (`player/hints`, `content/hintLibrary`) keep
// resolving `HintStep` through the lifecycle; the canonical type lives in core/.
export type { HintStep };

/**
 * The activity lifecycle state machine — a pure, framework-free reducer so it
 * can be exhaustively unit-tested with no React/timers/audio.
 *
 * Why this exists: today `ActivityPlayer` calls `onComplete` synchronously on a
 * correct answer, so the next activity swaps in the same React tick and no
 * feedback beat / hint / diagnosis ever gets a chance to render — the
 * "flashcard feel". This reducer inserts an explicit phase between "correct" and
 * "advance" (`celebrating` -> `advancing`) and a structured hint ladder between a
 * miss and the retry, so the caller (a future hook) can pace those beats.
 *
 * Grading is done by the CALLER, not here: `COMMIT` carries an already-computed
 * `Grade`. `firstTry` is derived from the running `missCount` (a child who
 * answers correctly with zero prior misses is first-try, including the
 * pure-help-no-miss case where they only asked for a hint).
 *
 * Design choice — diagnosing/hinting: rather than emit a transient `diagnosing`
 * phase and require a second event to reach `hinting`, a wrong `COMMIT`
 * transitions `awaitingAttempt`/`hinting` DIRECTLY to `hinting`, computing the
 * ladder step from the incremented miss count and threading the grade's
 * `misconceptionTag` through. `diagnosing` is retained in the phase union purely
 * as an optional render state the caller may project from that tag — the reducer
 * never produces it, keeping the machine minimal and total.
 */

export type ActivityPhase =
  | { name: "presenting" }
  | { name: "awaitingAttempt"; missCount: number }
  | { name: "diagnosing"; misconceptionTag?: string; missCount: number }
  | { name: "consequence"; grade: Grade; firstTry: boolean; missCount: number; misconceptionTag?: string; next: "celebrating" | "hinting" }
  | { name: "hinting"; step: HintStep; misconceptionTag?: string; missCount: number }
  | { name: "celebrating"; grade: Grade; firstTry: boolean }
  | { name: "advancing"; grade: Grade; firstTry: boolean };

export type ActivityEvent =
  | { type: "PROMPT_DONE" }
  | { type: "COMMIT"; grade: Grade; withConsequence?: boolean } // grade computed by caller; firstTry derived from missCount
  | { type: "CONSEQUENCE_DONE" }
  | { type: "HINT_REQUESTED" }
  | { type: "BEAT_DONE" }
  | { type: "RETRY" };

export function initialPhase(): ActivityPhase {
  return { name: "presenting" };
}

/**
 * Hint-ladder policy. HARD INVARIANT (spec §8): the first miss never auto-solves
 * — `ladderStep(1) !== "worked"`. Mapping: <=1 nudge, 2 strategy, 3 narrowed,
 * >= WORKED_EXAMPLE_THRESHOLD (4) worked. So a child always sees three lighter
 * scaffolds before a fully worked example.
 */
export function ladderStep(missCount: number): HintStep {
  if (missCount >= WORKED_EXAMPLE_THRESHOLD) return "worked";
  if (missCount >= 3) return "narrowed";
  if (missCount >= 2) return "strategy";
  return "nudge";
}

function resolveAfterConsequence(
  grade: Grade,
  firstTry: boolean,
  missCount: number,
  misconceptionTag?: string,
): ActivityPhase {
  if (grade.correct) {
    return { name: "celebrating", grade, firstTry };
  }
  const phase: ActivityPhase = {
    name: "hinting",
    step: ladderStep(missCount),
    missCount,
  };
  if (misconceptionTag !== undefined) phase.misconceptionTag = misconceptionTag;
  return phase;
}

function commit(missCount: number, grade: Grade, withConsequence = false): ActivityPhase {
  const firstTry = missCount === 0;
  const nextMiss = grade.correct ? missCount : missCount + 1;
  if (withConsequence) {
    const phase: ActivityPhase = {
      name: "consequence",
      grade,
      firstTry,
      missCount: nextMiss,
      next: grade.correct ? "celebrating" : "hinting",
    };
    if (grade.misconceptionTag !== undefined) phase.misconceptionTag = grade.misconceptionTag;
    return phase;
  }
  return resolveAfterConsequence(grade, firstTry, nextMiss, grade.misconceptionTag);
}

export function reduceActivity(phase: ActivityPhase, ev: ActivityEvent): ActivityPhase {
  switch (phase.name) {
    case "presenting":
      return ev.type === "PROMPT_DONE" ? { name: "awaitingAttempt", missCount: 0 } : phase;

    case "awaitingAttempt":
      switch (ev.type) {
        case "COMMIT":
          return commit(phase.missCount, ev.grade, ev.withConsequence);
        case "HINT_REQUESTED":
          return { name: "hinting", step: ladderStep(phase.missCount), missCount: phase.missCount };
        default:
          return phase;
      }

    case "consequence":
      if (ev.type === "CONSEQUENCE_DONE" || ev.type === "BEAT_DONE") {
        return resolveAfterConsequence(phase.grade, phase.firstTry, phase.missCount, phase.misconceptionTag);
      }
      return phase;

    case "hinting":
      switch (ev.type) {
        case "COMMIT":
          return commit(phase.missCount, ev.grade, ev.withConsequence);
        case "RETRY":
          return { name: "awaitingAttempt", missCount: phase.missCount };
        default:
          return phase;
      }

    case "celebrating":
      return ev.type === "BEAT_DONE"
        ? { name: "advancing", grade: phase.grade, firstTry: phase.firstTry }
        : phase;

    case "diagnosing":
    case "advancing":
      return phase;

    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}
