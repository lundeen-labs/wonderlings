/**
 * Tactile letter/rime/vowel-tile workbench (`word_build`):
 * supports `blend` (Slide Rapids onset-rime), `swap` (Swap Spring), `cvc`
 * (Tile Workshop), `chain` (Word Ladder), and `vowel` (Vowel Switch / magic-e).
 * Zero microphone. Commits `{ kind: "sequence", value: placedTiles }`.
 */

import { useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import DoneButton from "../game/DoneButton";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type WordSpec = Extract<Activity, { type: "word_build" }>;

const MODE_META: Record<WordSpec["mode"], { label: string; accent: string; instruction: string }> = {
  blend: { label: "Slide Rapids", accent: "#56B4E9", instruction: "Slide the sound parts together to build the word." },
  swap: { label: "Swap Spring", accent: "#CC79A7", instruction: "Swap a sound to build the new word." },
  cvc: { label: "Tile Workshop", accent: "#E69F00", instruction: "Tap tiles to spell the word in order." },
  chain: { label: "Word Ladder", accent: "#009E73", instruction: "Climb the ladder by building the next word." },
  vowel: { label: "Vowel Switch", accent: "#0072B2", instruction: "Choose the vowel or magic-e tiles to make the word." },
};

const VOWELS = new Set(["a", "e", "i", "o", "u", "y", "ee", "ea", "oa", "ai", "ay", "oo", "igh", "a_e", "i_e", "o_e", "u_e"]);

function isVowelTile(tile: string): boolean {
  const lower = tile.toLowerCase();
  return VOWELS.has(lower) || (lower.length === 1 && "aeiou".includes(lower));
}

export default function WordBuild({
  activity,
  cpaLevel,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);

  if (activity.type !== "word_build") return null;

  const meta = MODE_META[activity.mode];
  const level = cpaLevel ?? activity.cpa;
  const isPrintTier = level === "abstract";
  const placedTiles = selectedIndices.map((i) => activity.tiles[i]);
  const builtWord = placedTiles.join("");
  const cueText = activity.cue ?? activity.targetWord;

  const addTile = (idx: number) => {
    if (celebrating || selectedIndices.includes(idx)) return;
    setSelectedIndices((prev) => [...prev, idx]);
    if (!isPrintTier) void speakText(activity.tiles[idx], "narrator");
  };

  const removeAt = (pos: number) => {
    if (celebrating) return;
    setSelectedIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const commit = () => {
    if (placedTiles.length === 0 && onUntouchedDone) {
      onUntouchedDone();
      return;
    }
    onAnswer({ kind: "sequence", value: placedTiles });
  };

  return (
    <div
      data-testid="word-build"
      data-mode={activity.mode}
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 px-2 py-2"
    >
      <div
        className="flex w-full items-center justify-between gap-3 rounded-[24px] border-[3px] px-5 py-3 shadow-[0_5px_0_var(--color-jg-ink)]"
        style={activitySurfaceStyle(activity, { borderTopWidth: 8, borderTopColor: meta.accent })}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold text-jg-ink/80">{meta.label}</p>
          <p className="text-lg font-black text-jg-ink">{activity.cue ?? meta.instruction}</p>
          {activity.startWord && (
            <p className="mt-1 inline-flex items-center gap-2 rounded-xl border-2 border-jg-ink bg-[#FFF7E3] px-3 py-0.5 text-base font-black text-jg-ink">
              <span>{activity.mode === "chain" ? "Ladder step:" : "Start word:"}</span>
              <span data-testid="word-start">{activity.startWord}</span>
              <span aria-hidden="true">→</span>
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="word-hear-cue"
          aria-label={`Hear clue ${cueText}`}
          onClick={() => void speakText(cueText, "narrator")}
          className="flex min-h-14 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-2xl text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      </div>

      {/* Build track */}
      <fieldset
        aria-label="Built word tiles"
        data-testid="word-build-track"
        className="m-0 flex min-h-24 w-full min-w-0 flex-wrap items-center justify-center gap-2 rounded-[26px] border-4 border-jg-ink bg-[#EAF4FB] px-4 py-4 shadow-[0_5px_0_var(--color-jg-ink)]"
      >
        {placedTiles.length === 0 ? (
          <p className="text-base font-bold text-jg-ink/70">Tap tiles below to build your word</p>
        ) : (
          placedTiles.map((tile, pos) => (
            <button
              key={`${tile}-${selectedIndices[pos]}`}
              type="button"
              data-testid={`placed-tile-${pos}`}
              aria-label={`Remove tile ${tile}`}
              onClick={() => removeAt(pos)}
              className="flex h-16 min-w-16 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink px-4 text-2xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
              style={{ backgroundColor: isVowelTile(tile) ? "#BFE7FA" : "#FFE4A3" }}
            >
              {tile}
            </button>
          ))
        )}
      </fieldset>

      <p aria-live="polite" data-testid="word-preview" className="text-2xl font-black tracking-wide text-jg-ink">
        {builtWord || "—"}
      </p>

      {/* Tile bank */}
      <fieldset
        aria-label="Available letter tiles"
        className="m-0 flex w-full min-w-0 flex-wrap items-center justify-center gap-2.5 rounded-[24px] border-[3px] border-dashed p-4"
        style={activitySurfaceStyle(activity)}
      >
        {activity.tiles.map((tile, idx) => {
          const used = selectedIndices.includes(idx);
          const vowel = isVowelTile(tile);
          return (
            <button
              key={`${tile}-${idx}`}
              type="button"
              data-testid={`word-tile-${idx}`}
              aria-label={`Add tile ${tile}`}
              disabled={used || celebrating}
              onClick={() => addTile(idx)}
              className="flex h-16 min-w-16 cursor-pointer items-center justify-center rounded-2xl border-[3px] px-4 text-2xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] active:translate-y-0.5 disabled:cursor-default disabled:opacity-35"
              style={{
                backgroundColor: vowel ? "#EAF4FB" : "#FFF7E3",
                borderColor: vowel ? "#0072B2" : "#E69F00",
              }}
            >
              {tile}
            </button>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          data-testid="word-undo"
          disabled={selectedIndices.length === 0 || celebrating}
          onClick={() => setSelectedIndices((prev) => prev.slice(0, -1))}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
        >
          Undo tile
        </button>
        <button
          type="button"
          data-testid="word-clear"
          disabled={selectedIndices.length === 0 || celebrating}
          onClick={() => setSelectedIndices([])}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
        >
          Clear
        </button>
      </div>

      <DoneButton testId="word-build-done" onClick={commit} disabled={celebrating} />
    </div>
  );
}
