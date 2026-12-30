/**
 * Interactive Elkonin phoneme boxes on Sal's plank bridge (`sound_boxes`).
 * Includes 1–2 extra planks so sound counting cannot be guessed by box count
 * (reading-engine spec rev. 4 H6). Push smooth river pebbles into slots, sweep
 * to blend, and commit `{ kind: "count", value }`. Zero microphone.
 */

import { useState } from "react";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import DoneButton from "../game/DoneButton";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

const PEBBLE_COLORS = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#56B4E9", "#D55E00"] as const;

export default function SoundBoxes({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const plankCount = activity.type === "sound_boxes"
    ? Math.max(activity.boxCount, activity.phonemes.length + 1)
    : 0;
  const [filled, setFilled] = useState<boolean[]>(() => Array.from({ length: plankCount }, () => false));
  const [sweeping, setSweeping] = useState(false);

  if (activity.type !== "sound_boxes") return null;

  const filledCount = filled.filter(Boolean).length;
  const allowMotion = !reducedMotion && !calmMode;

  const togglePlank = (idx: number) => {
    if (celebrating) return;
    setFilled((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const pushNext = () => {
    if (celebrating) return;
    const firstEmpty = filled.findIndex((v) => !v);
    if (firstEmpty === -1) return;
    setFilled((prev) => prev.map((v, i) => (i === firstEmpty ? true : v)));
  };

  const popLast = () => {
    if (celebrating) return;
    const lastFilled = filled.lastIndexOf(true);
    if (lastFilled === -1) return;
    setFilled((prev) => prev.map((v, i) => (i === lastFilled ? false : v)));
  };

  const sweepBlend = () => {
    setSweeping(true);
    void speakText(activity.word, "narrator");
    if (allowMotion) {
      window.setTimeout(() => setSweeping(false), 600);
    } else {
      setSweeping(false);
    }
  };

  const commit = () => {
    if (filledCount === 0 && onUntouchedDone) {
      onUntouchedDone();
      return;
    }
    onAnswer({ kind: "count", value: filledCount });
  };

  return (
    <div
      data-testid="sound-boxes"
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 px-2 py-2"
    >
      <div className="flex w-full items-center justify-between gap-3 rounded-[24px] border-[3px] px-5 py-3 shadow-[0_5px_0_var(--color-jg-ink)]" style={activitySurfaceStyle(activity)}>
        <div>
          <p className="text-sm font-bold text-jg-ink/80">Box Bridge · One pebble per sound</p>
          <p className="text-3xl font-black text-jg-ink" data-testid="box-word">{activity.word}</p>
        </div>
        <button
          type="button"
          data-testid="boxes-hear"
          aria-label={`Hear word ${activity.word}`}
          onClick={() => void speakText(activity.word, "narrator")}
          className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-2xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      </div>

      <fieldset
        aria-label={`Bridge planks for ${activity.word}`}
        className="m-0 flex w-full min-w-0 flex-wrap items-center justify-center gap-3 rounded-[26px] border-4 border-jg-ink bg-[#B78B5E] px-4 py-6 shadow-[0_6px_0_var(--color-jg-ink)]"
      >
        {filled.map((hasPebble, i) => (
          <button
            key={i}
            type="button"
            data-testid={`sound-box-${i}`}
            aria-pressed={hasPebble}
            aria-label={`Plank ${i + 1}: ${hasPebble ? "has pebble" : "empty"}`}
            onClick={() => togglePlank(i)}
            className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-0.5 ${
              sweeping && hasPebble && allowMotion ? "jg-pop" : ""
            }`}
            style={{ backgroundColor: hasPebble ? "#E8F4FA" : "#F3E5D0" }}
          >
            {hasPebble ? (
              <svg width="46" height="40" viewBox="0 0 46 40" aria-hidden="true">
                <ellipse
                  cx="23"
                  cy="22"
                  rx="19"
                  ry="15"
                  fill={PEBBLE_COLORS[i % PEBBLE_COLORS.length]}
                  stroke="#2b2340"
                  strokeWidth="3"
                />
                <ellipse cx="16" cy="16" rx="6" ry="3.5" fill="#FFFFFF" opacity="0.55" />
              </svg>
            ) : (
              <span aria-hidden="true" className="text-sm font-black text-jg-ink/50">
                {i + 1}
              </span>
            )}
          </button>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          data-testid="boxes-push"
          onClick={pushNext}
          disabled={filledCount >= plankCount || celebrating}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-[#0072B2] px-5 text-lg font-black text-white shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
        >
          + Push pebble
        </button>
        <button
          type="button"
          data-testid="boxes-pop"
          onClick={popLast}
          disabled={filledCount === 0 || celebrating}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
        >
          Remove pebble
        </button>
        <button
          type="button"
          data-testid="boxes-sweep"
          onClick={sweepBlend}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-[#E69F00] px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
        >
          Sweep → blend
        </button>
      </div>

      <p aria-live="polite" data-testid="boxes-count" className="text-xl font-black text-jg-ink">
        Sounds pushed: {filledCount}
      </p>

      <DoneButton testId="sound-boxes-done" onClick={commit} disabled={celebrating} />
    </div>
  );
}
