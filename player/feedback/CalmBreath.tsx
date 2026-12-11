import type { AnimalId } from "../../game/characters";
import { castInfo } from "../../game/characters/roster"; // any drawn animal's name
import { PALETTE } from "../../game/palette";

export interface CalmBreathProps {
  /**
   * Who offers the breath, by name only: in play this is the place's own guide, already drawn in the
   * corner in its `support` pose, so the card never draws a second copy. Null for the narrator's words
   * (a caller with no place; `ActivityPlayer` always has one).
   */
  speaker: AnimalId | null;
  /** Whether the breathing circle and slide-in move (off under reduced motion or calm mode). */
  motion: boolean;
}

/**
 * The calm-down moment after a third miss: one slow breath together (the spec's 4 s extended support).
 * The card is the breathing circle and the words; the animal is the place's guide in the corner, whose
 * bubble this sits in. No single animal calms the child across the game (Zen the Sloth lives in Hammock
 * Hollow only, 2026-12-10).
 */
export function CalmBreath({ speaker, motion }: CalmBreathProps) {
  const words = "let's take a slow breath together. Breathe in… and out. Then we'll try again.";
  return (
    <div
      data-testid="calm-support"
      data-speaker={speaker ?? "narrator"}
      className={`${motion ? "slide-in " : ""}flex items-center gap-4 rounded-[24px] border-[3px] border-jg-ink bg-[#EEF9F4] px-4 py-2 text-jg-ink`}
    >
      <svg aria-hidden="true" className="shrink-0" width={76} height={76} viewBox="0 0 92 92">
        <circle className={motion ? "calm-breath" : undefined} cx={46} cy={50} r={42} fill={PALETTE.mint} />
      </svg>
      <p className="m-0 text-lg font-bold">{speaker ? `${castInfo(speaker).name} says: ${words}` : words.charAt(0).toUpperCase() + words.slice(1)}</p>
    </div>
  );
}
