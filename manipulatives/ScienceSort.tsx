/**
 * Science touch/inspect-then-sort workbench (`science_sort`) covering:
 * `habitats`, `traits`, `materials`, `matter_states`, `landforms`, and `water_cycle`.
 * Includes expandable "Test clue" badge (`testNote`) so learners inspect evidence
 * before sorting. Commits `{ kind: "sort", bins: string[][], counts: number[] }`.
 */

import { useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import DoneButton from "../game/DoneButton";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type ScienceSortSpec = Extract<Activity, { type: "science_sort" }>;

const DOMAIN_META: Record<ScienceSortSpec["domain"], { title: string; icon: string; accent: string }> = {
  habitats: { title: "Habitat Hills", icon: "🌿", accent: "#009E73" },
  traits: { title: "Family Nest Traits", icon: "🪶", accent: "#CC79A7" },
  materials: { title: "Materials Market", icon: "🧱", accent: "#E69F00" },
  matter_states: { title: "States of Matter", icon: "💧", accent: "#56B4E9" },
  landforms: { title: "Landforms & Water", icon: "⛰️", accent: "#7a5233" },
  water_cycle: { title: "Water Cycle", icon: "☁️", accent: "#0072B2" },
};

const BIN_STYLES = [
  { border: "#0072B2", bg: "#EAF4FB", shape: "●" },
  { border: "#009E73", bg: "#E7F7F2", shape: "■" },
  { border: "#E69F00", bg: "#FFF7E3", shape: "▲" },
  { border: "#CC79A7", bg: "#FAEEF5", shape: "◆" },
] as const;

export default function ScienceSort({
  activity,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placement, setPlacement] = useState<Record<string, number>>({});
  const [openClues, setOpenClues] = useState<Record<string, boolean>>({});

  if (activity.type !== "science_sort") return null;

  const meta = DOMAIN_META[activity.domain];
  const byId = new Map(activity.items.map((it) => [it.id, it]));
  const unplaced = activity.items.filter((it) => placement[it.id] === undefined);

  const toggleClue = (id: string, note: string) => {
    setOpenClues((prev) => {
      const nextOpen = !prev[id];
      if (nextOpen) void speakText(note, "narrator");
      return { ...prev, [id]: nextOpen };
    });
  };

  const selectItem = (id: string, label: string) => {
    if (celebrating) return;
    setSelectedId((prev) => (prev === id ? null : id));
    void speakText(label, "narrator");
  };

  const placeIntoBin = (binIdx: number) => {
    if (celebrating) return;
    if (selectedId === null) {
      void speakText(activity.bins[binIdx], "narrator");
      return;
    }
    setPlacement((prev) => ({ ...prev, [selectedId]: binIdx }));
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
      data-testid="science-sort"
      data-domain={activity.domain}
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-2 py-2"
    >
      <div
        className="rounded-[24px] border-[3px] px-4 py-3 text-center shadow-[0_4px_0_var(--color-jg-ink)]"
        style={activitySurfaceStyle(activity, { borderTopWidth: 8, borderTopColor: meta.accent })}
      >
        <p className="text-sm font-black text-jg-ink/80">
          <span aria-hidden="true" className="mr-1">{meta.icon}</span>
          {meta.title}
        </p>
        <p className="text-lg font-black text-jg-ink">
          {selectedId
            ? `Tap a group bin for "${byId.get(selectedId)?.label ?? ""}"`
            : "Inspect the clue, tap an item, then tap a bin"}
        </p>
      </div>

      {/* Unplaced items tray */}
      <fieldset
        aria-label="Science cards to sort"
        data-testid="science-sort-tray"
        className="m-0 grid min-w-0 grid-cols-1 gap-2.5 rounded-[24px] border-[3px] border-dashed p-3 sm:grid-cols-2"
        style={activitySurfaceStyle(activity)}
      >
        {unplaced.length === 0 ? (
          <p className="col-span-full py-2 text-center text-base font-bold text-jg-ink/70">
            All cards placed in bins
          </p>
        ) : (
          unplaced.map((item) => {
            const active = selectedId === item.id;
            const clueOpen = Boolean(openClues[item.id]);
            return (
              <div
                key={item.id}
                className="flex flex-col gap-1.5 rounded-2xl border-[3px] p-2.5 shadow-[0_4px_0_var(--color-jg-ink)]"
                style={{
                  backgroundColor: active ? "#FFF3CC" : "#FFFFFF",
                  borderColor: "#2b2340",
                  outline: active ? "3px dashed #0072B2" : "none",
                  outlineOffset: 2,
                }}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`sci-chip-${item.id}`}
                    aria-pressed={active}
                    onClick={() => selectItem(item.id, item.label)}
                    className="min-h-14 flex-1 cursor-pointer rounded-xl px-2 text-left text-lg font-black text-jg-ink"
                  >
                    {item.label}
                  </button>
                  {item.testNote && (
                    <button
                      type="button"
                      data-testid={`sci-clue-${item.id}`}
                      aria-expanded={clueOpen}
                      aria-label={`Test clue for ${item.label}`}
                      onClick={() => toggleClue(item.id, item.testNote ?? "")}
                      className="min-h-14 min-w-14 shrink-0 cursor-pointer rounded-xl border-2 border-jg-ink bg-[#EAF4FB] px-3 text-sm font-black text-jg-ink"
                    >
                      🔍 Clue
                    </button>
                  )}
                </div>
                {item.testNote && clueOpen && (
                  <p
                    data-testid={`sci-note-${item.id}`}
                    className="rounded-xl bg-[#FBF9F4] px-3 py-2 text-sm font-bold text-jg-ink"
                  >
                    {item.testNote}
                  </p>
                )}
              </div>
            );
          })
        )}
      </fieldset>

      {/* Category bins */}
      <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-3 border-0 p-0 sm:grid-cols-2" aria-label="Science bins">
        {activity.bins.map((binLabel, idx) => {
          const style = BIN_STYLES[idx % BIN_STYLES.length];
          const placed = activity.items.filter((it) => placement[it.id] === idx);
          return (
            <div
              key={binLabel}
              className="flex flex-col gap-2 rounded-[24px] border-[3px] p-3 shadow-[0_5px_0_var(--color-jg-ink)]"
              style={{ borderColor: style.border, backgroundColor: style.bg }}
            >
              <button
                type="button"
                data-testid={`sci-bin-${idx}`}
                aria-label={`Bin ${binLabel}. ${placed.length} cards placed`}
                onClick={() => placeIntoBin(idx)}
                className="flex min-h-14 cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-jg-ink bg-white px-4 text-left text-xl font-black text-jg-ink"
              >
                <span aria-hidden="true" style={{ color: style.border }}>{style.shape}</span>
                <span>{binLabel}</span>
                <span className="ml-auto rounded-full bg-jg-ink px-2.5 py-0.5 text-sm font-black text-white">
                  {placed.length}
                </span>
              </button>
              <div className="flex min-h-14 flex-wrap gap-2">
                {placed.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`sci-placed-${item.id}`}
                    aria-label={`Remove ${item.label} from ${binLabel}`}
                    onClick={() => removeFromBin(item.id)}
                    className="min-h-14 cursor-pointer rounded-xl border-2 border-jg-ink bg-white px-3 py-1.5 text-base font-black text-jg-ink"
                  >
                    {item.label} ×
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </fieldset>

      <DoneButton testId="science-sort-done" onClick={commit} disabled={celebrating} />
    </div>
  );
}
