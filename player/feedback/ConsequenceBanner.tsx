/**
 * Brief, skippable consequence beat shown right after a child commits an answer,
 * describing the physical or mathematical outcome before praise or hints appear.
 * Uses Okabe-Ito colors paired with icons and text (never color alone).
 */

import type { Activity } from "../../core/types";
import { applyOp } from "../../core/math";
import { balanceAnswerValue, isBalanceTrueFalse } from "../../core/balance";
import type { Answer, Grade } from "../kernel";

/** Turn a committed answer into a short, concrete outcome sentence. */
export function describeConsequence(activity: Activity, answer: Answer, grade: Grade): string {
  switch (activity.type) {
    case "ten_frame_build":
      if (answer.kind === "count") {
        if (grade.correct) return `${answer.value} fill the frame to match ${activity.target}!`;
        return answer.value < activity.target
          ? `You placed ${answer.value}. The frame needs ${activity.target - answer.value} more.`
          : `You placed ${answer.value}. That is ${answer.value - activity.target} past ${activity.target}.`;
      }
      break;
    case "make_ten":
      if (answer.kind === "count") {
        const total = activity.addend + answer.value;
        return grade.correct
          ? `${activity.addend} and ${answer.value} make 10!`
          : `${activity.addend} and ${answer.value} make ${total}, not 10.`;
      }
      break;
    case "number_line_jump":
    case "number_path":
      if (answer.kind === "position") {
        return grade.correct
          ? `You landed right on ${activity.target}!`
          : `You landed on ${answer.value}. Target is ${activity.target}.`;
      }
      break;
    case "balance_equation":
      if (isBalanceTrueFalse(activity)) {
        return grade.correct ? "The scale agrees with you!" : "Look again at both sides of the scale.";
      }
      if (answer.kind === "count") {
        const want = balanceAnswerValue(activity);
        return grade.correct
          ? `Both sides equal ${want}. Level!`
          : `${answer.value} tips the scale away from ${want}.`;
      }
      break;
    case "fact_recall":
      if (answer.kind === "count") {
        const [a, op, b] = activity.fact;
        const expected = applyOp(a, op, b);
        return grade.correct
          ? `${a} ${op} ${b} equals ${expected}!`
          : `${answer.value} is not quite ${a} ${op} ${b}.`;
      }
      break;
    case "coin_tray":
      if (answer.kind === "count") {
        return grade.correct
          ? `Your coins add up to ${activity.targetCents} cents!`
          : `Your coins make ${answer.value} cents instead of ${activity.targetCents}.`;
      }
      break;
    case "clock_time":
      if (answer.kind === "time") {
        return grade.correct
          ? `Hands match ${answer.hour}:${String(answer.minute).padStart(2, "0")}!`
          : `Clock shows ${answer.hour}:${String(answer.minute).padStart(2, "0")}.`;
      }
      break;
    case "fraction_bar":
      if (answer.kind === "fraction") {
        return grade.correct
          ? `Your bar matches ${answer.numerator}/${answer.denominator}!`
          : `You shaded ${answer.numerator}/${answer.denominator}. Check the equal parts.`;
      }
      break;
    case "science_lab":
      return grade.correct
        ? `Result: ${activity.observeFact}`
        : "Watch what happened in the test, then try again.";
    case "word_build":
      if (answer.kind === "text" || answer.kind === "sequence") {
        const built = answer.kind === "text" ? answer.value : answer.value.join("");
        return grade.correct
          ? `Your tiles spell ${activity.targetWord}!`
          : `Your tiles make "${built}".`;
      }
      break;
    default:
      break;
  }
  return grade.correct ? "Your answer fits!" : "Let's inspect what happened.";
}

export interface ConsequenceBannerProps {
  message: string;
  correct: boolean;
  motion: boolean;
  /** Optional skip control for the consequence beat phase. */
  onSkip?: () => void;
}

export function ConsequenceBanner({ message, correct, motion, onSkip }: ConsequenceBannerProps) {
  const tone = correct
    ? "bg-[#E6F4FB] border-[#0072B2]"
    : "bg-[#FFF4E0] border-[#E69F00]";
  const icon = correct ? "✓" : "→";

  return (
    // biome-ignore lint/a11y/useSemanticElements: live status container holds a button for skippable pacing.
    <div
      role="status"
      data-testid="consequence-banner"
      data-correct={correct ? "true" : "false"}
      className={`${motion ? "slide-in " : ""}flex items-center gap-3 rounded-[20px] border-[3px] px-4 py-2 text-jg-ink ${tone}`}
    >
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-jg-ink bg-white font-black"
      >
        {icon}
      </span>
      <p className="m-0 flex-1 text-base font-bold leading-snug">{message}</p>
      {onSkip && (
        <button
          type="button"
          data-testid="consequence-skip"
          onClick={onSkip}
          className="flex min-h-14 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-white px-4 text-base font-black text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-0.5"
        >
          Next
        </button>
      )}
    </div>
  );
}
