import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import { useAutoCommit } from "../player/autoCommit"; // the right number, typed and left alone, answers by itself
import { PALETTE } from "../game/palette";
import { type NumberLook, NUMERAL_HALO, NumberShape, NumberShapeArt, numberLookFor } from "../game/padArt"; // each place's numbers: lily pads, clams, bubbles

const INK = PALETTE.ink;

type FactSpec = Extract<Activity, { type: "fact_recall" }>;

/** Narrow the activity union to fact_recall. */
function asFactRecall(activity: Activity): FactSpec {
  if (activity.type !== "fact_recall") {
    throw new Error(`FactRecall expected fact_recall, got ${activity.type}`);
  }
  return activity;
}

const PAD_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

export interface FactRecallProps extends RendererProps {
  testHarness?: boolean;
}

/**
 * Fact-recall manipulative — the *abstract* CPA stage for addition/subtraction
 * fluency. Shows a math fact (e.g. "3 + 5 = ?") and a child-friendly number pad.
 * The child taps digits to build their answer, then presses Done to commit.
 *
 * Design: large, legible equation, oversized tap targets (≥56px), no keyboard
 * required (pre-readers tap). A backspace clears the last digit. Done commits
 * the entered number as a `count` answer for the kernel to grade.
 */
/**
 * The concrete and pictorial tiers: the fact drawn as things to count above the equation. Adding
 * shows the two groups side by side; taking away shows the first group with the taken ones crossed
 * out. Concrete draws the place's own things (coconuts at Lily Pond, shells at Shell Beach, bubbles in Kelp
 * Forest), pictorial small dots. Rows of five, so a group reads at a glance.
 */
function FactPicture({ a, op, b, level, look }: { a: number; op: "+" | "-"; b: number; level: "concrete" | "pictorial"; look: NumberLook }) {
  const r = level === "concrete" ? 13 : 8;
  const gap = r * 2 + 6;
  const group = (count: number, x0: number, crossFrom: number, key: string) =>
    Array.from({ length: count }, (_, i) => {
      const cx = x0 + (i % 5) * gap + r + 2;
      const cy = Math.floor(i / 5) * gap + r + 2;
      const crossed = i >= crossFrom;
      return (
        <g key={`${key}${i}`} opacity={crossed ? 0.45 : 1}>
          {level === "concrete" && (look === "clam" || look === "bubble") ? (
            <g transform={`translate(${cx - r} ${cy - r})`}>
              <svg width={r * 2} height={r * 2} viewBox="0 0 100 100" overflow="visible" aria-hidden="true">
                <NumberShapeArt look={look} />
              </svg>
            </g>
          ) : (
            <circle cx={cx} cy={cy} r={r} fill={level === "concrete" ? PALETTE.bark : PALETTE.sky} stroke={INK} strokeWidth={2.5} />
          )}
          {crossed && <path d={`M${cx - r} ${cy - r}L${cx + r} ${cy + r}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />}
        </g>
      );
    });
  const width = (n: number) => Math.min(5, Math.max(1, n)) * gap;
  const rows = (n: number) => Math.max(1, Math.ceil(n / 5));
  const adding = op === "+";
  const plusW = 34;
  const total = adding ? width(a) + plusW + width(b) : width(a);
  const label = adding ? `${a} and ${b} more, to count together` : `${a}, with ${b} crossed out`;
  return (
    <svg
      data-testid="fact-picture"
      data-level={level}
      role="img"
      aria-label={label}
      width={total + 4}
      height={Math.max(rows(a), adding ? rows(b) : 0) * gap + 4}
    >
      {group(a, 0, adding ? a : a - b, "a")}
      {adding && (
        <>
          <text x={width(a) + plusW / 2} y={r + 10} textAnchor="middle" fontSize={28} fontWeight={900} fill={INK}>
            +
          </text>
          {group(b, width(a) + plusW, b, "b")}
        </>
      )}
    </svg>
  );
}

export default function FactRecall({ activity, onAnswer, cpaLevel }: FactRecallProps) {
  const spec = asFactRecall(activity);
  const level = cpaLevel ?? spec.cpa;
  const [a, op, b] = spec.fact;
  const [input, setInput] = useState("");

  const handleDigit = useCallback((digit: number) => {
    setInput((prev) => {
      // Cap at 2 digits (K-2 math never exceeds 20).
      if (prev.length >= 2) return prev;
      return prev + digit.toString();
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setInput((prev) => prev.slice(0, -1));
  }, []);

  const handleDone = useCallback(() => {
    const value = input === "" ? -1 : parseInt(input, 10);
    onAnswer({ kind: "count", value } satisfies Answer);
  }, [onAnswer, input]);

  // The right number typed and left alone a moment answers by itself (player/autoCommit.ts); a wrong one waits for Done.
  useAutoCommit(input === "" ? null : { kind: "count", value: parseInt(input, 10) }, input, input !== "", () => {
    handleDone(); // the same commit Done makes
    return true; // answered
  });

  const opSymbol = op === "+" ? "+" : "−";
  const look = numberLookFor(activity); // the place's numbers
  const themed = look !== "plain";

  return (
    <div
      data-testid="fact-recall"
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}
    >
      {level !== "abstract" && <FactPicture a={a} op={op} b={b} level={level} look={look} />}

      {/* Equation display */}
      <div
        data-testid="equation"
        style={{
          fontSize: 48,
          fontWeight: 900,
          color: INK,
          textAlign: "center",
          letterSpacing: 4,
        }}
      >
        {a} {opSymbol} {b} ={" "}
        <span
          data-testid="answer-display"
          data-look={look}
          style={
            themed
              ? { position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 96, height: 96, verticalAlign: "middle", textShadow: NUMERAL_HALO }
              : {
                  display: "inline-block",
                  minWidth: 72,
                  padding: "4px 12px",
                  borderRadius: 12,
                  border: `4px ${input ? "solid" : "dashed"} ${INK}`,
                  background: input ? PALETTE.lemon : "#FFFFFF",
                }
          }
        >
          <NumberShape look={look} lit={input !== ""} />
          <span style={{ position: "relative" }}>{input || "?"}</span>
        </span>
      </div>

      {/* Number pad */}
      <fieldset
        aria-label="Number pad"
        style={{
          margin: 0,
          padding: 0,
          border: 0,
          minWidth: 0,
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 12,
          maxWidth: 360,
        }}
      >
        {PAD_KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            data-testid={`pad-${digit}`}
            data-look={look}
            aria-label={`${digit}`}
            onClick={() => handleDigit(digit)}
            style={{
              position: "relative",
              width: themed ? 64 : 60,
              height: themed ? 64 : 60,
              fontSize: 28,
              fontWeight: 800,
              borderRadius: themed ? 32 : 16,
              border: themed ? "none" : `3px solid ${INK}`,
              background: themed ? "transparent" : "#FFF8E7",
              boxShadow: themed ? "none" : `0 4px 0 ${INK}`,
              color: INK,
              textShadow: themed ? NUMERAL_HALO : undefined,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <NumberShape look={look} />
            <span style={{ position: "relative" }}>{digit}</span>
          </button>
        ))}
      </fieldset>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          type="button"
          data-testid="fact-backspace"
          aria-label="Delete last digit"
          onClick={handleBackspace}
          style={{
            minWidth: 80,
            minHeight: 56,
            padding: "12px 20px",
            fontSize: 22,
            fontWeight: 800,
            borderRadius: 16,
            border: `3px solid ${INK}`,
            background: PALETTE.peach,
            boxShadow: `0 4px 0 ${INK}`,
            color: INK,
            cursor: "pointer",
          }}
        >
          ← Back
        </button>
        <button
          type="button"
          data-testid="fact-done"
          aria-label={`Done, submitting ${input || "nothing"}`}
          onClick={handleDone}
          style={{
            minWidth: 100,
            minHeight: 56,
            padding: "12px 28px",
            fontSize: 22,
            fontWeight: 800,
            borderRadius: 16,
            border: `3px solid ${INK}`,
            background: PALETTE.golden,
            boxShadow: `0 4px 0 ${INK}`,
            color: INK,
            cursor: "pointer",
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}
