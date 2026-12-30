/**
 * Interactive science inquiry workbench (`science_lab`).
 * Implements Predict -> Run Experiment -> Observe Animated SVG Consequence -> Explain.
 * Every outcome resolves deterministically via `scenes/sim/scienceSim.ts`.
 * Commits `{ kind: "simRun", optionId, explainId }` matching `player/kernel.ts`.
 */

import { useState } from "react";
import type { RendererProps } from "../player/kernel";
import { speakText } from "../audio/narration";
import { SIM_CATALOG, simulateScienceRun, type SimOutcome } from "../scenes/sim/scienceSim";
import DoneButton from "../game/DoneButton";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

function SimVisual({ outcome, allowMotion }: { outcome: SimOutcome; allowMotion: boolean }) {
  const tr = allowMotion ? "all 450ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
  const pct = outcome.levelPct;

  switch (outcome.sim) {
    case "push_pull":
    case "ramp_target": {
      const cartX = 24 + (pct / 100) * 212;
      const isRamp = outcome.sim === "ramp_target";
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#FBF5E8" stroke="#2b2340" strokeWidth="3" />
          {isRamp ? (
            <polygon points="16,42 16,96 104,96" fill="#D4A373" stroke="#2b2340" strokeWidth="2.5" />
          ) : null}
          <line x1="16" y1="96" x2="284" y2="96" stroke="#2b2340" strokeWidth="4" strokeLinecap="round" />
          <line x1="176" y1="44" x2="176" y2="96" stroke="#009E73" strokeWidth="3" />
          <polygon points="176,44 202,52 176,60" fill="#009E73" stroke="#2b2340" strokeWidth="2" />
          <g style={{ transform: `translateX(${cartX}px)`, transition: tr }}>
            <rect x="-18" y="66" width="36" height="22" rx="6" fill="#E69F00" stroke="#2b2340" strokeWidth="3" />
            <circle cx="-10" cy="92" r="6" fill="#2b2340" />
            <circle cx="10" cy="92" r="6" fill="#2b2340" />
          </g>
        </svg>
      );
    }

    case "sun_shade": {
      const shaded = outcome.visualState !== "high";
      const barFill = outcome.visualState === "high" ? "#D55E00" : outcome.visualState === "mid" ? "#E69F00" : "#56B4E9";
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#EAF4FB" stroke="#2b2340" strokeWidth="3" />
          <circle cx="248" cy="28" r="18" fill="#F0E442" stroke="#2b2340" strokeWidth="2.5" />
          <rect x="0" y="88" width="300" height="32" fill={shaded ? "#9FD5B9" : "#F6D186"} />
          {shaded && <><rect x="86" y="42" width="118" height="14" rx="7" fill="#009E73" stroke="#2b2340" strokeWidth="2.5" /><line x1="145" y1="56" x2="145" y2="90" stroke="#7a5233" strokeWidth="5" /><ellipse cx="145" cy="92" rx="52" ry="8" fill="#2b2340" opacity="0.2" /></>}
          <rect x="30" y="24" width="22" height="58" rx="11" fill="#FFFFFF" stroke="#2b2340" strokeWidth="2.5" />
          <rect x="34" y={76 - (pct / 100) * 46} width="14" height={Math.max(8, (pct / 100) * 46)} rx="7" fill={barFill} style={{ transition: tr }} />
          <text x="60" y="56" fontSize="13" fontWeight="900" fill="#2b2340">{outcome.relativeTag}</text>
        </svg>
      );
    }

    case "heat_change": {
      const barFill = outcome.visualState === "high" ? "#D55E00" : outcome.visualState === "low" ? "#56B4E9" : "#E69F00";
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#FFFDF7" stroke="#2b2340" strokeWidth="3" />
          <rect x="44" y="64" width="212" height="24" rx="10" fill="#C9A882" stroke="#2b2340" strokeWidth="3" />
          <rect x="64" y="38" width={outcome.visualState === "high" ? 172 : 112} height="26" rx="10" fill={barFill} stroke="#2b2340" strokeWidth="3" style={{ transition: tr }} />
          <text x="150" y="56" textAnchor="middle" fontSize="13" fontWeight="900" fill={outcome.visualState === "low" ? "#2b2340" : "#FFFFFF"}>
            {outcome.relativeTag}
          </text>
          <text x="150" y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2b2340">Relative warmth bar</text>
        </svg>
      );
    }

    case "light_beam": {
      const endX = outcome.visualState === "blocked" ? 148 : 278;
      const beamOpacity = outcome.visualState === "soft" ? 0.45 : outcome.visualState === "blocked" ? 0.9 : 0.85;
      const shieldFill = outcome.visualState === "clear" ? "#BFE7FA" : outcome.visualState === "soft" ? "#F7E9B9" : "#7a5233";
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#2b2340" stroke="#2b2340" strokeWidth="3" />
          <rect x="20" y="44" width="38" height="32" rx="8" fill="#E69F00" stroke="#FFFFFF" strokeWidth="2.5" />
          <polygon points={`58,50 ${endX},26 ${endX},94 58,70`} fill="#F0E442" opacity={beamOpacity} style={{ transition: tr }} />
          <rect x="148" y="20" width="16" height="80" rx="4" fill={shieldFill} stroke="#FFFFFF" strokeWidth="2" />
          {outcome.visualState === "blocked" && (
            <rect x="172" y="26" width="96" height="68" rx="8" fill="#181326" opacity="0.85" />
          )}
          <text x="150" y="112" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">{outcome.relativeTag}</text>
        </svg>
      );
    }

    case "sound_signal": {
      const rings = outcome.visualState === "high" ? 4 : outcome.visualState === "mid" ? 2 : 1;
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#FAEEF5" stroke="#2b2340" strokeWidth="3" />
          <ellipse cx="64" cy="60" rx="22" ry="30" fill="#CC79A7" stroke="#2b2340" strokeWidth="3" />
          {Array.from({ length: rings }, (_, i) => (
            <path
              key={i}
              d={`M ${102 + i * 32} ${42 - i * 8} Q ${120 + i * 32} 60 ${102 + i * 32} ${78 + i * 8}`}
              fill="none"
              stroke="#0072B2"
              strokeWidth={4 - i * 0.5}
              strokeLinecap="round"
              style={{ transition: tr }}
            />
          ))}
          <text x="200" y="106" textAnchor="middle" fontSize="12" fontWeight="900" fill="#2b2340">{outcome.relativeTag}</text>
        </svg>
      );
    }

    case "plant_needs":
    case "fair_plant_test": {
      const stemH = 18 + (pct / 100) * 44;
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#E7F7F2" stroke="#2b2340" strokeWidth="3" />
          <rect x="118" y="76" width="64" height="30" rx="6" fill="#D55E00" stroke="#2b2340" strokeWidth="3" />
          <line x1="150" y1="76" x2="150" y2={76 - stemH} stroke="#009E73" strokeWidth="6" strokeLinecap="round" style={{ transition: tr }} />
          <ellipse cx="136" cy={78 - stemH * 0.7} rx="14" ry="8" fill="#009E73" stroke="#2b2340" strokeWidth="2" transform={`rotate(-20 136 ${78 - stemH * 0.7})`} />
          <ellipse cx="164" cy={78 - stemH * 0.85} rx="14" ry="8" fill="#009E73" stroke="#2b2340" strokeWidth="2" transform={`rotate(20 164 ${78 - stemH * 0.85})`} />
          <text x="150" y="116" textAnchor="middle" fontSize="11" fontWeight="900" fill="#2b2340">{outcome.relativeTag}</text>
        </svg>
      );
    }

    case "weather_forecast": {
      const ready = outcome.visualState === "high";
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#EAF4FB" stroke="#2b2340" strokeWidth="3" />
          <ellipse cx="110" cy="30" rx="34" ry="18" fill="#9CB8CE" stroke="#2b2340" strokeWidth="2.5" />
          <ellipse cx="144" cy="28" rx="28" ry="16" fill="#B5CCE0" stroke="#2b2340" strokeWidth="2.5" />
          {[96, 118, 140, 162].map((x) => (
            <line key={x} x1={x} y1="48" x2={x - 8} y2="66" stroke="#0072B2" strokeWidth="3" strokeLinecap="round" />
          ))}
          <path d={ready ? "M110 74 Q150 48 190 74 Z" : "M128 84 Q150 76 172 84 Z"} fill={ready ? "#E69F00" : "#D55E00"} stroke="#2b2340" strokeWidth="2.5" style={{ transition: tr }} />
          <line x1="150" y1="74" x2="150" y2="104" stroke="#2b2340" strokeWidth="3" />
          <text x="235" y="72" textAnchor="middle" fontSize="12" fontWeight="900" fill="#2b2340">{ready ? "Dry & ready" : "Needs gear"}</text>
        </svg>
      );
    }

    case "sky_cycle": {
      const isNight = outcome.visualState === "night";
      const isDusk = outcome.visualState === "dusk";
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={outcome.headline}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill={isNight ? "#1E2240" : isDusk ? "#F7C59F" : "#8FD3F4"} stroke="#2b2340" strokeWidth="3" />
          <path d="M 32 96 Q 150 4 268 96" fill="none" stroke={isNight ? "#FFFFFF" : "#2b2340"} strokeWidth="2" strokeDasharray="6 6" opacity="0.6" />
          {isNight && (
            <>
              <circle cx="70" cy="30" r="3" fill="#F0E442" />
              <circle cx="210" cy="24" r="3.5" fill="#F0E442" />
              <circle cx="242" cy="48" r="2.5" fill="#FFFFFF" />
              <circle cx="150" cy="40" r="16" fill="#F0E442" stroke="#FFFFFF" strokeWidth="2" />
            </>
          )}
          {!isNight && (
            <circle cx={isDusk ? 228 : 150} cy={isDusk ? 72 : 34} r="18" fill="#F0E442" stroke="#2b2340" strokeWidth="2.5" style={{ transition: tr }} />
          )}
          <rect x="0" y="94" width="300" height="26" fill="#2e7d5b" />
        </svg>
      );
    }

    case "erosion_defense": {
      const loss = outcome.soilLossPct ?? 50;
      const kept = 100 - loss;
      return (
        <svg viewBox="0 0 300 120" className="h-32 w-full max-w-md" role="img" aria-label={`${outcome.headline}. ${loss}% soil lost.`}>
          <rect x="0" y="0" width="300" height="120" rx="16" fill="#EAF4FB" stroke="#2b2340" strokeWidth="3" />
          <rect x="16" y="42" width={160 * (kept / 100)} height="54" rx="8" fill="#7a5233" stroke="#2b2340" strokeWidth="3" style={{ transition: tr }} />
          <rect x="16" y="96" width="268" height="16" rx="6" fill="#0072B2" opacity="0.8" />
          <rect x="190" y="24" width="90" height="62" rx="12" fill="#FFFFFF" stroke="#2b2340" strokeWidth="2.5" />
          <text x="235" y="48" textAnchor="middle" fontSize="11" fontWeight="800" fill="#2b2340">Soil lost</text>
          <text x="235" y="72" textAnchor="middle" fontSize="22" fontWeight="900" fill={loss <= 25 ? "#009E73" : "#D55E00"}>{loss}%</text>
        </svg>
      );
    }
  }
}

export default function ScienceLab({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  onAnswer,
}: RendererProps) {
  const [predictId, setPredictId] = useState<string | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [runHistory, setRunHistory] = useState<{ optionId: string; label: string; outcome: SimOutcome }[]>([]);
  const [explainId, setExplainId] = useState<string | null>(null);
  const [replayCount, setReplayCount] = useState(0);

  if (activity.type !== "science_lab") return null;

  const meta = SIM_CATALOG[activity.sim];
  const allowMotion = !reducedMotion && !calmMode;
  const activeRun = runHistory[runHistory.length - 1] ?? null;
  const chosenOptionId = selectedOptionId ?? activeRun?.optionId ?? activity.options[0]?.id ?? "";

  const runExperiment = (optId: string) => {
    const opt = activity.options.find((o) => o.id === optId);
    if (!opt || celebrating) return;
    setSelectedOptionId(opt.id);
    const outcome = simulateScienceRun(activity.sim, opt.label, opt.effect);
    setRunHistory((prev) => [...prev.slice(-3), { optionId: opt.id, label: opt.label, outcome }]);
    setReplayCount((c) => c + 1);
    void speakText(`${opt.label}. ${outcome.headline}. ${activity.observeFact}`, "narrator");
  };

  const commit = () => {
    if (!activeRun || !explainId) {
      if (onUntouchedDone && !activeRun) onUntouchedDone();
      return;
    }
    onAnswer({ kind: "simRun", optionId: activeRun.optionId, explainId });
  };

  return (
    <div
      data-testid="science-lab"
      data-sim={activity.sim}
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-2 py-2"
    >
      {/* Header & Predict step */}
      <div
        className="flex flex-col gap-2 rounded-[26px] border-[3px] p-4 shadow-[0_5px_0_var(--color-jg-ink)]"
        style={activitySurfaceStyle(activity, { borderTopWidth: 8, borderTopColor: meta.accent })}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-black text-jg-ink/80">
            <span aria-hidden="true" className="mr-1.5">{meta.icon}</span>
            {meta.title} · {meta.ngss}
          </p>
          <button
            type="button"
            data-testid="lab-hear-predict"
            aria-label={`Hear question: ${activity.predictQuestion}`}
            onClick={() => void speakText(activity.predictQuestion, "narrator")}
            className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-jg-sky text-xl text-jg-ink"
          >
            <span aria-hidden="true">🔊</span>
          </button>
        </div>
        <p className="text-xl font-black text-jg-ink" data-testid="lab-predict-q">
          1. Predict: {activity.predictQuestion}
        </p>
        <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0" aria-label="Optional prediction">
          {activity.options.map((opt) => {
            const active = predictId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`predict-${opt.id}`}
                aria-pressed={active}
                onClick={() => setPredictId(opt.id)}
                className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink px-4 text-base font-black text-jg-ink"
                style={{
                  backgroundColor: active ? "#FFF3CC" : "#FBF9F4",
                  outline: active ? "3px dashed #0072B2" : "none",
                  outlineOffset: 2,
                }}
              >
                {active ? "✓ " : ""}{opt.label}
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Step 2: Run Experiment controls */}
      <div className="flex flex-col gap-3 rounded-[26px] border-[3px] p-4 shadow-[0_5px_0_var(--color-jg-ink)]" style={activitySurfaceStyle(activity)}>
        <p className="text-lg font-black text-jg-ink">2. Test: {activity.controlLabel}</p>
        <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-2 border-0 p-0 sm:grid-cols-3" aria-label={activity.controlLabel}>
          {activity.options.map((opt) => {
            const selected = chosenOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`lab-opt-${opt.id}`}
                aria-pressed={selected}
                onClick={() => runExperiment(opt.id)}
                disabled={celebrating}
                className="min-h-16 cursor-pointer rounded-2xl border-[3px] border-jg-ink px-4 py-2 text-left text-base font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-0.5"
                style={{ backgroundColor: selected ? "#BFE7FA" : "#FFFFFF" }}
              >
                {opt.label}
              </button>
            );
          })}
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="lab-run-btn"
            onClick={() => runExperiment(chosenOptionId)}
            disabled={celebrating}
            className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-[#0072B2] px-6 text-lg font-black text-white shadow-[0_4px_0_var(--color-jg-ink)]"
          >
            ▶ Run Experiment
          </button>
          {activeRun && (
            <button
              type="button"
              data-testid="lab-replay-btn"
              onClick={() => {
                setReplayCount((c) => c + 1);
                void speakText(`${activeRun.outcome.headline}. ${activity.observeFact}`, "narrator");
              }}
              className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-white px-5 text-base font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
            >
              ↻ Watch again
            </button>
          )}
        </div>
      </div>

      {/* Step 3: Observe consequence */}
      {activeRun && (
        <div
          key={allowMotion ? replayCount : 0}
          data-testid="lab-observe"
          aria-live="polite"
          className={`flex flex-col items-center gap-3 rounded-[26px] border-[3px] p-4 shadow-[0_5px_0_var(--color-jg-ink)] ${
            allowMotion ? "jg-pop" : ""
          }`}
          style={activitySurfaceStyle(activity)}
        >
          <p className="self-start text-lg font-black text-jg-ink">
            3. Observe: {activeRun.outcome.headline}
          </p>
          <SimVisual outcome={activeRun.outcome} allowMotion={allowMotion} />
          <p className="text-center text-base font-bold text-jg-ink">{activeRun.outcome.detail}</p>
          {activeRun.outcome.fairTest && (
            <p className="rounded-xl border-2 border-jg-ink bg-[#E7F7F2] px-3 py-1 text-sm font-black text-jg-ink">
              {activeRun.outcome.fairTest.note}
            </p>
          )}
          <p className="rounded-xl bg-[#FBF9F4] px-3 py-2 text-sm font-bold text-jg-ink/85">
            {activity.observeFact}
          </p>
        </div>
      )}

      {/* Step 4: Explain */}
      {activeRun && (
        <div className="flex flex-col gap-3 rounded-[26px] border-[3px] border-jg-ink bg-[#EAF4FB] p-4 shadow-[0_5px_0_var(--color-jg-ink)]">
          <p className="text-lg font-black text-jg-ink">4. Explain: Why did that happen?</p>
          <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-2 border-0 p-0" aria-label="Explanation choices">
            {activity.explainOptions.map((opt) => {
              const active = explainId === opt.id;
              return (
                <div key={opt.id} className="flex items-stretch gap-2">
                  <button
                    type="button"
                    data-testid={`explain-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => setExplainId(opt.id)}
                    className="min-h-14 flex-1 cursor-pointer rounded-2xl border-[3px] border-jg-ink px-4 py-2 text-left text-base font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)]"
                    style={{
                      backgroundColor: active ? "#FFF3CC" : "#FFFFFF",
                      outline: active ? "3px dashed #0072B2" : "none",
                      outlineOffset: 2,
                    }}
                  >
                    {active ? "✓ " : ""}{opt.label}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hear explanation: ${opt.label}`}
                    onClick={() => void speakText(opt.label, "narrator")}
                    className="flex min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-jg-ink bg-white text-lg text-jg-ink"
                  >
                    <span aria-hidden="true">🔊</span>
                  </button>
                </div>
              );
            })}
          </fieldset>
          <DoneButton testId="science-lab-done" onClick={commit} disabled={!explainId || celebrating} />
        </div>
      )}
    </div>
  );
}
