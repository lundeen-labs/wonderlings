/**
 * Sound sorting workbench (`sound_sort`) for Word Waterfall & Digraph Docks:
 * supports `initial`, `final`, `medial`, and `digraph` (`sh`, `ch`, `th`, `wh`, `ph`).
 * Tactile tap-to-select, tap-to-bin interaction (no drag required) with Okabe-Ito
 * color+shape coding and spoken feedback via `speakText`.
 * Commits `{ kind: "sort", bins: string[][], counts: number[] }` using item IDs.
 */

import { useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";
import DoneButton from "../game/DoneButton";

type SortSpec = Extract<Activity, { type: "sound_sort" }>;

const MODE_LABELS: Record<SortSpec["mode"], string> = {
  initial: "First sound",
  final: "Last sound",
  medial: "Middle sound",
  digraph: "Digraph sound",
};

const BIN_THEMES = [
  { border: "#0072B2", bg: "#EAF4FB", shape: "●" },
  { border: "#E69F00", bg: "#FFF7E3", shape: "■" },
  { border: "#009E73", bg: "#E7F7F2", shape: "▲" },
  { border: "#CC79A7", bg: "#FAEEF5", shape: "◆" },
] as const;

export default function SoundSort({
  activity,
  cpaLevel,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placement, setPlacement] = useState<Record<string, number>>({});

  if (activity.type !== "sound_sort") return null;

  const level = cpaLevel ?? activity.cpa;
  const isPrintTier = level === "abstract";
  const byId = new Map(activity.items.map((it) => [it.id, it]));
  const unplaced = activity.items.filter((it) => placement[it.id] === undefined);

  const selectChip = (id: string, word: string) => {
    if (celebrating) return;
    setSelectedId((prev) => (prev === id ? null : id));
    if (!isPrintTier) void speakText(word, "narrator");
  };

  const placeIntoBin = (binIndex: number) => {
    if (celebrating) return;
    if (selectedId === null) {
      void speakText(activity.bins[binIndex], "narrator");
      return;
    }
    setPlacement((prev) => ({ ...prev, [selectedId]: binIndex }));
    setSelectedId(null);
  };

  const removeFromBin = (id: string) => {
    if (celebrating) return;
    setPlacement((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setSelectedId(id);
  };

  const commit = () => {
    const bins = activity.bins.map((_, idx) =>
      activity.items.filter((it) => placement[it.id] === idx).map((it) => it.id),
    );
    const total = bins.reduce((sum, b) => sum + b.length, 0);
    if (total === 0 && onUntouchedDone) {
      onUntouchedDone();
      return;
    }
    onAnswer({ kind: "sort", bins, counts: bins.map((b) => b.length) });
  };

  return (
    <div
      data-testid="sound-sort"
      data-mode={activity.mode}
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-2 py-2"
    >
      <div className="rounded-[22px] border-[3px] px-4 py-2 text-center shadow-[0_4px_0_var(--color-jg-ink)]" style={activitySurfaceStyle(activity)}>
        <p className="text-sm font-bold text-jg-ink/80">{MODE_LABELS[activity.mode]}</p>
        <p className="text-lg font-black text-jg-ink">
          {selectedId
            ? `Tap a ${activity.place === "digraph_docks" ? "dock crate" : "sound pool"} for "${byId.get(selectedId)?.word ?? ""}"`
            : `Tap a word, then tap its ${activity.place === "digraph_docks" ? "dock crate" : "sound pool"}`}
        </p>
      </div>

      <fieldset
        aria-label="Words to sort"
        data-testid="sound-sort-tray"
        className="m-0 flex min-h-20 min-w-0 flex-wrap items-center justify-center gap-2 rounded-[22px] border-[3px] border-dashed p-3"
        style={activitySurfaceStyle(activity)}
      >
        {unplaced.length === 0 ? (
          <p className="text-base font-bold text-jg-ink/70">All words placed</p>
        ) : (
          unplaced.map((item) => {
            const active = selectedId === item.id;
            return (
              <div key={item.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-testid={`sort-chip-${item.id}`}
                  aria-pressed={active}
                  onClick={() => selectChip(item.id, item.word)}
                  className="min-h-14 cursor-pointer rounded-2xl border-[3px] px-4 py-2 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-0.5"
                  style={{
                    backgroundColor: active ? "#FFF3CC" : "#FFFFFF",
                    borderColor: "#2b2340",
                    outline: active ? "3px dashed #0072B2" : "none",
                    outlineOffset: 2,
                  }}
                >
                  {item.word}
                </button>
                {!isPrintTier && (
                  <button
                    type="button"
                    data-testid={`sort-hear-${item.id}`}
                    aria-label={`Hear ${item.word}`}
                    onClick={() => void speakText(item.word, "narrator")}
                    className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-lg text-jg-ink"
                  >
                    <span aria-hidden="true">🔊</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </fieldset>

      <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-3 border-0 p-0 sm:grid-cols-2" aria-label="Sound pools">
        {activity.bins.map((binLabel, idx) => {
          const theme = BIN_THEMES[idx % BIN_THEMES.length];
          const placed = activity.items.filter((it) => placement[it.id] === idx);
          return (
            <div
              key={binLabel}
              className="flex flex-col gap-2 rounded-[24px] border-[3px] p-3 shadow-[0_5px_0_var(--color-jg-ink)]"
              style={{ borderColor: theme.border, backgroundColor: theme.bg }}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid={`sound-bin-${idx}`}
                  aria-label={`Sound pool ${binLabel}. ${placed.length} words placed`}
                  onClick={() => placeIntoBin(idx)}
                  className="flex min-h-14 flex-1 cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-jg-ink bg-white px-4 text-left text-xl font-black text-jg-ink"
                >
                  <span aria-hidden="true" style={{ color: theme.border }}>{theme.shape}</span>
                  <span>{binLabel}</span>
                  <span className="ml-auto rounded-full bg-jg-ink px-2.5 py-0.5 text-sm font-black text-white">
                    {placed.length}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Hear pool ${binLabel}`}
                  onClick={() => void speakText(binLabel, "narrator")}
                  className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-white text-lg text-jg-ink"
                >
                  <span aria-hidden="true">🔊</span>
                </button>
              </div>
              <div className="flex min-h-14 flex-wrap gap-2">
                {placed.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`placed-chip-${item.id}`}
                    aria-label={`Move ${item.word} out of ${binLabel}`}
                    onClick={() => removeFromBin(item.id)}
                    className="min-h-14 cursor-pointer rounded-xl border-2 border-jg-ink bg-white px-3 py-1.5 text-base font-black text-jg-ink"
                  >
                    {item.word} ×
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </fieldset>

      <DoneButton testId="sound-sort-done" onClick={commit} disabled={celebrating} />
    </div>
  );
}
