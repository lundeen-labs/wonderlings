/**
 * Seesaw River's true/false board ("7 = 8 − 1"): both pans are loaded and held still, the written
 * sentence is shown above, and the child answers true (it stays level) or false (it tips). Rendered
 * by `BalanceScale` for a judge item at every tier.
 */

import { useId, useMemo } from "react";
import { createScene } from "../interaction/scene";
import type { LeverView } from "../game/usePhysics";
import type { CpaLevel } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import type { SceneTier } from "../scenes/tier";
import {
  asJudge,
  type JudgeSpec,
  BEAM_HALF,
  BEAM_H,
  PAN_DROP,
  PAN_HALF_W,
  PAN_H,
  PIVOT_X,
  PIVOT_Y,
  FULCRUM_HALF_W,
  FLOOR_Y,
  SCENE_W,
  SCENE_H,
  discPositions,
  DISC_R,
} from "./balanceLayout";
import Stage from "../game/Stage";
import { Boulder, LogBeam, PixelOnLog, RiverBed, WovenPan } from "../game/boards";
import { PALETTE } from "../game/palette";
import type { BalanceScaleProps } from "./BalanceScale";

const INK = PALETTE.ink;

/** Degrees the log tips once it is let go, toward the heavier side (SVG rotation is clockwise). */
const TIP_DEG = 7;

/** Where each beam end moves when the log turns by `deg` about the pivot, for hanging the pans. */
function tippedView(deg: number): LeverView {
  const t = (deg * Math.PI) / 180;
  const dx = BEAM_HALF * (1 - Math.cos(t));
  const dy = BEAM_HALF * Math.sin(t);
  return { angle: deg, restAngle: Math.round(deg), left: { x: dx, y: -dy }, right: { x: -dx, y: dy } };
}

/**
 * The stones of one loaded side, each with how it is drawn: a plain number is that many stones; "a + b"
 * is a stones then b stones of a second kind; "a − b" is a stones with the last b lifted off (drawn
 * faded and crossed out), so the side weighs a − b.
 */
function sideStones(label: string, value: number): { key: number; kind: "one" | "two" | "off" }[] {
  const m = label.match(/^(\d+) ([+-]) (\d+)$/);
  if (m === null) return Array.from({ length: value }, (_, i) => ({ key: i, kind: "one" as const }));
  const a = Number(m[1]);
  const b = Number(m[3]);
  if (m[2] === "+") return Array.from({ length: a + b }, (_, i) => ({ key: i, kind: i < a ? ("one" as const) : ("two" as const) }));
  return Array.from({ length: a }, (_, i) => ({ key: i, kind: i < a - b ? ("one" as const) : ("off" as const) }));
}

/** The true/false choices: the meaning is in the words, with an icon beside each (never colour alone). */
function JudgeChoices({ onAnswer, disabled }: { onAnswer: RendererProps["onAnswer"]; disabled: boolean }) {
  const base =
    "flex min-h-14 min-w-40 items-center justify-center gap-2 rounded-2xl border-[3px] border-jg-ink bg-white px-5 py-2 text-xl font-black text-jg-ink disabled:opacity-60";
  return (
    <fieldset className="m-0 flex flex-wrap justify-center gap-4 border-0 p-0">
      <legend className="sr-only">Is it true? Does the seesaw stay level?</legend>
      <button type="button" data-testid="judge-true" className={base} disabled={disabled} onClick={() => onAnswer({ kind: "truth", value: true })}>
        <span aria-hidden="true">⚖️</span> True: it stays level
      </button>
      <button type="button" data-testid="judge-false" className={base} disabled={disabled} onClick={() => onAnswer({ kind: "truth", value: false })}>
        <span aria-hidden="true">↕️</span> False: it tips
      </button>
    </fieldset>
  );
}

/**
 * A true/false equation: both pans loaded, the child says whether the seesaw stays level. The written
 * sentence, with its = sign, is shown at every tier (1.OA.D.7 is about what the symbol means): above
 * the seesaw at the concrete and pictorial tiers, on its own at the abstract one.
 */
export default function JudgeBoard(props: BalanceScaleProps & { level: CpaLevel }) {
  const spec = useMemo(() => asJudge(props.activity), [props.activity]);
  const sentence = `${spec.leftLabel} = ${spec.rightLabel}`.replaceAll("-", "−");
  const abstract = props.level === "abstract";
  return (
    <>
      <p
        data-testid="judge-sentence"
        className={`m-0 text-center font-black text-jg-ink ${abstract ? "my-6 text-5xl" : "mb-1 text-3xl"}`}
      >
        {sentence}
      </p>
      {!abstract && <JudgeSeesaw {...props} spec={spec} tier={props.level === "pictorial" ? "pictorial" : "concrete"} />}
      <JudgeChoices onAnswer={props.onAnswer} disabled={props.celebrating === true} />
    </>
  );
}

function JudgeSeesaw({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  bigCelebration,
  onAnswer,
  onSceneEvent,
  spec,
  tier,
}: BalanceScaleProps & { spec: JudgeSpec; tier: SceneTier }) {
  // Nothing on this board moves: Pixel holds the log still until the child decides, so the scene is empty.
  const interaction = useInteraction(
    () => createScene({ entities: new Map(), snaps: [], allowPan: false, deriveAnswer: () => ({ kind: "truth", value: false }) }),
    onAnswer,
    { reducedMotion, calmMode, onEvent: onSceneEvent },
  );
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const pictorial = tier === "pictorial";
  // Let go once the answer is right: level when true, else down on the heavier side.
  const deg = celebrating && !spec.holds ? (spec.leftValue > spec.rightValue ? -TIP_DEG : TIP_DEG) : 0;
  const view = tippedView(deg);
  const panY = PIVOT_Y + PAN_DROP;
  const sides = [
    { side: "left" as const, x: PIVOT_X - BEAM_HALF, label: spec.leftLabel, value: spec.leftValue },
    { side: "right" as const, x: PIVOT_X + BEAM_HALF, label: spec.rightLabel, value: spec.rightValue },
  ];
  const fill = { one: pictorial ? PALETTE.sky : "#B7C0CB", two: pictorial ? "#ffffff" : "#8E99A8", off: "transparent" };

  const decor = (
    <g>
      {pictorial ? (
        <>
          <line x1={0} y1={FLOOR_Y} x2={SCENE_W} y2={FLOOR_Y} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          <path
            d={`M ${PIVOT_X - FULCRUM_HALF_W} ${FLOOR_Y} L ${PIVOT_X} ${PIVOT_Y} L ${PIVOT_X + FULCRUM_HALF_W} ${FLOOR_Y} Z`}
            fill="#ffffff"
            stroke={INK}
            strokeWidth={2.5}
          />
        </>
      ) : (
        <>
          <RiverBed width={SCENE_W} floorY={FLOOR_Y} />
          <Boulder cx={PIVOT_X} top={PIVOT_Y} bottom={FLOOR_Y + 4} halfWidth={FULCRUM_HALF_W + 6} />
        </>
      )}
      <g data-testid="balance-beam" data-angle={deg} transform={`rotate(${deg} ${PIVOT_X} ${PIVOT_Y})`}>
        {pictorial ? (
          <line x1={PIVOT_X - BEAM_HALF - 10} y1={PIVOT_Y} x2={PIVOT_X + BEAM_HALF + 10} y2={PIVOT_Y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        ) : (
          <>
            <LogBeam cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} thick={BEAM_H} />
            <PixelOnLog cx={PIVOT_X} cy={PIVOT_Y - BEAM_H / 2 - 1} balanced={celebrating === true && spec.holds} uid={uid} />
          </>
        )}
      </g>
      {sides.map(({ side, x, label, value }) => {
        const o = view[side];
        const stones = sideStones(label, value);
        const at = discPositions(stones.length);
        return (
          <g key={side} data-testid={`judge-pan-${side}`} transform={`translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`}>
            {pictorial ? (
              <>
                <line x1={x} y1={PIVOT_Y} x2={x} y2={panY} stroke={INK} strokeWidth={1.5} />
                <line x1={x - PAN_HALF_W} y1={panY} x2={x + PAN_HALF_W} y2={panY} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              </>
            ) : (
              <WovenPan x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} height={PAN_H} />
            )}
            {stones.map((st, i) => {
              const cx = x + at[i].x;
              const cy = panY + PAN_H / 2 + at[i].y;
              return (
                <g key={st.key} data-testid={`judge-stone-${st.kind}`} opacity={st.kind === "off" ? 0.45 : 1}>
                  <ellipse cx={cx} cy={cy} rx={DISC_R} ry={pictorial ? DISC_R : DISC_R * 0.82} fill={fill[st.kind]} stroke={INK} strokeWidth={1.8} strokeDasharray={st.kind === "off" ? "3 3" : undefined} />
                  {st.kind === "off" && (
                    <path d={`M ${cx - 6} ${cy - 6} L ${cx + 6} ${cy + 6} M ${cx + 6} ${cy - 6} L ${cx - 6} ${cy + 6}`} stroke={INK} strokeWidth={2} />
                  )}
                </g>
              );
            })}
            <text x={x} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
              {label.replace("-", "−")}
            </text>
          </g>
        );
      })}
    </g>
  );

  return (
    <>
      <p data-testid="judge-known" className="sr-only">
        {spec.leftLabel} on the left, {spec.rightLabel} on the right.
      </p>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        tier={tier}
        label={`${pictorial ? "Balance drawing" : "Log seesaw"} held still: ${spec.leftLabel} on the left side and ${spec.rightLabel} on the right side. Is it true that they weigh the same?`}
        decor={decor}
        decorBounds={{ x: 0, y: PIVOT_Y - 82, w: SCENE_W, h: SCENE_H - PIVOT_Y + 82 }}
      />
    </>
  );
}
