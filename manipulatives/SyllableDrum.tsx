/**
 * Syllable drum & splitter board (`syllable_drum`):
 * - `mode="clap"` (Drum Ledge, PK): tactile wooden log-drum that beats & ripples
 *   on each tap, pops beat leaves onto the ledge, and commits `{ kind: "count", value }`.
 * - `mode="split"` (Syllable Mill, G3): interactive splitter blades between letters
 *   (plus optional choice strips) committing `{ kind: "sequence", value: string[] }`.
 *
 * Zero microphone. Uses `speakText` for tap-to-hear words.
 */

import { useState } from "react";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import DoneButton from "../game/DoneButton";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

function splitByCuts(word: string, cuts: readonly number[]): string[] {
  const sorted = [...cuts].filter((c) => c > 0 && c < word.length).sort((a, b) => a - b);
  const parts: string[] = [];
  let start = 0;
  for (const idx of sorted) {
    parts.push(word.slice(start, idx));
    start = idx;
  }
  parts.push(word.slice(start));
  return parts.filter(Boolean);
}

export default function SyllableDrum({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const [beats, setBeats] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [cuts, setCuts] = useState<number[]>([]);
  const [pickedChoiceIdx, setPickedChoiceIdx] = useState<number | null>(null);

  if (activity.type !== "syllable_drum") return null;

  const allowMotion = !reducedMotion && !calmMode;
  const hearWord = () => {
    void speakText(activity.word, "narrator");
  };

  if (activity.mode === "clap") {
    const maxBeats = Math.max(8, activity.syllables.length + 3);
    const beatDrum = () => {
      if (celebrating || beats >= maxBeats) return;
      setBeats((b) => b + 1);
      setPulseKey((k) => k + 1);
    };
    const commit = () => {
      if (beats === 0 && onUntouchedDone) {
        onUntouchedDone();
        return;
      }
      onAnswer({ kind: "count", value: beats });
    };

    return (
      <div
        data-testid="syllable-drum"
        data-mode="clap"
        className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-2 py-2"
      >
        <div className="flex w-full items-center justify-between gap-3 rounded-[24px] border-[3px] px-5 py-3 shadow-[0_5px_0_var(--color-jg-ink)]" style={activitySurfaceStyle(activity)}>
          <div>
            <p className="text-sm font-bold text-jg-ink/80">Drum Ledge · Tap each beat</p>
            <p className="text-3xl font-black text-jg-ink" data-testid="drum-word">{activity.word}</p>
          </div>
          <button
            type="button"
            data-testid="drum-hear"
            aria-label={`Hear word ${activity.word}`}
            onClick={hearWord}
            className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-2xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-1"
          >
            <span aria-hidden="true">🔊</span>
          </button>
        </div>

        <button
          type="button"
          data-testid="drum-beat"
          aria-label={`Tap log drum. Beats tapped: ${beats}`}
          disabled={celebrating}
          onClick={beatDrum}
          className={`flex min-h-40 w-full max-w-xs cursor-pointer flex-col items-center justify-center rounded-[36px] border-4 border-jg-ink bg-[#B06C3A] p-4 shadow-[0_8px_0_var(--color-jg-ink)] active:translate-y-1 active:shadow-[0_3px_0_var(--color-jg-ink)] ${
            pulseKey > 0 && allowMotion ? "jg-pop" : ""
          }`}
          key={allowMotion ? pulseKey : 0}
        >
          <svg width="160" height="86" viewBox="0 0 160 86" aria-hidden="true">
            <rect x="14" y="22" width="132" height="50" rx="22" fill="#8C4F24" stroke="#2b2340" strokeWidth="4" />
            <ellipse cx="80" cy="24" rx="58" ry="16" fill="#F0D2A2" stroke="#2b2340" strokeWidth="4" />
            {pulseKey > 0 && (
              <ellipse
                cx="80"
                cy="24"
                rx={allowMotion ? 44 : 38}
                ry={allowMotion ? 11 : 9}
                fill="none"
                stroke="#0072B2"
                strokeWidth="3.5"
                strokeDasharray="6 4"
              />
            )}
            <circle cx="52" cy="52" r="5" fill="#E69F00" stroke="#2b2340" strokeWidth="2" />
            <circle cx="80" cy="55" r="5" fill="#56B4E9" stroke="#2b2340" strokeWidth="2" />
            <circle cx="108" cy="52" r="5" fill="#009E73" stroke="#2b2340" strokeWidth="2" />
          </svg>
          <span className="text-lg font-black text-white">Tap Drum ({beats})</span>
        </button>

        <div
          aria-live="polite"
          data-testid="drum-beats-strip"
          className="flex min-h-16 w-full flex-wrap items-center justify-center gap-2 rounded-2xl border-[3px] border-dashed border-jg-ink/60 bg-white/90 px-3 py-2"
        >
          {beats === 0 ? (
            <span className="text-base font-bold text-jg-ink/70">No beats yet</span>
          ) : (
            Array.from({ length: beats }, (_, i) => (
              <span
                key={i}
                data-testid={`beat-dot-${i}`}
                className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-jg-ink bg-[#009E73] text-lg font-black text-white"
              >
                {i + 1}
              </span>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-testid="drum-undo"
            onClick={() => setBeats((b) => Math.max(0, b - 1))}
            disabled={beats === 0 || celebrating}
            className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
          >
            Undo beat
          </button>
          <button
            type="button"
            data-testid="drum-reset"
            onClick={() => setBeats(0)}
            disabled={beats === 0 || celebrating}
            className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
          >
            Clear
          </button>
        </div>

        <DoneButton testId="syllable-done" onClick={commit} disabled={celebrating} />
      </div>
    );
  }

  const chars = [...activity.word];
  const toggleCut = (gapIndex: number) => {
    if (celebrating) return;
    setPickedChoiceIdx(null);
    setCuts((prev) =>
      prev.includes(gapIndex) ? prev.filter((c) => c !== gapIndex) : [...prev, gapIndex],
    );
  };

  const parts =
    pickedChoiceIdx !== null && activity.choices?.[pickedChoiceIdx]
      ? activity.choices[pickedChoiceIdx]
      : splitByCuts(activity.word, cuts);

  const commitSplit = () => {
    if (cuts.length === 0 && pickedChoiceIdx === null && onUntouchedDone) {
      onUntouchedDone();
      return;
    }
    onAnswer({ kind: "sequence", value: parts });
  };

  return (
    <div
      data-testid="syllable-drum"
      data-mode="split"
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 px-2 py-2"
    >
      <div className="flex w-full items-center justify-between gap-3 rounded-[24px] border-[3px] px-5 py-3 shadow-[0_5px_0_var(--color-jg-ink)]" style={activitySurfaceStyle(activity)}>
        <div>
          <p className="text-sm font-bold text-jg-ink/80">Syllable Mill · Split the parts</p>
          <p className="text-2xl font-black text-jg-ink">{activity.word}</p>
        </div>
        <button
          type="button"
          data-testid="drum-hear"
          aria-label={`Hear word ${activity.word}`}
          onClick={hearWord}
          className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-2xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      </div>

      <fieldset
        aria-label="Syllable splitter blades"
        className="m-0 flex min-w-0 flex-wrap items-center justify-center gap-1 rounded-[24px] border-[3px] px-3 py-4"
        style={activitySurfaceStyle(activity)}
      >
        {chars.map((ch, idx) => (
          <span key={idx} className="inline-flex items-center gap-1">
            <span className="flex h-14 min-w-11 items-center justify-center rounded-xl border-[3px] border-jg-ink bg-white px-2 text-2xl font-black text-jg-ink">
              {ch}
            </span>
            {idx < chars.length - 1 && (
              <button
                type="button"
                data-testid={`split-gap-${idx + 1}`}
                aria-pressed={cuts.includes(idx + 1)}
                aria-label={`${cuts.includes(idx + 1) ? "Remove" : "Add"} split between ${ch} and ${chars[idx + 1]}`}
                onClick={() => toggleCut(idx + 1)}
                className="flex h-14 min-w-14 cursor-pointer items-center justify-center rounded-xl border-[3px] text-xl font-black active:translate-y-0.5"
                style={{
                  backgroundColor: cuts.includes(idx + 1) ? "#0072B2" : "#FFFFFF",
                  borderColor: "#2b2340",
                  color: cuts.includes(idx + 1) ? "#FFFFFF" : "#2b2340",
                }}
              >
                <span aria-hidden="true">{cuts.includes(idx + 1) ? "✂" : "·"}</span>
              </button>
            )}
          </span>
        ))}
      </fieldset>

      <div data-testid="split-preview" aria-live="polite" className="flex flex-wrap items-center justify-center gap-2">
        {parts.map((p, i) => (
          <span
            key={`${p}-${i}`}
            className="rounded-xl border-[3px] border-jg-ink bg-[#E7F7F2] px-4 py-2 text-xl font-black text-jg-ink"
          >
            {p}
          </span>
        ))}
      </div>

      {activity.choices && activity.choices.length > 0 && (
        <fieldset className="m-0 flex w-full min-w-0 flex-wrap justify-center gap-2 border-0 p-0" aria-label="Split choices">
          {activity.choices.map((seq, i) => {
            const active = pickedChoiceIdx === i;
            return (
              <button
                key={seq.join("-")}
                type="button"
                data-testid={`split-choice-${i}`}
                aria-pressed={active}
                onClick={() => {
                  setPickedChoiceIdx(i);
                  setCuts([]);
                }}
                className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink px-4 py-2 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
                style={{ backgroundColor: active ? "#FFF3CC" : "#FFFFFF" }}
              >
                {seq.join(" · ")}
              </button>
            );
          })}
        </fieldset>
      )}

      <DoneButton testId="syllable-done" onClick={commitSplit} disabled={celebrating} />
    </div>
  );
}
