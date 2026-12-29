/**
 * Calm breathing support shown after a third miss (extracted from `ActivityPlayer.tsx`).
 * Speaks its calming instruction aloud for pre-readers, and uses the place's own guide
 * outside the Jungle so Zen the Sloth never bleeds into other lands.
 */

import { useEffect } from "react";
import { SHOW_PLAY_GUIDES } from "../../core/constants";
import { Character, type AnimalId } from "../../game/characters";
import { CALMER } from "../../game/guides";
import { PALETTE } from "../../game/palette";

export const CALM_BREATH_LINE = "Let's take a slow breath together. Breathe in, and out. Then we'll try again.";

export interface CalmBreathProps {
  misses: number;
  motion: boolean;
  reducedMotion: boolean;
  calm: boolean;
  audioEnabled: boolean;
  /** Place's own guide outside the Jungle; defaults to Zen inside the Jungle. */
  guide?: AnimalId;
  /** Whether this activity lives inside Wonderlings Jungle (controls Zen attribution). */
  inJungle: boolean;
  onSpeak?: (text: string) => void;
}

export function CalmBreath({
  misses,
  motion,
  reducedMotion,
  calm,
  audioEnabled,
  guide,
  inJungle,
  onSpeak,
}: CalmBreathProps) {
  const speaker = inJungle ? CALMER : (guide ?? CALMER);
  const message = inJungle ? `Zen says: ${CALM_BREATH_LINE}` : CALM_BREATH_LINE;

  useEffect(() => {
    if (audioEnabled && onSpeak) onSpeak(CALM_BREATH_LINE);
  }, [audioEnabled, onSpeak, misses]);

  return (
    <div
      data-testid="zen-support"
      data-animal={SHOW_PLAY_GUIDES ? speaker : undefined}
      className={`${motion ? "slide-in " : ""}flex items-center gap-4 rounded-[24px] border-[3px] border-jg-ink bg-[#EEF9F4] px-4 py-2 text-jg-ink`}
    >
      <div
        aria-hidden="true"
        className="relative shrink-0"
        style={{ width: SHOW_PLAY_GUIDES ? 76 : 40, height: SHOW_PLAY_GUIDES ? 76 : 40 }}
      >
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 92 92" style={{ position: "absolute", inset: 0 }}>
          <circle className={motion ? "zen-breath" : undefined} cx={46} cy={50} r={42} fill={PALETTE.mint} />
        </svg>
        {SHOW_PLAY_GUIDES && (
          <div style={{ position: "relative" }}>
            <Character animal={speaker} state="support" pulse={misses} size={76} reducedMotion={reducedMotion} calm={calm} />
          </div>
        )}
      </div>
      <p className="m-0 flex-1 text-lg font-bold">{message}</p>
      {audioEnabled && onSpeak && (
        <button
          type="button"
          data-testid="calm-breath-replay"
          aria-label="Hear the breathing step"
          onClick={() => onSpeak(CALM_BREATH_LINE)}
          className="flex min-h-14 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-full border-[3px] border-jg-ink bg-white text-xl text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:scale-95"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      )}
    </div>
  );
}
