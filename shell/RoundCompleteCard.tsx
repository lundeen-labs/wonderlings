/**
 * Calm end-of-round card shown after a 5-item visit round completes.
 * Gives clear stars earned and two large (>= 56 px) choices ("Keep playing" or "Back to map")
 * without floating celebration toasts colliding over the next activity.
 */

import { jungleButton } from "../game/environment/ui";
import type { Wonderling } from "../rewards/index";
import { OKABE_ITO } from "../world/pieces";

export interface RoundCompleteCardProps {
  /** Number of items completed in this round (typically 5). */
  roundSize: number;
  /** Newly earned Wonderlings collected during this round, if any. */
  earned: readonly Wonderling[];
  /** Optional place name for warm, specific process praise. */
  placeName?: string;
  reducedMotion?: boolean;
  calmMode?: boolean;
  onKeepPlaying: () => void;
  onBackToMap: () => void;
}

function RoundStar({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={36}
      height={36}
      viewBox="0 0 24 24"
      className="shrink-0"
    >
      <path
        d="M12 2.2 L14.9 8.1 L21.4 9 L16.7 13.6 L17.8 20 L12 17 L6.2 20 L7.3 13.6 L2.6 9 L9.1 8.1 Z"
        fill={filled ? OKABE_ITO.yellow : "#FFFFFF"}
        stroke="#2B2340"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RoundCompleteCard({
  roundSize,
  earned,
  placeName,
  reducedMotion = false,
  calmMode = false,
  onKeepPlaying,
  onBackToMap,
}: RoundCompleteCardProps) {
  const starCount = Math.max(1, roundSize);
  const friendNames = earned.map((w) => w.name);
  const motionClass = reducedMotion || calmMode ? "" : "jg-pop";

  return (
    <output
      data-testid="round-complete"
      aria-live="polite"
      className={`${motionClass} jg-plaque mx-auto my-auto flex w-full max-w-lg flex-col items-center gap-5 px-6 py-6 text-center text-jg-ink`}
    >
      <h2 className="m-0 text-2xl font-black leading-tight sm:text-3xl">
        {placeName ? `Nice work at ${placeName}!` : "Round complete!"}
      </h2>

      <fieldset
        className="m-0 flex flex-wrap items-center justify-center gap-2 border-0 p-0"
        aria-label={`${starCount} stars earned`}
      >
        {Array.from({ length: starCount }, (_, i) => (
          <RoundStar key={i} filled />
        ))}
      </fieldset>

      <p className="m-0 text-lg font-bold leading-snug">
        You finished {starCount} activities and earned {starCount} {starCount === 1 ? "star" : "stars"}!
      </p>

      {friendNames.length > 0 && (
        <p data-testid="round-earned-friends" className="m-0 rounded-2xl border-2 border-jg-ink/40 bg-white/85 px-4 py-2 text-base font-black">
          New {friendNames.length === 1 ? "friend" : "friends"}: {friendNames.join(", ")}
        </p>
      )}

      <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          data-testid="round-keep-playing"
          data-wiggle=""
          onClick={onKeepPlaying}
          className={`${jungleButton.primary} min-h-14 min-w-[10rem]`}
        >
          Keep playing
        </button>
        <button
          type="button"
          data-testid="round-back-to-map"
          data-wiggle=""
          onClick={onBackToMap}
          className={`${jungleButton.secondary} min-h-14 min-w-[10rem]`}
        >
          Back to map
        </button>
      </div>
    </output>
  );
}
