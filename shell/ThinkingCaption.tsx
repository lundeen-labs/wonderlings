import type { Thinking } from "./sessionPick";

/** Props: the thinking question the current question carries, or none. */
export interface ThinkingCaptionProps {
  thinking?: Thinking;
}

/**
 * The thinking question's line on the play screen (step 3: about 1 question in 5), floated under the top strip:
 * the step name and the place's "child thinks" line, answered on the board as usual (K-1 tap or move). On screen
 * only: the place's animal will ask it aloud in a later step, so no narration line is added. Nothing when absent.
 */
export function ThinkingCaption({ thinking }: ThinkingCaptionProps) {
  if (!thinking) return null;
  return (
    <output
      data-testid="thinking-caption"
      data-step={thinking.step}
      className="pointer-events-none absolute top-12 left-1/2 z-20 max-w-[min(90%,32rem)] -translate-x-1/2 rounded-2xl border-[3px] border-jg-ink bg-[#FFF9E6]/95 px-3 py-1 text-center text-sm font-bold text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] short:top-10 short:text-xs"
    >
      {thinking.line}
    </output>
  );
}
