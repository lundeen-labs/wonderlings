/**
 * AbstractPad — the ABSTRACT CPA tier shared by the five spatial activities. The
 * child sees only the number sentence (for example `6 + ☐ = 10`), drawn big, and
 * types the missing number on a large numeral pad; Done commits it.
 *
 * Grading is untouched: the commit goes through {@link answerFromEntry}, which
 * produces exactly the {@link Answer} the activity's concrete scene derives, so
 * `gradeAnswer`, misconception diagnosis and the hint ladder run as they do for
 * the concrete and pictorial tiers.
 *
 * Pad style follows FactRecall's: keys of at least 56px (64px here), tap-only, no
 * text input (so a tablet never raises its on-screen keyboard). Every key is a real
 * button, so Tab + Enter works; with focus on the pad a hardware keyboard may also
 * type digits, Backspace and Delete. Entry is up to two digits, with Back (delete one) and Clear (delete
 * all). Done stays disabled until a digit is entered.
 *
 * Hint highlight: when a hint carries any highlight, the unknown box gets the same
 * orange-and-dashed hint ring the Stage draws on slots. The ring is aria-hidden
 * (the hint panel's text announces the hint) and pulses only when motion is allowed.
 */

import { useCallback, useMemo, useState } from "react";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import { useAutoCommit } from "../player/autoCommit"; // the right number, typed and left alone, answers by itself
import { PALETTE } from "../game/palette";
import { abstractSentence, answerFromEntry, spokenSentence } from "./abstractSentence";

const INK = PALETTE.ink;
/** A key's face: cream, like the carved bark numbers on the jungle map. */
const KEY_FACE = "#FFF8E7";
const PAD_ROWS: readonly (readonly number[])[] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];
const KEY = 64; // px — above the 56px pad minimum and the 44px target minimum

const keyStyle: React.CSSProperties = {
  width: KEY,
  height: KEY,
  fontSize: 30,
  fontWeight: 900,
  borderRadius: 16,
  border: `3px solid ${INK}`,
  background: KEY_FACE,
  boxShadow: `0 4px 0 ${INK}, inset 0 2px 0 rgba(255,255,255,0.85)`,
  color: INK,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
};

export type AbstractPadProps = Pick<
  RendererProps,
  "activity" | "onAnswer" | "reducedMotion" | "calmMode" | "celebrating" | "hintHighlight"
>;

export default function AbstractPad({
  activity,
  onAnswer,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  hintHighlight,
}: AbstractPadProps) {
  const sentence = useMemo(() => abstractSentence(activity), [activity]);
  const [entry, setEntry] = useState("");
  const motion = !reducedMotion && !calmMode;

  const typeDigit = useCallback(
    (digit: number) => {
      setEntry((prev) => {
        // A lone leading zero is replaced, so "0" then "7" reads 7, not "07".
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
  // The right number typed and left alone a moment answers by itself (player/autoCommit.ts); a wrong one waits for Done.
  useAutoCommit(entry === "" ? null : answerFromEntry(activity, Number.parseInt(entry, 10)), entry, entry !== "" && !celebrating, () => {
    commit(); // the same commit Done makes
    return true; // answered
  });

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
      className="flex flex-col items-center gap-6"
    >
      <p className="sr-only" data-testid="abstract-spoken">
        {spokenSentence(sentence)}
      </p>
      <div
        data-testid="abstract-sentence"
        aria-hidden="true"
        className="flex flex-wrap items-center justify-center gap-3"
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
            <span key={i}>{t.kind === "number" ? t.value : t.symbol === "-" ? "−" : t.symbol}</span>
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
          style={{ ...keyStyle, fontSize: 26 }}
        >
          <span aria-hidden="true">⌫</span>
        </button>
      </fieldset>

      <DoneButton testId="abstract-done" onClick={commit} disabled={celebrating || entry === ""} />
    </div>
  );
}
