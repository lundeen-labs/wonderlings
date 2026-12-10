/**
 * Balance scale on Seesaw River: a log seesaw on a boulder, with the known side's
 * woven pan already loaded (its river stones are drawn, its expression labelled); the
 * child puts stones on the empty pan until the log levels. Pixel the Chameleon lies
 * along the log, each half the colour of its side, and turns one colour from nose to
 * tail when both sides weigh the same. The beam is a real lever (the stage's physics): it tilts from the
 * torque of the stones resting on each pan, the pans ride up and down on its ends,
 * and it wobbles and settles level when both sides weigh the same. The visible
 * "balanced / needs more / too many" read-out says the same thing in words. Plays on
 * the shared {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — a wooden seesaw with grey stones;
 *   pictorial — the same pan, moves, tilt and read-out drawn as an ink line drawing
 *               with plain dots for weights (the known side's weights are the same dots);
 *   abstract  — the sentence only, missing side as "?" ("3 + 4 = ?"), on the
 *               {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * Hint highlight: the hint copy names the missing side ("balance-right"); here that
 * is the one missing pan, so it is aliased to the pan snap for the ring.
 *
 * Two more shapes of item (`content/balance.ts`):
 *   - part of the child's side is known ("? + 3 = 5", "3 + 5 = ? + 6"): its stones already sit on
 *     the child's pan, locked, and the pan is labelled with its box ("? + 6"); the child adds the
 *     box's stones, and the answer is how many they added;
 *   - a true/false equation ("7 = 8 − 1"): both pans are loaded and Pixel holds the log still; the
 *     child says true (it stays level) or false (it tips). When the answer is right the log is let
 *     go and shows it. The sentence ("7 = 8 − 1") is written above it at every tier; at the abstract
 *     tier only the sentence is shown, with the same two choices.
 */

import { useId, useMemo } from "react";
import type { LeverView, StageLever } from "../game/usePhysics";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
import type { SceneTier } from "../scenes/tier";
import {
  asBalance,
  isJudge,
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
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import JudgeBoard from "./JudgeBoard"; // the true/false seesaw
import { Boulder, ClamPan, LogBeam, PixelOnLog, RiverBed, SeaFloor, WovenPan } from "../game/boards";
import { boardThemeFor } from "../game/guides";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;

type BalanceState = "balanced" | "needs more" | "too many";

function balanceState(placed: number, key: number): BalanceState {
  if (placed === key) return "balanced";
  return placed < key ? "needs more" : "too many";
}

/** Icon beside the state words — meaning is in the words, never colour alone. */
const STATE_ICON: Record<BalanceState, string> = {
  balanced: "⚖️",
  "needs more": "⬆️",
  "too many": "⬇️",
};

export interface BalanceScaleProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BalanceScale(props: BalanceScaleProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  if (isJudge(props.activity)) {
    return (
      <div data-testid="balance" data-tier={level} data-judge="true">
        <JudgeBoard key={level} {...props} level={level} />
      </div>
    );
  }
  return (
    <div data-testid="balance" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <BalanceBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function BalanceBoard({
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
}: BalanceScaleProps & { tier: SceneTier }) {
  // asBalance throws on the wrong activity type before the scene is built.
  const spec = useMemo(() => asBalance(activity), [activity]);
  const pictorial = tier === "pictorial";
  const snapAliases = useMemo(() => ({ [`balance-${spec.missing}`]: [PAN_SNAP_ID] }), [spec.missing]);
  const interaction = useInteraction(() => buildBalanceScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene } = interaction;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
  const placed = pan ? pan.occupants.length - spec.given : 0; // the stones the child added: the fixed ones are not theirs
  const state = balanceState(placed, spec.key);
  const clam = boardThemeFor(activity) === "clam"; // Shell Beach: shells on a clam seesaw, no river and no chameleon

  // The known side's weight is drawn (not pieces); the missing side's weight is the stones on its pan.
  const lever: StageLever = useMemo(
    () => ({
      pivot: { x: PIVOT_X, y: PIVOT_Y },
      arm: BEAM_HALF,
      left: spec.missing === "left" ? { snapId: PAN_SNAP_ID, fixed: 0 } : { snapId: null, fixed: spec.shownValue },
      right: spec.missing === "right" ? { snapId: PAN_SNAP_ID, fixed: 0 } : { snapId: null, fixed: spec.shownValue },
    }),
    [spec],
  );

  const knownX = spec.shownSide === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  const missingX = spec.missing === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  const panY = PIVOT_Y + PAN_DROP;
  const knownStones = discPositions(spec.shownValue);

  /** The beam turns on the pivot; each pan (and what is drawn on it) hangs from its beam end. */
  const beam = (view: LeverView | null, body: React.ReactNode) => (
    <g
      data-testid="balance-beam"
      data-lever-part="beam"
      data-angle={view?.restAngle ?? 0}
      transform={`rotate(${(view?.angle ?? 0).toFixed(3)} ${PIVOT_X} ${PIVOT_Y})`}
    >
      {body}
    </g>
  );
  const hangPan = (view: LeverView | null, x: number, body: React.ReactNode) => {
    const side = x < PIVOT_X ? "left" : "right";
    const o = view === null ? { x: 0, y: 0 } : side === "left" ? view.left : view.right;
    return (
      <g key={x} data-lever-part={`pan-${side}`} transform={`translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`}>
        {body}
      </g>
    );
  };

  const decor = (view: LeverView | null) => pictorial ? (
    <g>
      <line x1={0} y1={FLOOR_Y} x2={SCENE_W} y2={FLOOR_Y} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <path
        d={`M ${PIVOT_X - FULCRUM_HALF_W} ${FLOOR_Y} L ${PIVOT_X} ${PIVOT_Y} L ${PIVOT_X + FULCRUM_HALF_W} ${FLOOR_Y} Z`}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={2.5}
      />
      {beam(
        view,
        <line
          x1={PIVOT_X - BEAM_HALF - 10}
          y1={PIVOT_Y}
          x2={PIVOT_X + BEAM_HALF + 10}
          y2={PIVOT_Y}
          stroke={INK}
          strokeWidth={4}
          strokeLinecap="round"
        />,
      )}
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
        hangPan(
          view,
          x,
          <>
            <line x1={x} y1={PIVOT_Y} x2={x} y2={panY} stroke={INK} strokeWidth={1.5} />
            <line
              x1={x - PAN_HALF_W}
              y1={panY}
              x2={x + PAN_HALF_W}
              y2={panY}
              stroke={INK}
              strokeWidth={3}
              strokeLinecap="round"
            />
            {/* The known side's weights, drawn as the same plain dots the child moves. */}
            {x === knownX &&
              knownStones.map((p, i) => (
                <circle
                  key={i}
                  data-testid="known-dot"
                  cx={knownX + p.x}
                  cy={panY + PAN_H / 2 + p.y}
                  r={DISC_R}
                  fill={PALETTE.sky}
                  stroke={INK}
                  strokeWidth={1.8}
                />
              ))}
          </>,
        ),
      )}
      <text x={knownX} y={PIVOT_Y - 50} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>
        {spec.shownLabel}
      </text>
      {spec.given > 0 && (
        <text data-testid="balance-box-label" x={missingX} y={PIVOT_Y - 50} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>
          {spec.missingLabel}
        </text>
      )}
    </g>
  ) : (
    <g>
      {clam ? <SeaFloor width={SCENE_W} floorY={FLOOR_Y} /> : <RiverBed width={SCENE_W} floorY={FLOOR_Y} />}
      <Boulder cx={PIVOT_X} top={PIVOT_Y} bottom={FLOOR_Y + 4} halfWidth={FULCRUM_HALF_W + 6} />
      {beam(
        view,
        <>
          <LogBeam cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} thick={BEAM_H} />
          {!clam && <PixelOnLog cx={PIVOT_X} cy={PIVOT_Y - BEAM_H / 2 - 1} balanced={state === "balanced"} uid={uid} />}
        </>,
      )}
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
        hangPan(
          view,
          x,
          <>
            {clam ? <ClamPan x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} height={PAN_H} /> : <WovenPan x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} height={PAN_H} />}
            {/* The known side's river stones, already resting on its pan. */}
            {x === knownX &&
              knownStones.map((p, i) =>
                clam ? (
                  // Shell Beach: the same little scallops the child puts on the other pan
                  <g key={i} transform={`translate(${knownX + p.x} ${panY + PAN_H / 2 + p.y})`}>
                    <path d={`M 0 ${DISC_R} C ${-DISC_R * 1.2} ${DISC_R}, ${-DISC_R * 1.2} ${-DISC_R}, 0 ${-DISC_R} C ${DISC_R * 1.2} ${-DISC_R}, ${DISC_R * 1.2} ${DISC_R}, 0 ${DISC_R} Z`} fill={PALETTE.peach} stroke={INK} strokeWidth={1.8} />
                    <path d={`M 0 ${DISC_R} L ${-DISC_R * 0.5} ${-DISC_R * 0.7} M 0 ${DISC_R} L 0 ${-DISC_R} M 0 ${DISC_R} L ${DISC_R * 0.5} ${-DISC_R * 0.7}`} stroke={INK} strokeWidth={1} opacity={0.5} />
                  </g>
                ) : (
                <ellipse
                  key={i}
                  cx={knownX + p.x}
                  cy={panY + PAN_H / 2 + p.y}
                  rx={DISC_R}
                  ry={DISC_R * 0.82}
                  fill="#B7C0CB"
                  stroke={INK}
                  strokeWidth={1.8}
                />
                ),
              )}
          </>,
        ),
      )}
      <text x={knownX} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
        {spec.shownLabel}
      </text>
      {spec.given > 0 && (
        <text data-testid="balance-box-label" x={missingX} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {spec.missingLabel}
        </text>
      )}
    </g>
  );

  const childPan =
    spec.given > 0
      ? `a pan on the ${spec.missing} side, ${spec.missingLabel}, with ${spec.given} ${spec.given === 1 ? "stone" : "stones"} already on it`
      : `an empty pan on the ${spec.missing} side`;

  return (
    <>
      <p data-testid="balance-known" className="sr-only">
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
        {spec.given > 0 && <span> = {spec.missingLabel}</span>}
      </p>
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
        snapAliases={snapAliases}
        label={
          pictorial
            ? `Balance drawing: ${spec.shownLabel} on the ${spec.shownSide} side, ${childPan}, and dots to put on it`
            : clam
              ? `Clam seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, ${childPan}, and shells to put on it`
              : `Log seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, ${childPan}, and river stones to put on it`
        }
        decor={decor}
        lever={lever}
        decorBounds={{ x: 0, y: PIVOT_Y - 82, w: SCENE_W, h: SCENE_H - PIVOT_Y + 82 }}
      />
      {/* The read-out sits beside the Done button, so the whole seesaw fits a tablet screen. */}
      <div className="flex flex-wrap items-end justify-center gap-x-6">
        <p
          data-testid="balance-state"
          aria-live="polite"
          className="m-0 mb-3 flex w-fit items-center justify-center gap-2 rounded-full border-[3px] border-jg-ink bg-white px-5 py-1 text-xl font-black text-jg-ink"
        >
          <span aria-hidden="true">{STATE_ICON[state]}</span>
          {state}
        </p>
        <DoneButton testId="balance-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
      </div>
    </>
  );
}
