import { useEffect } from "react";
import { ROUND_LINES } from "../player/offerLines";
import type { RoundOffer } from "./sessionRounds";

export interface RoundCardProps {
  /** The standing offer (with the child's own last count), or the count of a round just ended. */
  offer: RoundOffer | null;
  done: { count: number } | null;
  /** Says a line in the place's animal's voice; absent with sound off. */
  speak?: (text: string) => void;
  onAnswer: (yes: boolean) => void;
  onSeen: () => void;
}

const BUTTON =
  "min-h-14 min-w-28 cursor-pointer rounded-2xl border-[3px] border-jg-ink px-4 py-2 font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-1";

/**
 * A practice round in the words row (step 3, design section 3.8): the offer for a held facts skill, with only the
 * child's own last count ("Last time: 7"), and when a round ends, only its count. No clock is shown, no score
 * against anyone, nothing won. Shown in the words row before a miss (`ActivityPlayer`'s `aside`), never over the
 * board, so it fits every screen the words row fits.
 */
export function RoundCard({ offer, done, speak, onAnswer, onSeen }: RoundCardProps) {
  const line = done ? ROUND_LINES.count(done.count) : offer ? ROUND_LINES.offer : null;
  const last = !done && offer?.lastCount ? ROUND_LINES.last(offer.lastCount) : null;
  useEffect(() => {
    if (line && speak) speak(last ? `${line} ${last}` : line);
  }, [line, last, speak]);
  if (!line) return null;
  return (
    <section data-testid="round-card" aria-label="Quick round" className="flex flex-col items-start gap-2 rounded-[24px] border-[3px] border-jg-ink bg-[#FFF9E6] px-4 py-3 text-jg-ink">
      <p className="m-0 text-lg font-bold">{line}</p>
      {last && offer?.lastCount && <p data-testid="round-last" className="m-0 text-base">Last time: {offer.lastCount}</p>}
      <span className="flex flex-wrap gap-2">
        {done ? (
          <button type="button" data-testid="round-ok" className={`${BUTTON} bg-jg-golden`} onClick={onSeen}>
            OK
          </button>
        ) : (
          <>
            <button type="button" data-testid="round-yes" className={`${BUTTON} bg-jg-golden`} onClick={() => onAnswer(true)}>
              Yes!
            </button>
            <button type="button" data-testid="round-no" className={`${BUTTON} bg-white`} onClick={() => onAnswer(false)}>
              Not now
            </button>
          </>
        )}
      </span>
    </section>
  );
}
