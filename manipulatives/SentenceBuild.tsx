/**
 * Grade 4–5 interactive sentence & passage workbench (`sentence_build`):
 * supports `build` (word-tile ordering), `grammar` (clause/word fix), and
 * `comprehend` (mini-passage + question + choice cards).
 * Zero microphone. Matches `gradeAnswer` exactly:
 * - `mode === "build" || !answerId` -> emits `{ kind: "sequence", value: string[] }`
 * - otherwise -> emits `{ kind: "choice", value: choice.id }`
 */

import { useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import DoneButton from "../game/DoneButton";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type SentenceSpec = Extract<Activity, { type: "sentence_build" }>;

const MODE_LABELS: Record<SentenceSpec["mode"], { badge: string; accent: string }> = {
  build: { badge: "Sentence Builder", accent: "#009E73" },
  grammar: { badge: "Grammar Workshop", accent: "#E69F00" },
  comprehend: { badge: "Echo Library", accent: "#0072B2" },
};

export default function SentenceBuild({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  if (activity.type !== "sentence_build") return null;

  const meta = MODE_LABELS[activity.mode];
  const allowMotion = !reducedMotion && !calmMode;
  const isSequenceMode = activity.mode === "build" || !activity.answerId;
  const builtTokens = selectedIndices.map((i) => activity.tokens[i]);

  const addToken = (idx: number) => {
    if (celebrating || selectedIndices.includes(idx)) return;
    setSelectedIndices((prev) => [...prev, idx]);
  };

  const removeAt = (pos: number) => {
    if (celebrating) return;
    setSelectedIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const commitSequence = () => {
    if (builtTokens.length === 0 && onUntouchedDone) {
      onUntouchedDone();
      return;
    }
    onAnswer({ kind: "sequence", value: builtTokens });
  };

  const chooseOption = (id: string) => {
    if (celebrating) return;
    setSelectedChoiceId(id);
    onAnswer({ kind: "choice", value: id });
  };

  return (
    <div
      data-testid="sentence-build"
      data-mode={activity.mode}
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-2 py-2"
    >
      {/* Header & mini-passage card */}
      <div
        className="flex flex-col gap-3 rounded-[26px] border-[3px] p-4 shadow-[0_5px_0_var(--color-jg-ink)]"
        style={activitySurfaceStyle(activity, { borderTopWidth: 8, borderTopColor: meta.accent })}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-black uppercase tracking-wide" style={{ color: meta.accent }}>
            {meta.badge}
          </p>
          {(activity.passage || activity.question) && (
            <button
              type="button"
              data-testid="sentence-hear"
              aria-label="Read passage and question aloud"
              onClick={() => void speakText([activity.passage, activity.question].filter(Boolean).join(" "), "narrator")}
              className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky px-3 text-xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
            >
              <span aria-hidden="true">🔊</span>
            </button>
          )}
        </div>
        {activity.passage && (
          <blockquote
            data-testid="sentence-passage"
            className="rounded-2xl border-2 border-jg-ink/20 bg-[#FBF9F4] p-4 text-lg font-medium leading-relaxed text-jg-ink"
          >
            {activity.passage}
          </blockquote>
        )}
        {activity.question && (
          <p data-testid="sentence-question" className="text-xl font-black text-jg-ink">
            {activity.question}
          </p>
        )}
      </div>

      {isSequenceMode ? (
        <>
          {/* Lined storybook sentence strip */}
          <fieldset
            aria-label="Your sentence"
            data-testid="sentence-strip"
            className="m-0 flex min-h-24 min-w-0 flex-wrap items-center gap-2 rounded-[24px] border-4 border-jg-ink bg-[#FFFDF7] p-4 shadow-[0_5px_0_var(--color-jg-ink)]"
          >
            {builtTokens.length === 0 ? (
              <p className="text-base font-bold text-jg-ink/70">Tap word tiles in order to build the sentence</p>
            ) : (
              builtTokens.map((tok, pos) => (
                <button
                  key={`${tok}-${selectedIndices[pos]}`}
                  type="button"
                  data-testid={`placed-token-${pos}`}
                  aria-label={`Remove word ${tok}`}
                  onClick={() => removeAt(pos)}
                  className="min-h-14 cursor-pointer rounded-xl border-[3px] border-jg-ink bg-[#E7F7F2] px-4 py-2 text-lg font-black text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)]"
                >
                  {tok}
                </button>
              ))
            )}
          </fieldset>

          {/* Word tile bank */}
          <fieldset
            aria-label="Word bank"
            className="m-0 flex min-w-0 flex-wrap justify-center gap-2 rounded-[24px] border-[3px] border-dashed p-4"
            style={activitySurfaceStyle(activity)}
          >
            {activity.tokens.map((tok, idx) => {
              const used = selectedIndices.includes(idx);
              return (
                <button
                  key={`${tok}-${idx}`}
                  type="button"
                  data-testid={`sentence-token-${idx}`}
                  disabled={used || celebrating}
                  onClick={() => addToken(idx)}
                  className="min-h-14 cursor-pointer rounded-xl border-[3px] border-jg-ink bg-[#FFF7E3] px-4 py-2 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-0.5 disabled:cursor-default disabled:opacity-35"
                >
                  {tok}
                </button>
              );
            })}
          </fieldset>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              data-testid="sentence-undo"
              disabled={selectedIndices.length === 0 || celebrating}
              onClick={() => setSelectedIndices((prev) => prev.slice(0, -1))}
              className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
            >
              Undo word
            </button>
            <button
              type="button"
              data-testid="sentence-clear"
              disabled={selectedIndices.length === 0 || celebrating}
              onClick={() => setSelectedIndices([])}
              className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] disabled:opacity-50"
            >
              Clear
            </button>
          </div>

          <DoneButton testId="sentence-done" onClick={commitSequence} disabled={celebrating} />
        </>
      ) : (
        <fieldset aria-label="Answer choices" className="m-0 grid min-w-0 grid-cols-1 gap-3 border-0 p-0">
          {(activity.choices ?? []).map((choice, idx) => {
            const active = selectedChoiceId === choice.id;
            return (
              <div key={choice.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  data-testid={`sentence-choice-${choice.id}`}
                  aria-pressed={active}
                  disabled={celebrating}
                  onClick={() => chooseOption(choice.id)}
                  className={`flex min-h-16 flex-1 cursor-pointer items-center gap-3 rounded-[22px] border-[3px] border-jg-ink px-4 py-3 text-left text-lg font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] active:translate-y-1 ${
                    active && allowMotion ? "jg-pop" : ""
                  }`}
                  style={{
                    backgroundColor: active ? "#FFF3CC" : idx % 2 === 0 ? "#EAF4FB" : "#E7F7F2",
                    outline: active ? "3px dashed #2b2340" : "none",
                    outlineOffset: 2,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-jg-ink bg-white text-sm font-black"
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{choice.label}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Hear choice ${choice.label}`}
                  onClick={() => void speakText(choice.label, "narrator")}
                  className="flex min-h-16 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-[20px] border-[3px] border-jg-ink bg-white text-xl text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
                >
                  <span aria-hidden="true">🔊</span>
                </button>
              </div>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
