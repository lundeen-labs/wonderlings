/**
 * ClockTime — interactive analog + digital clock manipulative for `clock_time`.
 * Supports `read` (match digital controls to shown hands), `set` (turn hands to target time),
 * and `elapsed` (count minutes from start clock to end clock).
 *
 * Commits `{ kind: "time", hour, minute }` for read/set, and `{ kind: "count", value }`
 * for elapsed minutes — matching `gradeAnswer` in `player/kernel.ts`.
 */
import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type ClockSpec = Extract<Activity, { type: "clock_time" }>;

const INK = "#2B2340";
const OK_BLUE = "#0072B2";
const OK_ORANGE = "#E69F00";
const OK_SKY = "#56B4E9";

function asClock(activity: Activity): ClockSpec {
  if (activity.type !== "clock_time") {
    throw new Error(`ClockTime expected clock_time, got ${activity.type}`);
  }
  return activity;
}

function normalizeHour12(h: number): number {
  const mod = ((h % 12) + 12) % 12;
  return mod === 0 ? 12 : mod;
}

function formatTime(hour: number, minute: number): string {
  const hh = normalizeHour12(hour);
  const mm = String(((minute % 60) + 60) % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function describeArcSweep(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const delta = ((endDeg - startDeg) % 360 + 360) % 360;
  if (delta === 0) return "";
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(toRad(startDeg));
  const y1 = cy + r * Math.sin(toRad(startDeg));
  const x2 = cx + r * Math.cos(toRad(endDeg));
  const y2 = cy + r * Math.sin(toRad(endDeg));
  const large = delta > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function AnalogFace({
  hour,
  minute,
  size = 200,
  label,
  interactive = false,
  sweepFromMinute,
  onHourClick,
}: {
  hour: number;
  minute: number;
  size?: number;
  label: string;
  interactive?: boolean;
  sweepFromMinute?: number;
  onHourClick?: (h: number) => void;
}) {
  const cx = 100;
  const cy = 100;
  const r = 84;
  const h12 = normalizeHour12(hour);
  const minAngle = (minute % 60) * 6;
  const hourAngle = ((h12 % 12) + (minute % 60) / 60) * 30;
  const sweepPath =
    sweepFromMinute !== undefined && minute !== sweepFromMinute
      ? describeArcSweep(cx, cy, r - 6, sweepFromMinute * 6, minAngle)
      : sweepFromMinute === undefined && minute > 0
        ? describeArcSweep(cx, cy, r - 10, 0, minAngle)
        : "";

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className="select-none"
      style={{ maxWidth: "100%", height: "auto" }}
    >
      <circle cx={cx} cy={cy} r={r + 8} fill={OK_SKY} stroke={INK} strokeWidth={4} />
      <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      {sweepPath && <path d={sweepPath} fill={OK_ORANGE} opacity={0.22} />}
      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        const rad = ((i * 6 - 90) * Math.PI) / 180;
        const r1 = major ? r - 10 : r - 5;
        return (
          <line
            key={i}
            x1={cx + r1 * Math.cos(rad)}
            y1={cy + r1 * Math.sin(rad)}
            x2={cx + (r - 1) * Math.cos(rad)}
            y2={cy + (r - 1) * Math.sin(rad)}
            stroke={INK}
            strokeWidth={major ? 3 : 1.3}
            strokeLinecap="round"
          />
        );
      })}
      {Array.from({ length: 12 }, (_, idx) => {
        const hNum = idx === 0 ? 12 : idx;
        const rad = ((idx * 30 - 90) * Math.PI) / 180;
        const nx = cx + (r - 24) * Math.cos(rad);
        const ny = cy + (r - 24) * Math.sin(rad);
        const isCurrent = hNum === h12;
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: SVG clock face hour node requires <g> geometry
          <g
            key={hNum}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `Set hour to ${hNum}` : undefined}
            data-testid={interactive ? `clock-hour-${hNum}` : undefined}
            onClick={interactive ? () => onHourClick?.(hNum) : undefined}
            onKeyDown={
              interactive
                ? (ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onHourClick?.(hNum);
                    }
                  }
                : undefined
            }
            style={{ cursor: interactive ? "pointer" : "default" }}
          >
            {interactive && (
              <circle
                cx={nx}
                cy={ny}
                r={14}
                fill={isCurrent ? "#FFF07A" : "transparent"}
                stroke={isCurrent ? OK_BLUE : "transparent"}
                strokeWidth={2}
              />
            )}
            <text
              x={nx}
              y={ny + 5}
              textAnchor="middle"
              fontSize={14}
              fontWeight={900}
              fill={INK}
            >
              {hNum}
            </text>
          </g>
        );
      })}
      <g transform={`rotate(${hourAngle} ${cx} ${cy})`} data-testid="clock-hour-hand">
        <line x1={cx} y1={cy} x2={cx} y2={cy - 36} stroke={OK_BLUE} strokeWidth={7} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${minAngle} ${cx} ${cy})`} data-testid="clock-minute-hand">
        <line x1={cx} y1={cy} x2={cx} y2={cy - 50} stroke={OK_ORANGE} strokeWidth={4.5} strokeLinecap="round" />
      </g>
      <circle cx={cx} cy={cy} r={6} fill={INK} />
    </svg>
  );
}

const STEP_BTN =
  "min-h-14 min-w-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF8E7] px-3 py-2 text-base font-black text-[#2B2340] shadow-[0_4px_0_#2B2340] transition-transform duration-100 active:translate-y-1 active:shadow-[0_1px_0_#2B2340] disabled:cursor-default disabled:opacity-50";

export default function ClockTime({
  activity,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  hintHighlight,
}: RendererProps) {
  const spec = asClock(activity);
  const [hour, setHour] = useState<number>(spec.mode === "read" ? 12 : spec.mode === "set" ? 12 : spec.hour);
  const [minute, setMinute] = useState<number>(spec.mode === "read" ? 0 : spec.mode === "set" ? 0 : spec.minute);
  const [elapsed, setElapsed] = useState<number>(0);

  const adjustMinutes = useCallback((delta: number) => {
    setMinute((prevMin) => {
      const total = prevMin + delta;
      const carry = Math.floor(total / 60);
      if (carry !== 0) {
        setHour((prevH) => normalizeHour12(prevH + carry));
      }
      return ((total % 60) + 60) % 60;
    });
  }, []);

  const adjustHours = useCallback((delta: number) => {
    setHour((prevH) => normalizeHour12(prevH + delta));
  }, []);

  const adjustElapsed = useCallback((delta: number) => {
    setElapsed((prev) => Math.max(0, Math.min(360, prev + delta)));
  }, []);

  const commit = useCallback(() => {
    if (celebrating) return;
    if (spec.mode === "elapsed") {
      onAnswer({ kind: "count", value: elapsed });
    } else {
      onAnswer({ kind: "time", hour: normalizeHour12(hour), minute });
    }
  }, [celebrating, spec.mode, elapsed, hour, minute, onAnswer]);

  const endHour = spec.endHour ?? normalizeHour12(spec.hour + Math.floor((spec.minute + (spec.elapsedMinutes ?? 0)) / 60));
  const endMinute = spec.endMinute ?? (spec.minute + (spec.elapsedMinutes ?? 0)) % 60;
  const shownHour = spec.mode === "read" ? spec.hour : hour;
  const shownMinute = spec.mode === "read" ? spec.minute : minute;
  const hasHint = hintHighlight !== undefined;
  const motion = !reducedMotion && !calmMode;

  return (
    <div
      data-testid="clock-time"
      data-mode={spec.mode}
      className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      {spec.mode === "set" && (
        <div
          data-testid="clock-target"
          className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-5 py-2 text-2xl font-black"
        >
          Set clock to <span className="tabular-nums">{formatTime(spec.hour, spec.minute)}</span>
        </div>
      )}

      {spec.mode === "elapsed" ? (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex flex-col items-center gap-1 rounded-3xl border-[3px] p-3" style={activitySurfaceStyle(spec)}>
            <span className="text-sm font-black uppercase tracking-wide text-[#0072B2]">Start</span>
            <AnalogFace
              hour={spec.hour}
              minute={spec.minute}
              size={140}
              label={`Start clock showing ${formatTime(spec.hour, spec.minute)}`}
              sweepFromMinute={spec.minute}
            />
            <span className="text-xl font-black tabular-nums">{formatTime(spec.hour, spec.minute)}</span>
          </div>
          <span aria-hidden="true" className="text-3xl font-black text-[#0072B2]">
            →
          </span>
          <div className="flex flex-col items-center gap-1 rounded-3xl border-[3px] p-3" style={activitySurfaceStyle(spec)}>
            <span className="text-sm font-black uppercase tracking-wide text-[#009E73]">End</span>
            <AnalogFace
              hour={endHour}
              minute={endMinute}
              size={140}
              label={`End clock showing ${formatTime(endHour, endMinute)}`}
              sweepFromMinute={spec.minute}
            />
            <span className="text-xl font-black tabular-nums">{formatTime(endHour, endMinute)}</span>
          </div>
        </div>
      ) : (
        <div
          className={`relative rounded-full p-1 ${hasHint ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${hasHint && motion ? "hint-ring-pulse" : ""}`}
        >
          <AnalogFace
            hour={shownHour}
            minute={shownMinute}
            size={210}
            label={
              spec.mode === "read"
                ? "Analog clock — read the hour and minute hands"
                : `Your clock currently set to ${formatTime(hour, minute)}`
            }
            interactive={spec.mode === "set"}
            onHourClick={(h) => setHour(h)}
          />
        </div>
      )}

      {spec.mode === "elapsed" ? (
        <div className="flex flex-col items-center gap-3">
          <div
            data-testid="clock-readout"
            aria-live="polite"
            className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-6 py-2 text-3xl font-black tabular-nums"
          >
            {elapsed} min
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {[-60, -15, -5, -1, 1, 5, 15, 60].map((d) => (
              <button
                key={d}
                type="button"
                data-testid={`clock-elapsed-${d > 0 ? `plus-${d}` : `minus-${Math.abs(d)}`}`}
                aria-label={`${d > 0 ? "Add" : "Subtract"} ${Math.abs(d)} minutes`}
                disabled={celebrating}
                onClick={() => adjustElapsed(d)}
                className={STEP_BTN}
                style={{ background: d > 0 ? "#E6F4FB" : "#FFEBD6" }}
              >
                {d > 0 ? `+${d}m` : `${d}m`}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div
            data-testid="clock-readout"
            aria-live="polite"
            className="rounded-2xl border-[3px] px-6 py-2 text-4xl font-black tabular-nums"
            style={activitySurfaceStyle(spec)}
          >
            {formatTime(hour, minute)}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" data-testid="clock-minus-1h" aria-label="Subtract 1 hour" disabled={celebrating} onClick={() => adjustHours(-1)} className={STEP_BTN} style={{ background: "#FFEBD6" }}>
              −1h
            </button>
            <button type="button" data-testid="clock-plus-1h" aria-label="Add 1 hour" disabled={celebrating} onClick={() => adjustHours(1)} className={STEP_BTN} style={{ background: "#E6F4FB" }}>
              +1h
            </button>
            <button type="button" data-testid="clock-minus-5m" aria-label="Subtract 5 minutes" disabled={celebrating} onClick={() => adjustMinutes(-5)} className={STEP_BTN} style={{ background: "#FFEBD6" }}>
              −5m
            </button>
            <button type="button" data-testid="clock-plus-5m" aria-label="Add 5 minutes" disabled={celebrating} onClick={() => adjustMinutes(5)} className={STEP_BTN} style={{ background: "#E6F4FB" }}>
              +5m
            </button>
            <button type="button" data-testid="clock-minus-1m" aria-label="Subtract 1 minute" disabled={celebrating} onClick={() => adjustMinutes(-1)} className={STEP_BTN} style={{ background: "#FFEBD6" }}>
              −1m
            </button>
            <button type="button" data-testid="clock-plus-1m" aria-label="Add 1 minute" disabled={celebrating} onClick={() => adjustMinutes(1)} className={STEP_BTN} style={{ background: "#E6F4FB" }}>
              +1m
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 rounded-full border-2 border-[#2B2340]/60 bg-white/95 px-3 py-1 text-sm font-bold text-[#2B2340] shadow-sm">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-3 w-5 rounded-full bg-[#0072B2]" aria-hidden="true" /> Hour
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-6 rounded-full bg-[#E69F00]" aria-hidden="true" /> Minute
        </span>
      </div>

      <DoneButton testId="clock-done" onClick={commit} disabled={celebrating} />
    </div>
  );
}
