import type { LadderState } from "../mastery/ladder";
import { StarIcon } from "../game/environment/ui";

/** Props: the endless ladder of the place being played, or null when the activity is not endless. */
export interface LevelBannerProps {
  ladder: LadderState | null;
}

/**
 * The endless-play cue, floated in the open strip between the Map button and the sound button: a star and
 * the words "Bonus play", and on a stretch level (every `challengeEvery`th) a small "Tricky one" tag
 * (restored from curriculum wave acf9defc). It shows no level number, no progress pips, no score, coins,
 * streak or timer (the Non-negotiables): the ladder's numbers stay hidden and only steer the difficulty.
 * Renders nothing when `ladder` is null.
 */
export function LevelBanner({ ladder }: LevelBannerProps) {
  if (ladder === null) return null;
  return (
    <output
      data-testid="level-banner"
      data-challenge={ladder.isChallengeLevel ? "true" : undefined}
      aria-label={ladder.isChallengeLevel ? "Bonus play: a tricky one" : "Bonus play"}
      className="pointer-events-none absolute top-2 left-1/2 z-20 inline-flex max-w-[calc(100%-10.5rem)] -translate-x-1/2 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border-[3px] border-jg-ink bg-[#FFF9E6]/95 px-2.5 py-1 text-xs font-black text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] min-[420px]:gap-2.5 min-[420px]:px-3.5 min-[420px]:text-sm short:top-1 short:px-2.5 short:py-0.5 short:text-xs"
    >
      <StarIcon size={18} />
      <span>Bonus play</span>
      {ladder.isChallengeLevel && (
        <span className="rounded-full border-2 border-jg-ink bg-jg-lemon px-1.5 py-0.5 text-[10px] leading-none min-[420px]:px-2 min-[420px]:text-[11px]">
          Tricky one
        </span>
      )}
    </output>
  );
}
