/**
 * Reading match board (`rhyme_match`) supporting:
 * - `rhyme` (Rhyme Rocks, PK)
 * - `letter` (Letter Garden, K)
 * - `sight` (Sight Word Stones, G1)
 * - `decode` (Picture Match Market, G2)
 *
 * Zero microphone / speech recognition. Tap-to-hear speaker buttons invoke
 * `speakText` so pre-readers can play independently. Commits `{ kind: "choice", value: id }`.
 */

import { useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type RhymeSpec = Extract<Activity, { type: "rhyme_match" }>;

const MODE_META: Record<RhymeSpec["mode"], { badge: string; accent: string; hint: string; shape: string }> = {
  rhyme: { badge: "Rhyme Rocks", accent: "#56B4E9", hint: "Find the word that sounds the same at the end.", shape: "●" },
  letter: { badge: "Letter Garden", accent: "#009E73", hint: "Match the letter to its sound or picture.", shape: "◆" },
  sight: { badge: "Sight Word Stones", accent: "#E69F00", hint: "Find the matching sight word stone.", shape: "■" },
  decode: { badge: "Picture Match Market", accent: "#CC79A7", hint: "Read the word and pick the match.", shape: "▲" },
};

const CHOICE_STYLES = [
  { border: "#0072B2", badge: "A", bg: "#EAF4FB" },
  { border: "#E69F00", badge: "B", bg: "#FFF7E3" },
  { border: "#009E73", badge: "C", bg: "#E7F7F2" },
  { border: "#CC79A7", badge: "D", bg: "#FAEEF5" },
  { border: "#D55E00", badge: "E", bg: "#FDEEE7" },
] as const;

function ClueArtwork({ mode, cue }: { mode: RhymeSpec["mode"]; cue: string }) {
  const accent = MODE_META[mode].accent;
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true" className="shrink-0">
      {mode === "rhyme" && (
        <>
          <ellipse cx="36" cy="48" rx="28" ry="16" fill="#56B4E9" stroke="#2b2340" strokeWidth="3" />
          <ellipse cx="36" cy="36" rx="22" ry="18" fill="#BFE7FA" stroke="#2b2340" strokeWidth="3" />
          <circle cx="24" cy="30" r="4" fill="#FFFFFF" opacity="0.8" />
        </>
      )}
      {mode === "letter" && (
        <>
          <path d="M36 10 C18 14 14 34 26 52 C32 60 40 60 46 52 C58 34 54 14 36 10Z" fill="#009E73" stroke="#2b2340" strokeWidth="3" />
          <path d="M36 16 L36 56" stroke="#2b2340" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {mode === "sight" && (
        <>
          <polygon points="18,14 54,14 64,36 54,58 18,58 8,36" fill="#E69F00" stroke="#2b2340" strokeWidth="3" />
          <polygon points="22,20 50,20 57,36 50,52 22,52 15,36" fill="#FFF3CC" />
        </>
      )}
      {mode === "decode" && (
        <>
          <rect x="10" y="18" width="52" height="40" rx="10" fill={accent} stroke="#2b2340" strokeWidth="3" />
          <rect x="16" y="24" width="40" height="28" rx="6" fill="#FFFDF7" stroke="#2b2340" strokeWidth="2" />
        </>
      )}
      <text
        x="36"
        y={mode === "decode" ? "43" : "42"}
        textAnchor="middle"
        fontSize={cue.length > 4 ? "13" : "20"}
        fontWeight="900"
        fill="#2b2340"
      >
        {cue.slice(0, 6)}
      </text>
    </svg>
  );
}

export default function RhymeMatch({
  activity,
  reducedMotion,
  calmMode,
  cpaLevel,
  celebrating,
  onAnswer,
}: RendererProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (activity.type !== "rhyme_match") return null;

  const meta = MODE_META[activity.mode];
  const level = cpaLevel ?? activity.cpa;
  const isPrintTier = level === "abstract";
  const cueSpeakText = activity.cueWord ?? activity.cue;
  const allowMotion = !reducedMotion && !calmMode;

  const hearCue = () => {
    void speakText(cueSpeakText, "narrator");
  };

  const hearChoice = (label: string, word?: string) => {
    void speakText(word ?? label, "narrator");
  };

  const pickChoice = (id: string, label: string, word?: string) => {
    if (celebrating) return;
    setSelectedId(id);
    if (!isPrintTier) void speakText(word ?? label, "narrator");
    onAnswer({ kind: "choice", value: id });
  };

  return (
    <div
      data-testid="rhyme-match"
      data-mode={activity.mode}
      data-tier={level}
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 px-2 py-2"
    >
      {/* Clue card with illustrated SVG + tap-to-hear speaker */}
      <div
        className="flex w-full items-center justify-between gap-3 rounded-[26px] border-[3px] px-4 py-3 shadow-[0_5px_0_var(--color-jg-ink)]"
        style={activitySurfaceStyle(activity, { borderTopWidth: 8, borderTopColor: meta.accent })}
      >
        <div className="flex min-w-0 items-center gap-3">
          <ClueArtwork mode={activity.mode} cue={activity.cue} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-bold text-jg-ink/80">
              <span aria-hidden="true" style={{ color: meta.accent }}>{meta.shape}</span>
              <span>{meta.badge}</span>
            </p>
            <p className="truncate text-3xl font-black text-jg-ink sm:text-4xl" data-testid="rhyme-cue">
              {activity.cue}
            </p>
            <p className="text-sm font-medium text-jg-ink/80">{meta.hint}</p>
          </div>
        </div>
        <button
          type="button"
          data-testid="rhyme-hear-cue"
          aria-label={`Hear clue ${cueSpeakText}`}
          onClick={hearCue}
          className="flex min-h-14 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-2xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-1"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      </div>

      {/* Choice cards */}
      <fieldset
        aria-label={`${meta.badge} choices`}
        className="m-0 grid w-full min-w-0 grid-cols-1 gap-3 border-0 p-0 sm:grid-cols-2"
      >
        {activity.choices.map((choice, idx) => {
          const palette = CHOICE_STYLES[idx % CHOICE_STYLES.length];
          const isSelected = selectedId === choice.id;
          return (
            <div key={choice.id} className="flex items-stretch gap-2">
              <button
                type="button"
                data-testid={`rhyme-choice-${choice.id}`}
                aria-pressed={isSelected}
                aria-label={`Choose ${choice.label}`}
                disabled={celebrating}
                onClick={() => pickChoice(choice.id, choice.label, choice.word)}
                className={`flex min-h-16 flex-1 cursor-pointer items-center gap-3 rounded-[22px] border-[3px] px-4 py-3 text-left text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)] disabled:cursor-default disabled:opacity-70 ${
                  isSelected && allowMotion ? "jg-pop" : ""
                }`}
                style={{
                  backgroundColor: isSelected ? "#FFF3CC" : palette.bg,
                  borderColor: isSelected ? "#2b2340" : palette.border,
                  outline: isSelected ? "3px dashed #2b2340" : "none",
                  outlineOffset: 2,
                }}
              >
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-jg-ink bg-white text-base font-black"
                >
                  {choice.symbol ?? palette.badge}
                </span>
                <span className="truncate">{choice.label}</span>
              </button>
              {!isPrintTier && (
                <button
                  type="button"
                  data-testid={`rhyme-hear-${choice.id}`}
                  aria-label={`Hear ${choice.word ?? choice.label}`}
                  onClick={() => hearChoice(choice.label, choice.word)}
                  className="flex min-h-16 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-[20px] border-[3px] border-jg-ink bg-white text-xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-1"
                >
                  <span aria-hidden="true">🔊</span>
                </button>
              )}
            </div>
          );
        })}
      </fieldset>
    </div>
  );
}
