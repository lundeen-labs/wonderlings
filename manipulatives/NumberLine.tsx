/**
 * Number line — preserves the existing integer `ones` `Stage` path, AND adds scaled
 * `unit: "fractions" | "decimals" | "length"` lines (including `denominator` ticks for
 * Grade 5 Polar Ice and ruler ticks for Grade 2 Sky Isles).
 */
import { useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import type { SceneTier } from "../scenes/tier";
import type { Scene } from "../interaction/scene";
import { asNumberLine, canvasSize, tickX, AXIS_Y } from "./numberLineLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import BoardConfetti from "./BoardConfetti";
import { MonkeyBed, PondLog, Sandbar, VineRope } from "../game/boards";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";
import { numberLineTheme, placeGuide } from "../game/guides";
import { usePoseOnly } from "../game/characters/motionGate";

const pieceName = (activity: Parameters<typeof placeGuide>[0]) => placeGuide(activity)?.name ?? "the marker";
const HOP_RISE = 34;

type NumberLineSpec = Extract<Activity, { type: "number_line_jump" }>;

export interface NumberLineProps extends RendererProps {
  testHarness?: boolean;
}

export function markerTick(scene: Scene, start: number): number {
  const m = scene.entities.get("marker");
  if (m === undefined) return start;
  const occupied = m.occupies !== null ? /^tick-(\d+)$/.exec(m.occupies) : null;
  if (occupied !== null) return Number(occupied[1]);
  return Math.max(0, Math.round((m.pos.x - tickX(0)) / (tickX(1) - tickX(0))));
}

export function hopArcs(start: number, at: number): Array<[number, number]> {
  const dir = at >= start ? 1 : -1;
  const hops: Array<[number, number]> = [];
  for (let n = start; n !== at; n += dir) hops.push([n, n + dir]);
  return hops;
}

export default function NumberLine(props: NumberLineProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  const spec = props.activity.type === "number_line_jump" ? props.activity : null;
  const unit = spec?.unit ?? "ones";

  return (
    <div data-testid="number-line" data-tier={level} data-unit={unit}>
      {spec && unit !== "ones" ? (
        <ScaledNumberLineBoard {...props} spec={spec} unit={unit} />
      ) : level === "abstract" ? (
        <AbstractPad {...props} />
      ) : (
        <NumberLineBoard key={level} {...props} tier={level === "bridge" ? "pictorial" : level} />
      )}
    </div>
  );
}

function ScaledNumberLineBoard({
  spec,
  unit,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
}: NumberLineProps & { spec: NumberLineSpec; unit: "fractions" | "decimals" | "length" }) {
  const den = Math.max(2, spec.denominator ?? 4);
  const stepVal =
    unit === "fractions"
      ? 1 / den
      : unit === "decimals"
        ? Math.max(0.1, spec.step ?? 0.1)
        : spec.step ?? 1;
  const maxVal = spec.max ?? Math.max(unit === "decimals" || unit === "fractions" ? 1 : 10, Math.ceil(Math.max(spec.start, spec.target)));
  const count = Math.max(2, Math.round(maxVal / stepVal));
  const ticks = Array.from({ length: count + 1 }, (_, i) => Number((i * stepVal).toFixed(4)));
  const initialIdx = Math.max(0, Math.min(count, Math.round(spec.start / stepVal)));
  const [idx, setIdx] = useState(initialIdx);

  const formatTick = (i: number, val: number) => {
    if (unit === "fractions") {
      if (i === 0) return "0";
      if (i % den === 0) return String(i / den);
      return `${i}/${den}`;
    }
    if (unit === "decimals") return val.toFixed(1);
    return String(val);
  };

  const w = Math.max(320, Math.min(680, ticks.length * 48));
  const pad = 28;
  const axisY = 82;
  const span = w - pad * 2;
  const xOf = (i: number) => pad + (i / count) * span;
  const currentVal = ticks[idx] ?? spec.start;
  const surface = activitySurfaceStyle(spec);

  return (
    <div data-testid="scaled-number-line" data-unit={unit} className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]">
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />

      <div className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A]/90 px-5 py-1.5 text-xl font-black tabular-nums backdrop-blur-sm">
        {unit === "length"
          ? `Measure to ${spec.target}`
          : `Move to ${formatTick(Math.round(spec.target / stepVal), spec.target)}`}
      </div>

      <div className="w-full max-w-2xl overflow-x-auto rounded-3xl border-[3px] p-3" style={surface}>
        {/* biome-ignore lint/a11y/useSemanticElements: interactive SVG number line cannot use HTML <fieldset> */}
        <svg
          viewBox={`0 0 ${w} 130`}
          className="h-auto w-full min-w-[300px] select-none"
          role="group"
          aria-label={`${unit} number line from 0 to ${maxVal}`}
        >
          {unit === "length" && (
            <>
              <rect x={pad - 8} y={axisY} width={span + 16} height={32} rx={6} fill="#FDE68A" stroke="#2B2340" strokeWidth={2.5} />
              <rect x={xOf(0)} y={axisY - 22} width={Math.max(0, xOf(idx) - xOf(0))} height={14} rx={5} fill="#0072B2" opacity={0.8} />
            </>
          )}
          <line x1={pad} y1={axisY} x2={w - pad} y2={axisY} stroke="#2B2340" strokeWidth={4} strokeLinecap="round" />
          {ticks.map((val, i) => {
            const x = xOf(i);
            const major = unit === "fractions" ? i % den === 0 : unit === "decimals" ? Number.isInteger(val) : i % 2 === 0;
            const selected = i === idx;
            return (
              // biome-ignore lint/a11y/useSemanticElements: SVG tick hit target cannot be an HTML <button>
              <g
                key={i}
                role="button"
                tabIndex={0}
                data-testid={`scaled-tick-${i}`}
                aria-label={`Tick ${formatTick(i, val)}${selected ? ", selected" : ""}`}
                onClick={() => !celebrating && setIdx(i)}
                onKeyDown={(ev) => {
                  if (celebrating) return;
                  if (ev.key === "ArrowRight") setIdx((p) => Math.min(count, p + 1));
                  else if (ev.key === "ArrowLeft") setIdx((p) => Math.max(0, p - 1));
                  else if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    setIdx(i);
                  }
                }}
                style={{ cursor: "pointer" }}
              >
                <rect x={x - 16} y={24} width={32} height={96} fill="transparent" />
                <line x1={x} y1={axisY - (major ? 14 : 8)} x2={x} y2={axisY + (major ? 14 : 8)} stroke="#2B2340" strokeWidth={major ? 3 : 2} />
                {(major || ticks.length <= 13 || selected) && (
                  <text x={x} y={axisY + 34} textAnchor="middle" fontSize={major ? 13 : 11} fontWeight={900} fill={selected ? "#0072B2" : "#2B2340"}>
                    {formatTick(i, val)}
                  </text>
                )}
              </g>
            );
          })}
          {/* Marker pin */}
          <g data-testid="scaled-marker" transform={`translate(${xOf(idx)} ${axisY - 30})`}>
            <circle r={14} fill="#E69F00" stroke="#2B2340" strokeWidth={3} />
            <polygon points="-6,10 6,10 0,24" fill="#E69F00" stroke="#2B2340" strokeWidth={2} />
          </g>
        </svg>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          data-testid="scaled-step-left"
          aria-label="Step left"
          disabled={idx <= 0 || celebrating}
          onClick={() => setIdx((p) => Math.max(0, p - 1))}
          className="min-h-14 min-w-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-[#FFEBD6] px-4 text-2xl font-black shadow-[0_4px_0_#2B2340] disabled:opacity-40"
        >
          ◀
        </button>
        <span data-testid="scaled-readout" aria-live="polite" className="min-w-24 rounded-2xl border-[3px] border-[#2B2340] bg-white px-4 py-2 text-center text-2xl font-black tabular-nums">
          {formatTick(idx, currentVal)}
        </span>
        <button
          type="button"
          data-testid="scaled-step-right"
          aria-label="Step right"
          disabled={idx >= count || celebrating}
          onClick={() => setIdx((p) => Math.min(count, p + 1))}
          className="min-h-14 min-w-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-[#E6F4FB] px-4 text-2xl font-black shadow-[0_4px_0_#2B2340] disabled:opacity-40"
        >
          ▶
        </button>
      </div>

      <DoneButton testId="numberline-done" onClick={() => onAnswer({ kind: "position", value: currentVal })} disabled={celebrating} />
    </div>
  );
}

function NumberLineBoard({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  bigCelebration,
  demonstrating,
  onAnswer,
  onSceneEvent,
  hintHighlight,
  tier,
}: NumberLineProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildNumberLineScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { start, max } = asNumberLine(activity);
  const { width, height } = canvasSize(max);
  const x0 = tickX(0) - 26;
  const x1 = tickX(max) + 26;
  const pictorial = tier === "pictorial";
  const theme = numberLineTheme(activity);
  const still = usePoseOnly(reducedMotion, calmMode);
  const at = markerTick(interaction.scene, start);
  const BED_RISE = 190;

  const hopTrail = pictorial ? (
    <g data-testid="hop-arcs">
      {hopArcs(start, markerTick(interaction.scene, start)).map(([a, b]) => {
        const xa = tickX(a);
        const xb = tickX(b);
        const back = b > a ? -1 : 1;
        return (
          <g key={`${a}-${b}`} data-testid="hop-arc">
            <path
              d={`M ${xa} ${AXIS_Y - 6} Q ${(xa + xb) / 2} ${AXIS_Y - 6 - HOP_RISE * 2} ${xb} ${AXIS_Y - 6}`}
              fill="none"
              stroke="#0072B2"
              strokeWidth={3}
              strokeLinecap="round"
            />
            <path
              d={`M ${xb} ${AXIS_Y - 6} l ${back * 9} -6 M ${xb} ${AXIS_Y - 6} l ${back * 2} -11`}
              stroke="#0072B2"
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      })}
    </g>
  ) : null;

  const decor = (
    <g>
      {theme === "tide" || theme === "kelp" ? (
        <Sandbar x0={x0} x1={x1} y={AXIS_Y} width={width} kelp={theme === "kelp"} />
      ) : theme === "vines" ? (
        <VineRope x0={x0} x1={x1} y={AXIS_Y} />
      ) : theme === "bed" ? (
        <g>
          <VineRope x0={x0} x1={x1} y={AXIS_Y} />
          <MonkeyBed cx={width / 2} y={AXIS_Y - 112} onBed={Math.min(at, start)} fell={Math.max(0, start - at)} still={still} />
        </g>
      ) : (
        <PondLog x0={x0} x1={x1} y={AXIS_Y} width={width} />
      )}
      {hopTrail}
    </g>
  );
  const label =
    theme === "tide" || theme === "kelp"
      ? `${theme === "kelp" ? "A line of bubbles in the kelp" : "Sandbar with clams"} numbered 0 to ${max}, and ${pieceName(activity)} to move`
      : theme === "pond"
        ? `Log with lily pads numbered 0 to ${max}, and Rhythm the frog to move`
        : theme === "bed"
          ? `A bed with ${Math.min(at, start)} little monkeys jumping on it, ${Math.max(0, start - at)} fell off. Vine knots numbered 0 to ${max}, and Beaker the monkey to move`
          : `A vine with knots numbered 0 to ${max}, and Beaker the monkey to move`;

  return (
    <>
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        demonstrating={demonstrating}
        tier={tier}
        hintHighlight={hintHighlight}
        label={label}
        snapCaption={(snap) => snap.id.replace(/^tick-/, "")}
        decor={decor}
        decorBounds={
          pictorial
            ? { x: 0, y: AXIS_Y - HOP_RISE - 20, w: width, h: height - AXIS_Y + HOP_RISE + 20 }
            : theme === "bed"
              ? { x: 0, y: AXIS_Y - BED_RISE, w: width + 90, h: height - AXIS_Y + BED_RISE }
              : { x: 0, y: AXIS_Y - 80, w: width, h: height - AXIS_Y + 80 }
        }
      />
      <DoneButton testId="numberline-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
