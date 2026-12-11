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
}

/**
 * The celebration card, floating over the board while the board celebrates underneath it (confetti,
 * the placed pieces jumping, the guide's celebration, its biggest cheer for a mastered skill).
 * The machine holds the `celebrating` phase for the guide's celebration length; tap-to-continue can
 * cut it short (never a forced wait).
 *
 * Copy is **process praise** only (Dweck: praise effort and strategy, never ability): a headline
 * ("Yes! You did it." / "You worked it out!") plus a sentence that names what the child did. A
 * check mark AND words, never colour alone. Under reduced motion or calm mode the card simply
 * appears (the rise is CSS, stopped by the kill-switches).
 */
export function FeedbackBeat({ firstTry, praise, reducedMotion, calmMode, onContinue }: FeedbackBeatProps) {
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
      className={`${quiet ? "" : "praise-rise "}relative flex max-w-xl flex-col items-center justify-center gap-3 overflow-hidden rounded-[28px] border-4 border-jg-ink bg-white px-8 pb-5 pt-6 text-jg-ink`}
      style={{ boxShadow: "0 8px 0 var(--color-jg-ink), 0 18px 30px rgba(43, 35, 64, 0.18)" }}
    >
      {/* a golden ribbon across the top of the card */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-2 bg-jg-golden" />
      <p className="m-0 flex items-center gap-3 text-3xl font-black">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-jg-ink bg-jg-golden text-2xl"
        >
          ✓
        </span>
        {message}
      </p>
      {praise !== undefined && (
        <p data-testid="beat-praise" className="m-0 text-center text-xl font-bold">
          {praise}
        </p>
      )}
      <button
        type="button"
        ref={continueRef}
        data-testid="beat-continue"
        aria-label="Keep going"
        onClick={proceed}
        className="flex min-h-14 min-w-40 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-aqua px-8 text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)]"
      >
        Keep going
        <span aria-hidden="true" className="ml-2 text-2xl">
          →
        </span>
      </button>
    </div>
  );
}
