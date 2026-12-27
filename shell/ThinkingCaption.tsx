import { useState } from "react";
import type { Thinking } from "./sessionPick";

/** Props: the thinking question the current question carries, or none, and how to say it. */
export interface ThinkingCaptionProps {
  thinking?: Thinking;
  /** Says the line in the place's animal's voice; absent with sound off. */
  onHear?: (line: string) => void;
  /** A reason picked or a reason built (2nd-5th grade forms; step 5 grades it). */
  onReason?: (reason: string) => void;
}

const HEAR_BUTTON =
  "pointer-events-auto inline-flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-full border-[3px] border-jg-ink bg-jg-mint text-xl text-jg-ink";
const CHOICE_BUTTON =
  "pointer-events-auto min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink px-3 py-1 text-sm font-bold text-jg-ink";

/**
 * The thinking question's line on the play screen (step 3: about 1 question in 5), floated under the top strip: the
 * step name and the place's "child thinks" line. K-1 hear it read by the place's animal after the ask (`thenSay`
 * in `ActivityPlayer`) and answer on the board; 2nd-3rd grade hear it when they ask (the speaker button) and pick
 * from 2 or 3 reasons; 4th-5th hear it on a tap and build the reason from its parts, tapped in order. The reasons
 * and parts arrive with step 5's content, which also grades them (`onReason`). Nothing when absent.
 */
export function ThinkingCaption({ thinking, onHear, onReason }: ThinkingCaptionProps) {
  const [built, setBuilt] = useState<string[]>([]);
  if (!thinking) return null;
  const { choices, form } = thinking;
  const pick = (choice: string) => {
    if (form === "pick_reason") return onReason?.(choice);
    const next = [...built, choice];
    setBuilt(next);
    if (next.length === choices?.length) onReason?.(next.join(" "));
  };
  return (
    <output
      data-testid="thinking-caption"
      data-step={thinking.step}
      data-form={form}
      className="pointer-events-none absolute top-12 left-1/2 z-20 flex max-w-[min(90%,32rem)] -translate-x-1/2 flex-col items-center gap-1 rounded-2xl border-[3px] border-jg-ink bg-[#FFF9E6]/95 px-3 py-1 text-center text-sm font-bold text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] short:top-10 short:text-xs"
    >
      <span className="flex items-center gap-2">
        {thinking.line}
        {thinking.readAloud !== "always" && onHear && (
          <button type="button" data-testid="thinking-hear" aria-label="Hear it" className={HEAR_BUTTON} onClick={() => onHear(thinking.line)}>
            <span aria-hidden="true">🔊</span>
          </button>
        )}
      </span>
      {choices && (
        <span className="flex flex-wrap justify-center gap-2">
          {choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              data-testid={`thinking-choice-${i}`}
              disabled={built.includes(choice)}
              className={`${CHOICE_BUTTON} ${built.includes(choice) ? "bg-jg-mint" : "bg-white"}`}
              onClick={() => pick(choice)}
            >
              {choice}
            </button>
          ))}
        </span>
      )}
    </output>
  );
}
