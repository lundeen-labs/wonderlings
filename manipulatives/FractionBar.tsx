/**
 * FractionBar — interactive fraction strip manipulative for `fraction_bar`.
 * Supports:
 *   - `build`: tappable equal segments, commits `{ kind: "fraction", numerator, denominator }`.
 *   - `compare`: dual equal-width bars, commits `{ kind: "choice", value: "a" | "b" | "equal" }`.
 *   - `equivalent`: reference bar + adjustable-denominator matching bar with alignment guide.
 *   - `add_unlike`: two unlike-denominator bars + optional common-slice LCM view + sum bar.
 */
import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type FractionSpec = Extract<Activity, { type: "fraction_bar" }>;

const OK_BLUE = "#0072B2";
const OK_ORANGE = "#E69F00";
const OK_GREEN = "#009E73";

function asFraction(activity: Activity): FractionSpec {
  if (activity.type !== "fraction_bar") {
    throw new Error(`FractionBar expected fraction_bar, got ${activity.type}`);
  }
  return activity;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function StaticBar({
  numerator,
  denominator,
  color,
  label,
  subdivideTo,
}: {
  numerator: number;
  denominator: number;
  color: string;
  label: string;
  subdivideTo?: number;
}) {
  const totalParts = subdivideTo && subdivideTo % denominator === 0 ? subdivideTo : denominator;
  const filledParts = Math.round((numerator / denominator) * totalParts);
  return (
    <div className="w-full max-w-md">
      <div className="mb-1 flex items-center justify-between text-base font-black text-[#2B2340]">
        <span>{label}</span>
        <span className="tabular-nums">
          {numerator}/{denominator}
          {subdivideTo && subdivideTo !== denominator ? ` = ${filledParts}/${totalParts}` : ""}
        </span>
      </div>
      <div
        role="img"
        aria-label={`${label}: ${numerator} of ${denominator} shaded`}
        className="flex h-12 w-full overflow-hidden rounded-xl border-[3px] border-[#2B2340] bg-white"
      >
        {Array.from({ length: totalParts }, (_, i) => {
          const isMajor = subdivideTo ? (i + 1) % (totalParts / denominator) === 0 : true;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                background: i < filledParts ? color : "#FFFFFF",
                borderRight: i < totalParts - 1 ? `${isMajor ? 2.5 : 1}px ${isMajor ? "solid" : "dashed"} #2B2340` : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

const CHOICE_BTN =
  "min-h-14 min-w-28 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-white px-5 py-2 text-lg font-black text-[#2B2340] shadow-[0_5px_0_#2B2340] transition-transform duration-100 hover:scale-105 active:translate-y-1 disabled:cursor-default disabled:opacity-50";

export default function FractionBar({
  activity,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  hintHighlight,
}: RendererProps) {
  const spec = asFraction(activity);
  const otherNum = spec.otherNumerator ?? 0;
  const otherDen = spec.otherDenominator ?? spec.denominator;
  const commonDen = spec.mode === "add_unlike" ? Math.min(24, lcm(spec.denominator, otherDen)) : spec.denominator;

  const initialDen =
    spec.mode === "build"
      ? spec.denominator
      : spec.mode === "equivalent"
        ? Math.min(12, spec.denominator * 2)
        : commonDen;

  const [den, setDen] = useState<number>(initialDen);
  const [filled, setFilled] = useState<number>(0);
  const [showCommon, setShowCommon] = useState(false);

  const toggleSegment = useCallback(
    (idx: number) => {
      if (celebrating) return;
      setFilled((prev) => (prev === idx + 1 ? idx : idx + 1));
    },
    [celebrating],
  );

  const chooseCompare = useCallback(
    (value: "a" | "b" | "equal") => {
      if (celebrating) return;
      onAnswer({ kind: "choice", value });
    },
    [celebrating, onAnswer],
  );

  const commitFraction = useCallback(() => {
    if (celebrating) return;
    onAnswer({ kind: "fraction", numerator: filled, denominator: den });
  }, [celebrating, filled, den, onAnswer]);

  const hasHint = hintHighlight !== undefined;
  const motion = !reducedMotion && !calmMode;

  return (
    <div
      data-testid="fraction-bar"
      data-mode={spec.mode}
      className="flex w-full flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      {spec.mode === "compare" && (
        <>
          <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl border-[3px] p-4" style={activitySurfaceStyle(spec)}>
            <StaticBar numerator={spec.numerator} denominator={spec.denominator} color={OK_BLUE} label="Bar A" />
            <StaticBar numerator={otherNum} denominator={otherDen} color={OK_ORANGE} label="Bar B" />
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" data-testid="fraction-choose-a" aria-label="Bar A is bigger" disabled={celebrating} onClick={() => chooseCompare("a")} className={CHOICE_BTN} style={{ background: "#E6F4FB" }}>
              A is bigger
            </button>
            <button type="button" data-testid="fraction-choose-equal" aria-label="Bars are equal" disabled={celebrating} onClick={() => chooseCompare("equal")} className={CHOICE_BTN} style={{ background: "#FFF07A" }}>
              Equal
            </button>
            <button type="button" data-testid="fraction-choose-b" aria-label="Bar B is bigger" disabled={celebrating} onClick={() => chooseCompare("b")} className={CHOICE_BTN} style={{ background: "#FFF0D6" }}>
              B is bigger
            </button>
          </div>
        </>
      )}

      {spec.mode !== "compare" && (
        <>
          {spec.mode === "build" && (
            <div className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-5 py-2 text-2xl font-black">
              Shade <span className="tabular-nums">{spec.numerator}/{spec.denominator}</span>
            </div>
          )}

          {spec.mode === "equivalent" && (
            <div className="w-full max-w-md rounded-3xl border-[3px] p-4" style={activitySurfaceStyle(spec)}>
              <StaticBar numerator={spec.numerator} denominator={spec.denominator} color={OK_BLUE} label="Match this length" />
            </div>
          )}

          {spec.mode === "add_unlike" && (
            <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl border-[3px] p-4" style={activitySurfaceStyle(spec)}>
              <StaticBar
                numerator={spec.numerator}
                denominator={spec.denominator}
                color={OK_BLUE}
                label="First"
                subdivideTo={showCommon ? commonDen : undefined}
              />
              <StaticBar
                numerator={otherNum}
                denominator={otherDen}
                color={OK_ORANGE}
                label="Second"
                subdivideTo={showCommon ? commonDen : undefined}
              />
              <button
                type="button"
                data-testid="fraction-common-toggle"
                onClick={() => {
                  setShowCommon((v) => !v);
                  setDen(commonDen);
                }}
                className="min-h-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#E6F4FB] px-3 text-base font-black"
              >
                {showCommon ? "Hide common slices" : `Split into common slices (${commonDen}ths)`}
              </button>
            </div>
          )}

          <div
            className={`w-full max-w-md rounded-3xl border-[3px] p-4 ${hasHint ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${hasHint && motion ? "hint-ring-pulse" : ""}`}
            style={activitySurfaceStyle(spec)}
          >
            <div className="mb-2 flex items-center justify-between text-lg font-black">
              <span>Your bar</span>
              <span data-testid="fraction-readout" aria-live="polite" className="tabular-nums text-[#0072B2]">
                {filled}/{den}
              </span>
            </div>
            <div className="flex h-14 w-full overflow-hidden rounded-xl border-[3px] border-[#2B2340] bg-white">
              {Array.from({ length: den }, (_, i) => {
                const on = i < filled;
                return (
                  <button
                    key={i}
                    type="button"
                    data-testid={`fraction-seg-${i}`}
                    aria-label={`Part ${i + 1} of ${den}${on ? ", shaded" : ""}`}
                    aria-pressed={on}
                    disabled={celebrating}
                    onClick={() => toggleSegment(i)}
                    className="h-full flex-1 cursor-pointer transition-colors duration-100 active:opacity-80"
                    style={{
                      background: on ? OK_GREEN : "#FFFFFF",
                      border: "none",
                      borderRight: i < den - 1 ? "2.5px solid #2B2340" : "none",
                    }}
                  />
                );
              })}
            </div>

            {spec.mode !== "build" && (
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  data-testid="fraction-den-minus"
                  aria-label="Fewer slices"
                  disabled={den <= 2 || celebrating}
                  onClick={() => {
                    const next = Math.max(2, den - 1);
                    setDen(next);
                    setFilled((f) => Math.min(f, next));
                  }}
                  className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#FFEBD6] px-3 text-lg font-black disabled:opacity-40"
                >
                  − Slices
                </button>
                <span className="text-base font-black tabular-nums">{den} slices</span>
                <button
                  type="button"
                  data-testid="fraction-den-plus"
                  aria-label="More slices"
                  disabled={den >= 24 || celebrating}
                  onClick={() => setDen((d) => Math.min(24, d + 1))}
                  className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#E6F4FB] px-3 text-lg font-black disabled:opacity-40"
                >
                  + Slices
                </button>
              </div>
            )}
          </div>

          <DoneButton testId="fraction-done" onClick={commitFraction} disabled={celebrating} />
        </>
      )}
    </div>
  );
}
