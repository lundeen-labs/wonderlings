import { useEffect, useRef } from "react";

/**
 * "Keep going" sits where Done was, so the second tap of a double-tap (or a held Enter's repeat)
 * would land on it and skip the celebration. It ignores activation this soon after appearing.
 */
export const CONTINUE_ARM_MS = 600;
import type { Grade } from "../kernel";

export interface FeedbackBeatProps {
  grade: Grade;
  /** First-try success vs. worked-out-after-misses — drives the process-praise copy. */
  firstTry: boolean;
  /** The specific process praise for this item ("Wow! You put in 7 bananas, one at a time!"). */
  praise?: string;
  reducedMotion: boolean;
  calmMode: boolean;
  /** Tap-to-continue — cuts the celebration beat short (→ machine.skipBeat). */
  onContinue: () => void;
  /** Smaller type and padding, for a phone (the card sits in the words row, not over the board). */
  compact?: boolean;
}

/**
 * The celebration card, in the play screen's words row beside the board while the board celebrates (confetti,
 * the placed pieces jumping, the guide's celebration, its biggest cheer for a mastered skill).
 * The machine holds the `celebrating` phase for the guide's celebration length; tap-to-continue can
 * cut it short (never a forced wait).
 *
 * Copy is **process praise** only (Dweck: praise effort and strategy, never ability): a headline
 * ("Yes! You did it." / "You worked it out!") plus a sentence that names what the child did. A
 * check mark AND words, never colour alone. Under reduced motion or calm mode the card simply
 * appears (the rise is CSS, stopped by the kill-switches).
 */
export function FeedbackBeat({ firstTry, praise, reducedMotion, calmMode, onContinue, compact = false }: FeedbackBeatProps) {
  const quiet = reducedMotion || calmMode;
  // The board goes inert under the card, so move focus here (never lose it to <body>).
  const continueRef = useRef<HTMLButtonElement>(null);
  const shownAt = useRef(performance.now());
  useEffect(() => {
    continueRef.current?.focus({ preventScroll: true });
  }, []);
  const proceed = () => {
    if (performance.now() - shownAt.current >= CONTINUE_ARM_MS) onContinue();
  };
  const message = firstTry ? "Yes! You did it." : "You worked it out!";

  return (
    // biome-ignore lint/a11y/useSemanticElements: <output> only allows phrasing content, and this live region holds block children.
    <div
      role="status"
      data-feedback="celebrating"
      data-burst={quiet ? "off" : "on"}
      className={`${quiet ? "" : "praise-rise "}relative flex max-w-xl overflow-hidden border-4 border-jg-ink bg-white text-jg-ink ${compact ? "flex-row flex-wrap items-center gap-x-3 gap-y-1 rounded-[22px] px-3 pb-2 pt-3" : "flex-col items-center justify-center gap-3 rounded-[28px] px-8 pb-5 pt-6"}`}
      style={{ boxShadow: compact ? "0 4px 0 var(--color-jg-ink)" : "0 8px 0 var(--color-jg-ink), 0 18px 30px rgba(43, 35, 64, 0.18)" }}
    >
      {/* a golden ribbon across the top of the card */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-2 bg-jg-golden" />
      <p className={`m-0 flex items-center gap-3 font-black ${compact ? "text-xl" : "text-3xl"}`}>
        <span
          aria-hidden="true"
          className={`flex items-center justify-center rounded-full border-[3px] border-jg-ink bg-jg-golden ${compact ? "h-9 w-9 text-xl" : "h-11 w-11 text-2xl"}`}
        >
          ✓
        </span>
        {message}
      </p>
      {praise !== undefined && (
        <p data-testid="beat-praise" className={`m-0 font-bold ${compact ? "text-base" : "text-center text-xl"}`}>
          {praise}
        </p>
      )}
      <button
        type="button"
        ref={continueRef}
        data-testid="beat-continue"
        aria-label="Keep going"
        onClick={proceed}
        className={`flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-aqua font-black ${compact ? "px-4 text-lg" : "min-w-40 px-8 text-xl"} text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)]`}
      >
        Keep going
        <span aria-hidden="true" className="ml-2 text-2xl">
          →
        </span>
      </button>
    </div>
  );
}
