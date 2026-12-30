import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import { applyOp, opSymbol, type Op } from "../core/math";
import type { Answer, RendererProps } from "../player/kernel";
import { PALETTE } from "../game/palette";
import { PieceArt } from "../game/art";
import { type NumberLook, NUMERAL_HALO, NumberShape, NumberShapeArt, numberLookFor } from "../game/padArt";
import BoardConfetti from "./BoardConfetti";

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

function TokenArt({ look, r }: { look: NumberLook; r: number }) {
  if (look === "clam" || look === "bubble" || look === "stone") {
    return (
      <svg width={r * 2} height={r * 2} viewBox="0 0 100 100" overflow="visible" aria-hidden="true">
        <NumberShapeArt look={look} />
      </svg>
    );
  }
  return (
    <foreignObject x={0} y={0} width={r * 2} height={r * 2}>
      <PieceArt skin="coconut" w={r * 2} h={r * 2} />
    </foreignObject>
  );
}

/**
 * Concrete and pictorial tiers: the fact drawn as things to count above the equation.
 * Supports `+` (two groups), `-` (crossed-out items), `*` (equal rows/groups), and `/` (shared groups).
 */
function FactPicture({
  a,
  op,
  b,
  level,
  look,
}: {
  a: number;
  op: Op;
  b: number;
  level: "concrete" | "pictorial";
  look: NumberLook;
}) {
  const r = 13;
  const gap = r * 2 + 6;
  const group = (count: number, x0: number, crossFrom: number, key: string) =>
    Array.from({ length: count }, (_, i) => {
      const cx = x0 + (i % 5) * gap + r + 2;
      const cy = Math.floor(i / 5) * gap + r + 2;
      const crossed = i >= crossFrom;
      return (
        <g key={`${key}${i}`} opacity={crossed ? 0.45 : 1}>
          <g transform={`translate(${cx - r} ${cy - r})`}>
            <TokenArt look={look} r={r} />
          </g>
          {crossed && (
            <path d={`M${cx - r} ${cy - r}L${cx + r} ${cy + r}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          )}
        </g>
      );
    });

  if (op === "*" || op === "/") {
    const groups = op === "*" ? Math.min(6, a) : Math.max(1, Math.min(6, b));
    const perGroup = op === "*" ? Math.min(8, b) : Math.max(1, Math.min(8, Math.round(a / Math.max(1, b))));
    const itemR = 10;
    const itemGap = itemR * 2 + 4;
    const rowW = perGroup * itemGap;
    const totalH = groups * itemGap + 8;
    const label = op === "*" ? `${a} equal groups of ${b}` : `${a} shared into ${b} equal groups`;
    return (
      <svg data-testid="fact-picture" data-level={level} role="img" aria-label={label} width={rowW + 24} height={totalH}>
        {Array.from({ length: groups }, (_, g) => (
          <g key={g}>
            <rect
              x={4}
              y={g * itemGap + 2}
              width={rowW + 12}
              height={itemGap - 2}
              rx={10}
              fill={g % 2 === 0 ? "#E6F4FB" : "#FFF0D6"}
              stroke="#2B2340"
              strokeWidth={1.6}
            />
            {Array.from({ length: perGroup }, (_, i) => (
              <circle key={i} cx={14 + i * itemGap + itemR} cy={g * itemGap + itemR + 3} r={itemR - 3} fill={g % 2 === 0 ? "#0072B2" : "#E69F00"} stroke="#2B2340" strokeWidth={1.4} />
            ))}
          </g>
        ))}
      </svg>
    );
  }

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

export default function FactRecall({
  activity,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  onUntouchedDone,
  cpaLevel,
  hintHighlight,
}: FactRecallProps) {
  const spec = asFactRecall(activity);
  const level = cpaLevel ?? spec.cpa;
  const [a, op, b] = spec.fact;
  const expected = applyOp(a, op, b);
  const maxDigits = Math.abs(expected) >= 100 ? 3 : 2;
  const [input, setInput] = useState("");
  const [stale, setStale] = useState(false);

  const handleDigit = useCallback(
    (digit: number) => {
      setInput((prev) => {
        // After a submitted wrong attempt, auto-clear the stale entry on the next digit press.
        if (stale) {
          setStale(false);
          return digit.toString();
        }
        if (prev.length >= maxDigits) return prev;
        return prev + digit.toString();
      });
    },
    [maxDigits, stale],
  );

  const handleBackspace = useCallback(() => {
    setStale(false);
    setInput((prev) => prev.slice(0, -1));
  }, []);

  const handleDone = useCallback(() => {
    if (celebrating) return;
    if (input === "" && onUntouchedDone) {
      onUntouchedDone();
      return;
    }
    const value = input === "" ? -1 : parseInt(input, 10);
    setStale(true);
    onAnswer({ kind: "count", value } satisfies Answer);
  }, [celebrating, input, onUntouchedDone, onAnswer]);

  const onKeyDown = useCallback(
    (ev: React.KeyboardEvent) => {
      if (celebrating) return;
      if (/^[0-9]$/.test(ev.key)) {
        ev.preventDefault();
        handleDigit(Number(ev.key));
      } else if (ev.key === "Backspace") {
        ev.preventDefault();
        handleBackspace();
      } else if (ev.key === "Delete") {
        ev.preventDefault();
        setStale(false);
        setInput("");
      }
    },
    [celebrating, handleDigit, handleBackspace],
  );

  const sym = opSymbol(op);
  const look = numberLookFor(activity);
  const themed = look !== "plain";
  const motion = !reducedMotion && !calmMode;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: captures keyboard digits/Enter across child keypad buttons
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: captures keyboard digits/Enter across child keypad buttons
    <div
      data-testid="fact-recall"
      onKeyDown={onKeyDown}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      {level !== "abstract" && level !== "bridge" && (
        <FactPicture a={a} op={op} b={b} level={level} look={look} />
      )}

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
        {a} {sym} {b} ={" "}
        <span
          data-testid="answer-display"
          data-look={look}
          style={
            themed
              ? { position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 96, height: 96, verticalAlign: "middle", textShadow: NUMERAL_HALO }
              : {
                  position: "relative",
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
          {hintHighlight !== undefined && (
            <span
              aria-hidden="true"
              data-testid="hint-ring"
              data-pulse={motion ? "true" : "false"}
              className={motion ? "hint-ring-pulse" : undefined}
              style={{
                position: "absolute",
                inset: -10,
                borderRadius: 18,
                border: "5px solid #E69F00",
                outline: `2px dashed ${INK}`,
                outlineOffset: -9,
                pointerEvents: "none",
              }}
            />
          )}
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
            disabled={celebrating}
            onClick={() => handleDigit(digit)}
            className="transition-transform duration-100 active:translate-y-1 active:scale-95"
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
              cursor: celebrating ? "default" : "pointer",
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
          disabled={celebrating}
          onClick={handleBackspace}
          className="transition-transform duration-100 active:translate-y-1"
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
            cursor: celebrating ? "default" : "pointer",
          }}
        >
          ← Back
        </button>
        <button
          type="button"
          data-testid="fact-done"
          aria-label={`Done, submitting ${input || "nothing"}`}
          disabled={celebrating}
          onClick={handleDone}
          className="transition-transform duration-100 active:translate-y-1"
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
            cursor: celebrating ? "default" : "pointer",
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}
