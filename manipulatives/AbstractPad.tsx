/**
 * AbstractPad — the ABSTRACT (and BRIDGE) CPA tier shared by spatial/numeric activities.
 * Renders the number sentence (`+`, `−`, `×`, `÷`, `=`) and a large >= 56 px numeral pad.
 */
import { useCallback, useMemo, useState } from "react";
import { opSymbol } from "../core/math";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import { PALETTE } from "../game/palette";
import { abstractSentence, answerFromEntry, spokenSentence } from "./abstractSentence";
import BoardConfetti from "./BoardConfetti";

const INK = PALETTE.ink;
const KEY_FACE = "#FFF8E7";
const PAD_ROWS: readonly (readonly number[])[] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];
const KEY = 64;

const keyStyle: React.CSSProperties = {
  width: KEY,
  height: KEY,
  fontSize: 30,
  fontWeight: 900,
  borderRadius: 16,
  border: `3px solid ${INK}`,
  background: KEY_FACE,
  boxShadow: `0 4px 0 ${INK}`,
  color: INK,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
};

export type AbstractPadProps = Pick<
  RendererProps,
  "activity" | "onAnswer" | "reducedMotion" | "calmMode" | "celebrating" | "bigCelebration" | "hintHighlight" | "cpaLevel"
>;

export default function AbstractPad({
  activity,
  onAnswer,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  hintHighlight,
  cpaLevel,
}: AbstractPadProps) {
  const level = cpaLevel ?? activity.cpa;
  const sentence = useMemo(() => abstractSentence(activity), [activity]);
  const [entry, setEntry] = useState("");
  const motion = !reducedMotion && !calmMode;

  const typeDigit = useCallback(
    (digit: number) => {
      setEntry((prev) => {
        const base = prev === "0" ? "" : prev;
        return base.length >= sentence.maxDigits ? prev : base + String(digit);
      });
    },
    [sentence.maxDigits],
  );
  const back = useCallback(() => setEntry((prev) => prev.slice(0, -1)), []);
  const clear = useCallback(() => setEntry(""), []);
  const commit = useCallback(() => {
    if (entry === "" || celebrating) return;
    onAnswer(answerFromEntry(activity, Number.parseInt(entry, 10)));
  }, [activity, entry, celebrating, onAnswer]);

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (celebrating) return;
    if (/^[0-9]$/.test(ev.key)) {
      ev.preventDefault();
      typeDigit(Number(ev.key));
    } else if (ev.key === "Backspace") {
      ev.preventDefault();
      back();
    } else if (ev.key === "Delete") {
      ev.preventDefault();
      clear();
    }
  };

  return (
    <div
      data-testid="abstract-pad"
      data-activity-type={activity.type}
      data-tier={level}
      className="flex flex-col items-center gap-6"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      <p className="sr-only" data-testid="abstract-spoken">
        {spokenSentence(sentence)}
      </p>
      <div
        data-testid="abstract-sentence"
        aria-hidden="true"
        className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-[3px] border-jg-ink bg-white/90 px-5 py-2 shadow-[0_3px_0_var(--color-jg-ink)] backdrop-blur-sm"
        style={{ fontSize: 56, fontWeight: 900, color: INK, lineHeight: 1.1 }}
      >
        {sentence.tokens.map((t, i) =>
          t.kind === "unknown" ? (
            <span key={i} style={{ position: "relative", display: "inline-flex" }}>
              <span
                data-testid="abstract-unknown"
                data-highlight={hintHighlight !== undefined ? "true" : undefined}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 96,
                  height: 84,
                  padding: "0 10px",
                  borderRadius: 14,
                  border: `4px ${entry === "" ? "dashed" : "solid"} ${INK}`,
                  background: entry === "" ? "#FFFFFF" : PALETTE.lemon,
                  color: INK,
                }}
              >
                {entry === "" ? "?" : entry}
              </span>
              {hintHighlight !== undefined && (
                <span
                  aria-hidden="true"
                  data-testid="hint-ring"
                  data-pulse={motion ? "true" : "false"}
                  className={motion ? "hint-ring-pulse" : undefined}
                  style={{
                    position: "absolute",
                    inset: -12,
                    borderRadius: 20,
                    border: `6px solid ${PALETTE.orange}`,
                    outline: `2px dashed ${INK}`,
                    outlineOffset: -11,
                    pointerEvents: "none",
                  }}
                />
              )}
            </span>
          ) : (
            <span key={i}>
              {t.kind === "number" ? t.value : t.symbol === "=" ? "=" : opSymbol(t.symbol)}
            </span>
          ),
        )}
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="abstract-live">
        {entry === "" ? "" : `Your number: ${entry}`}
      </div>

      <fieldset
        aria-label="Number pad"
        style={{
          margin: 0,
          padding: 0,
          border: 0,
          minWidth: 0,
          display: "grid",
          gridTemplateColumns: `repeat(3, ${KEY}px)`,
          gap: 12,
        }}
      >
        {PAD_ROWS.flat().map((digit) => (
          <button
            key={digit}
            type="button"
            data-testid={`abstract-key-${digit}`}
            aria-label={String(digit)}
            disabled={celebrating}
            onKeyDown={onKeyDown}
            onClick={() => typeDigit(digit)}
            className="transition-transform duration-100 active:translate-y-1 active:scale-95"
            style={keyStyle}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          data-testid="abstract-clear"
          aria-label="Clear the number"
          disabled={celebrating}
          onKeyDown={onKeyDown}
          onClick={clear}
          className="transition-transform duration-100 active:translate-y-1 active:scale-95"
          style={{ ...keyStyle, fontSize: 17 }}
        >
          Clear
        </button>
        <button
          type="button"
          data-testid="abstract-key-0"
          aria-label="0"
          disabled={celebrating}
          onKeyDown={onKeyDown}
          onClick={() => typeDigit(0)}
          className="transition-transform duration-100 active:translate-y-1 active:scale-95"
          style={keyStyle}
        >
          0
        </button>
        <button
          type="button"
          data-testid="abstract-back"
          aria-label="Delete the last digit"
          disabled={celebrating}
          onKeyDown={onKeyDown}
          onClick={back}
          className="transition-transform duration-100 active:translate-y-1 active:scale-95"
          style={{ ...keyStyle, fontSize: 26 }}
        >
          <span aria-hidden="true">⌫</span>
        </button>
      </fieldset>

      <DoneButton testId="abstract-done" onClick={commit} disabled={celebrating || entry === ""} />
    </div>
  );
}
