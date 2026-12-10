/**
 * One free-play board on the shared {@link Stage}. The same pieces, drag, tap and
 * keyboard moves as the lessons, minus everything that judges: no Done button, no
 * grading, no hints, no "thinking" face, and no animal: free play belongs to no
 * place, so its hello stands beside toy blocks. A polite live caption counts what
 * is on the board after every move.
 *
 * Nothing here can write: the component is given no database and no session, and
 * its `onAnswer` is never called (there is no commit control). Clear and Back are
 * the parent's job (Clear remounts the board with a fresh scene).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useInteraction } from "../interaction/useInteraction";
import { onSceneEvent, type SceneEvent } from "../interaction/scene";
import Stage from "../game/Stage";
import type { LeverView, StageLever } from "../game/usePhysics";
import { CELLS_PER_FRAME, CELL, GAP, PAD, ROWS, canvasSize, cellLayout } from "../manipulatives/layout";
import { AXIS_Y, canvasSize as lineSize, tickX } from "../manipulatives/numberLineLayout";
import {
  BEAM_H,
  BEAM_HALF,
  FLOOR_Y,
  FULCRUM_HALF_W,
  PAN_DROP,
  PAN_H,
  PAN_HALF_W,
  PIVOT_X,
  PIVOT_Y,
  SCENE_H,
  SCENE_W,
} from "../manipulatives/balanceLayout";
import { ONES_ZONE, TENS_ZONE, settleBreakZone, unitHomesBounds } from "../scenes/baseTenScene";
import {
  LEFT_PAN,
  RIGHT_PAN,
  SANDBOX_ACTIVITIES,
  buildSandboxScene,
  onesTrayHomes,
  panCounts,
  redirectTapToHomePan,
  regroupAndRefill,
  sandboxCaption,
  type SandboxKind,
} from "./boards";

export interface SandboxBoardProps {
  kind: SandboxKind;
  reducedMotion: boolean;
  calmMode: boolean;
}

/** Answers never happen in free play; the hook still needs a callback. */
const noAnswer = () => {};

const LABELS: Record<SandboxKind, string> = {
  ten_frame: "Two berry baskets with ten spaces each, and berries to put in them",
  make_ten: "Berry basket with ten spaces, and berries to put in it",
  base_ten: "Tens zone and ones zone, with towers of ten and single blocks to build with",
  number_line: "Log with lily pads numbered 0 to 20, and a marker to move",
  balance: "Seesaw with two empty pans, and stones to put on either side",
};

/** Baseline of each pan's stone count: just above the pan's drop zone (96px tall). */
const PAN_LABEL_Y = PIVOT_Y + PAN_DROP - 96 - 10;

function basketDecor(frames: 1 | 2) {
  const { width } = canvasSize(frames);
  return (
    <g>
      {(frames === 2 ? [0, 1] : [0]).map((frame) => {
        const top = cellLayout(frame * CELLS_PER_FRAME).y - PAD / 2 - 2;
        return (
          <rect
            key={`basket-${frame}`}
            x={2}
            y={top}
            width={width - 4}
            height={ROWS * CELL + (ROWS - 1) * GAP + PAD + 4}
            rx={18}
            fill="#c98b4b"
            stroke="#6b4f1d"
            strokeWidth={4}
          />
        );
      })}
    </g>
  );
}

/** The free-play seesaw: a real lever with a stone pan on each side. */
const SEESAW_LEVER: StageLever = {
  pivot: { x: PIVOT_X, y: PIVOT_Y },
  arm: BEAM_HALF,
  left: { snapId: LEFT_PAN, fixed: 0 },
  right: { snapId: RIGHT_PAN, fixed: 0 },
};

/** The seesaw drawn where the physics has it: the beam turned, each pan hanging from its end. */
function seesawDecor(left: number, right: number, view: LeverView | null) {
  const panY = PIVOT_Y + PAN_DROP;
  return (
    <g>
      <rect x={0} y={FLOOR_Y} width={SCENE_W} height={10} rx={5} fill="#c7b89a" />
      <path
        d={`M ${PIVOT_X - FULCRUM_HALF_W} ${FLOOR_Y} L ${PIVOT_X} ${PIVOT_Y} L ${PIVOT_X + FULCRUM_HALF_W} ${FLOOR_Y} Z`}
        fill="#a0703f"
        stroke="#5c3d1e"
        strokeWidth={3}
      />
      <g
        data-testid="sandbox-beam"
        data-lever-part="beam"
        data-angle={view?.restAngle ?? 0}
        transform={`rotate(${(view?.angle ?? 0).toFixed(3)} ${PIVOT_X} ${PIVOT_Y})`}
      >
        <rect
          x={PIVOT_X - BEAM_HALF - 10}
          y={PIVOT_Y - BEAM_H / 2}
          width={BEAM_HALF * 2 + 20}
          height={BEAM_H}
          rx={5}
          fill="#c98b4b"
          stroke="#5c3d1e"
          strokeWidth={3}
        />
      </g>
      {[
        { x: PIVOT_X - BEAM_HALF, n: left, part: "pan-left" as const },
        { x: PIVOT_X + BEAM_HALF, n: right, part: "pan-right" as const },
      ].map(({ x, n, part }) => {
        const o = view === null ? { x: 0, y: 0 } : part === "pan-left" ? view.left : view.right;
        return (
        <g key={x} data-lever-part={part} transform={`translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`}>
          <line x1={x} y1={PIVOT_Y} x2={x} y2={panY} stroke="#5c3d1e" strokeWidth={2} />
          <rect x={x - PAN_HALF_W} y={panY} width={PAN_HALF_W * 2} height={PAN_H} rx={6} fill="#8a6a3c" stroke="#3d2a12" strokeWidth={2.5} />
          <text x={x} y={PAN_LABEL_Y} textAnchor="middle" fontSize={24} fontWeight={900} fill="#1f2937">
            {n}
          </text>
        </g>
        );
      })}
    </g>
  );
}

export default function SandboxBoard({ kind, reducedMotion, calmMode }: SandboxBoardProps) {
  const activity = SANDBOX_ACTIVITIES[kind];

  const sceneRef = useRef<ReturnType<typeof buildSandboxScene> | null>(null);
  const onEvent = useCallback(
    (ev: SceneEvent) => {
      if (kind === "balance" && sceneRef.current) redirectTapToHomePan(sceneRef.current, ev);
    },
    [kind],
  );
  const interaction = useInteraction(() => buildSandboxScene(kind), noAnswer, { reducedMotion, calmMode, onEvent });
  const { scene, version } = interaction;
  sceneRef.current = scene;

  // Base-ten: ten ones join into a ten as soon as a dropped one fills the Ones zone,
  // and the tray gets fresh ones so the building never runs dry; a ten dropped on the
  // empty Ones zone breaks into ten ones (and stays broken until a one is dropped into
  // the full zone again). Both mutate the scene outside the hook's notify, so force one
  // re-render when either happens.
  const onesHomes = useRef(kind === "base_ten" ? onesTrayHomes(scene) : []);
  const batch = useRef(0);
  const oneDropped = useRef(false);
  useEffect(
    () =>
      onSceneEvent(scene, (ev) => {
        if (ev.type === "drop" && ev.snapId === ONES_ZONE && scene.entities.get(ev.entityId)?.kind === "unit") {
          oneDropped.current = true;
        }
      }),
    [scene],
  );
  const [, setRegroupTick] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` (a scene change) is the trigger
  useEffect(() => {
    if (kind !== "base_ten") return;
    const broke = settleBreakZone(scene, "concrete") !== null;
    const regrouped = oneDropped.current && regroupAndRefill(scene, onesHomes.current, batch.current);
    oneDropped.current = false;
    if (regrouped) batch.current += 1;
    if (broke || regrouped) setRegroupTick((t) => t + 1);
  }, [kind, scene, version]);

  const caption = sandboxCaption(kind, scene);

  let decor: React.ReactNode | ((view: LeverView | null) => React.ReactNode);
  let decorBounds: { x: number; y: number; w: number; h: number } | undefined;
  let snapCaption: ((snap: { id: string }) => string | undefined) | undefined;
  if (kind === "ten_frame" || kind === "make_ten") {
    const frames = kind === "ten_frame" ? 2 : 1;
    const { width, height } = canvasSize(frames);
    decor = basketDecor(frames);
    decorBounds = { x: 0, y: 0, w: width, h: height };
  } else if (kind === "number_line") {
    const { width, height } = lineSize(20);
    const x0 = tickX(0) - 26;
    const x1 = tickX(20) + 26;
    decor = (
      <g>
        <rect x={0} y={AXIS_Y - 40} width={width} height={height - AXIS_Y + 40} rx={14} fill="#cfe9f7" />
        <rect x={x0} y={AXIS_Y + 6} width={x1 - x0} height={16} rx={8} fill="#a0703f" stroke="#5c3d1e" strokeWidth={3} />
      </g>
    );
    decorBounds = { x: 0, y: AXIS_Y - 40, w: width, h: height - AXIS_Y + 40 };
    snapCaption = (snap) => snap.id.replace(/^tick-/, "");
  } else if (kind === "base_ten") {
    snapCaption = (snap) => (snap.id === TENS_ZONE ? "Tens" : snap.id === ONES_ZONE ? "Ones" : undefined);
    decorBounds = unitHomesBounds();
  } else {
    const { left, right } = panCounts(scene);
    decor = (view: LeverView | null) => seesawDecor(left, right, view);
    decorBounds = { x: 0, y: PIVOT_Y - 76, w: SCENE_W, h: SCENE_H - PIVOT_Y + 76 };
  }

  return (
    // The board and its count only: the picker already said hello beside the toy blocks, so no words crowd the toy.
    <div data-testid={`sandbox-board-${kind}`} className="flex flex-col gap-2">
      <p className="sr-only">Free play! Build anything you like. There is no wrong way here.</p>
      <div className="jg-plaque p-2 sm:p-4">
        <Stage
          interaction={interaction}
          activity={activity}
          reducedMotion={reducedMotion}
          calmMode={calmMode}
          label={LABELS[kind]}
          decor={decor}
          decorBounds={decorBounds}
          snapCaption={snapCaption}
          lever={kind === "balance" ? SEESAW_LEVER : undefined}
        />
      </div>
      <output
        data-testid="sandbox-caption"
        aria-live="polite"
        aria-atomic="true"
        className="jg-plaque m-0 block px-4 py-1 text-center text-xl font-black sm:text-2xl"
      >
        <span aria-hidden="true">🔢 </span>
        {caption}
      </output>
    </div>
  );
}
