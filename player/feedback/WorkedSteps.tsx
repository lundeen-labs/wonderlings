import { useEffect, useState } from "react";
import type { Activity } from "../../core/types";
import { selectHint } from "../hints";

export interface WorkedStepsProps {
  /** The question worked for the child (a new skill's worked round): its worked hint's steps, right steps only. */
  example: Activity;
  audioEnabled: boolean;
  /** Says a line in the place's animal's voice (the worked hint's line is already in the narration list). */
  onSpeak?: (text: string) => void;
  /** "Your turn": the steps close and the child's own question (its near twin) is theirs to do. */
  onDone: () => void;
}

/**
 * A new skill's worked round (step 3, design section 3.5): before the child's first try, one question like theirs is
 * worked step by step, one step at a time ("Next"), then "Your turn". Shown in the words row, never over the board,
 * and only for boards that leave room for it (`player/boardStages.ts`); one step at a time keeps it short on a
 * phone. The animal acting it out on the board waits for the teacher step (step 4), which reads the same
 * `workedExample` the session serves.
 */
export function WorkedSteps({ example, audioEnabled, onSpeak, onDone }: WorkedStepsProps) {
  const hint = selectHint(example, "worked");
  const steps = hint.workedExample?.steps ?? [];
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (audioEnabled && onSpeak) onSpeak(hint.speech);
  }, [audioEnabled, onSpeak, hint.speech]);
  const last = at >= steps.length - 1;
  return (
    <section
      data-testid="worked-steps"
      aria-label="One worked for you"
      className="flex flex-col items-start gap-2 rounded-[24px] border-[3px] border-jg-ink bg-[#F5F0FF] px-4 py-3 text-jg-ink"
    >
      <p className="m-0 text-lg font-bold">
        <span aria-hidden="true">{hint.icon} </span>Watch one like it
      </p>
      {steps.length > 0 && (
        <p data-testid="worked-step" aria-live="polite" className="m-0 text-base">
          {at + 1}. {steps[at]}
        </p>
      )}
      <button
        type="button"
        data-testid={last ? "worked-your-turn" : "worked-next"}
        onClick={() => (last ? onDone() : setAt((n) => n + 1))}
        className="min-h-14 min-w-28 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-jg-golden px-4 py-2 font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-1"
      >
        {last ? "Your turn" : "Next"}
      </button>
    </section>
  );
}
