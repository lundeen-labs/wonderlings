import type { SceneEvent } from "../interaction/scene";
import type { Activity, CpaLevel, HintHighlight } from "../core/types";
import { balanceHolds, balanceKey, isJudgeItem } from "../core/balance";
import { diagnose } from "./diagnose";

/**
 * What a child commits from a manipulative. Each renderer maps its interaction
 * to one of these shapes; `gradeAnswer` is the single source of truth for
 * correctness so renderers stay free of grading logic.
 */
export type Answer =
  | { kind: "count"; value: number } // ten-frame fill, fact recall, balance value
  | { kind: "position"; value: number } // number-line landing tick
  | { kind: "choice"; value: "a" | "b" | "equal" } // compare quantity
  | { kind: "truth"; value: boolean } // a true/false equation on the seesaw: does it stay level?
  | { kind: "compose"; tens: number; ones: number }; // base-ten composition

export interface Grade {
  correct: boolean;
  /** Optional misconception id for diagnostic feedback (spec §8). */
  misconceptionTag?: string;
}

/** The single interface every activity renderer implements. */
export interface RendererProps {
  activity: Activity;
  reducedMotion: boolean;
  /** Called when the child commits an answer. */
  onAnswer: (answer: Answer) => void;
  /**
   * The CPA level to render this item at. Optional and additive — when absent a
   * renderer falls back to `activity.cpa`. The policy that computes it lives in
   * `player/cpa.ts` (`effectiveLevel`); a renderer branches its visual layer on it.
   */
  cpaLevel?: CpaLevel;
  /**
   * A declarative overlay directive a renderer may honor to draw attention to the
   * relevant part of its manipulative during a hint. Optional — renderers that
   * don't support overlays simply ignore it.
   */
  hintHighlight?: HintHighlight;
  /** Calm / low-stimulation mode — the stage drops particles and celebration motion. */
  calmMode?: boolean;
  /**
   * True through the celebration beat. The board stays on screen (non-interactive)
   * and celebrates — confetti, placed pieces dance — instead of vanishing.
   */
  celebrating?: boolean;
  /**
   * Done pressed before the child moved anything. The player answers with a hint instead of
   * grading an empty board as a miss. Without it (the warm-up), an untouched board commits as usual.
   */
  onUntouchedDone?: () => void;
  /** Every pickup / drop on the board, for the guide to notice (each one counts as a touch). */
  onSceneEvent?: (ev: SceneEvent) => void;
  /**
   * True while the guide demonstrates how to play (the first item of a session): a board draws a
   * see-through piece carried to its slot and back. Renderers without a board ignore it.
   */
  demonstrating?: boolean;
  /** True through the celebration of a mastered skill: the board throws the big confetti burst. */
  bigCelebration?: boolean;
}

/**
 * Grade a committed answer against an activity. Total over the discriminated
 * union — adding an activity variant forces a case here (compile error otherwise).
 */
export function gradeAnswer(activity: Activity, answer: Answer): Grade {
  let correct: boolean;
  switch (activity.type) {
    case "ten_frame_build":
      correct = answer.kind === "count" && answer.value === activity.target;
      break;
    case "make_ten":
      // "how many more to reach ten?" — the complement of the addend.
      correct = answer.kind === "count" && answer.value === 10 - activity.addend;
      break;
    case "compare_quantity": {
      const want = activity.a > activity.b ? "a" : activity.a < activity.b ? "b" : "equal";
      correct = answer.kind === "choice" && answer.value === want;
      break;
    }
    case "base_ten_compose":
      correct = answer.kind === "compose" && answer.tens * 10 + answer.ones === activity.value;
      break;
    case "number_line_jump":
      correct = answer.kind === "position" && answer.value === activity.target;
      break;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      const result = op === "+" ? a + b : a - b;
      correct = answer.kind === "count" && answer.value === result;
      break;
    }
    case "balance_equation":
      // A true/false item is right when the child's verdict is the equation's truth; otherwise the
      // child supplies the number in the box (the stones they add), which is the answer key.
      correct = isJudgeItem(activity)
        ? answer.kind === "truth" && answer.value === balanceHolds(activity)
        : answer.kind === "count" && answer.value === balanceKey(activity);
      break;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
  // Only wrong answers carry a misconception tag; correct answers stay tag-free.
  return correct ? { correct: true } : { correct: false, misconceptionTag: diagnose(activity, answer) };
}
