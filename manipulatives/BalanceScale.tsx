/**
 * Balance scale on Seesaw River (and themed siblings: Shell Beach clam seesaw,
 * Snow Lodge icy seesaw, Baobab Bridge rope seesaw).
 *
 * Supports:
 *   - Fill-in-the-blank (`missing-left` / `missing-right` / both-sides expressions)
 *     via the shared `Stage` direct-manipulation runtime.
 *   - True/False equality judgment (`judge: true`) with `Same` / `Not the same`
 *     buttons committing `{ kind: "choice", value: "true" | "false" }`.
 *   - Pixel the Chameleon & balance glow synced to the lever's resting angle.
 */
import { useMemo } from "react";
import type { LeverView, StageLever } from "../game/usePhysics";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
import type { SceneTier } from "../scenes/tier";
import {
  asBalance,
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
  type BalanceSpec,
} from "./balanceLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import BoardConfetti from "./BoardConfetti";
import { Boulder, ClamPan, LogBeam, SeaFloor } from "../game/boards";
import { pieceSprite } from "../game/pieceSprites";
import { boardThemeFor } from "../game/guides";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
const RIVER_LOG_URL = `${import.meta.env.BASE_URL}sprites/jungle/prop_river_log.webp`;

type BalanceTheme = "river" | "clam" | "snow" | "baobab";
type BalanceState = "balanced" | "needs more" | "too many";

function resolveBalanceTheme(activity: Activity): BalanceTheme {
  if (activity.place === "snow_lodge") return "snow";
  if (activity.place === "baobab_bridge") return "baobab";
  if (activity.place === "shell_beach") return "clam";
  try {
    return boardThemeFor(activity) === "clam" ? "clam" : "river";
  } catch {
    return "river";
  }
}

function balanceState(placed: number, key: number): BalanceState {
  if (placed === key) return "balanced";
  return placed < key ? "needs more" : "too many";
}

const STATE_ICON: Record<BalanceState, string> = {
  balanced: "⚖️",
  "needs more": "⬆️",
  "too many": "⬇️",
};

function SnowFloor({ width, floorY }: { width: number; floorY: number }) {
  return (
    <g data-board="snow">
      <rect x={0} y={floorY - 4} width={width} height={24} rx={12} fill="#E0F2FE" stroke={INK} strokeWidth={2.5} />
      <path d={`M 18 ${floorY + 6} q 20 -6 40 0 t 40 0 M ${width - 108} ${floorY + 8} q 18 -5 36 0 t 36 0`} stroke="#FFFFFF" strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  );
}

function BaobabFloor({ width, floorY }: { width: number; floorY: number }) {
  return (
    <g data-board="baobab">
      <rect x={0} y={floorY - 4} width={width} height={24} rx={12} fill="#EBC07F" stroke={INK} strokeWidth={2.5} />
      <path d={`M 16 ${floorY + 8} h 48 M ${width - 84} ${floorY + 8} h 52`} stroke="#A8723F" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
    </g>
  );
}

/** Painted wooden log beam from `river_01.webp` (straightened horizontally, lossless transparent WebP). */
function RealRiverLog({ cx, cy, half }: { cx: number; cy: number; half: number }) {
  const w = (half + 34) * 2;
  const h = Math.round(w * (121 / 960));
  return <image data-testid="real-river-log" href={RIVER_LOG_URL} x={cx - w / 2} y={cy - h / 2} width={w} height={h} preserveAspectRatio="xMidYMid meet" />;
}

/** Natural flat timber resting platform anchored to a seesaw beam end (no cartoon hanging wicker basket). */
function TimberPad({ x, top, panY, halfWidth }: { x: number; top: number; panY: number; halfWidth: number }) {
  return (
    <g data-pan="river">
      <line x1={x} y1={top + 8} x2={x} y2={panY} stroke="#5B3A1E" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
      <rect x={x - halfWidth} y={panY - 2} width={halfWidth * 2} height={10} rx={5} fill="#A8723F" fillOpacity={0.88} stroke="#3D2410" strokeWidth={2.2} />
    </g>
  );
}

function ThemePan({ theme, x, panY }: { theme: BalanceTheme; x: number; panY: number }) {
  if (theme === "clam") return <ClamPan x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} height={PAN_H} />;
  if (theme === "snow") {
    return (
      <g data-pan="snow">
        <path d={`M ${x} ${PIVOT_Y} L ${x - PAN_HALF_W + 6} ${panY} M ${x} ${PIVOT_Y} L ${x + PAN_HALF_W - 6} ${panY}`} stroke="#0072B2" strokeWidth={2.4} />
        <rect x={x - PAN_HALF_W} y={panY} width={PAN_HALF_W * 2} height={PAN_H} rx={6} fill="#BAE6FD" stroke={INK} strokeWidth={2.6} />
      </g>
    );
  }
  if (theme === "baobab") {
    return (
      <g data-pan="baobab">
        <path d={`M ${x} ${PIVOT_Y} L ${x - PAN_HALF_W + 6} ${panY} M ${x} ${PIVOT_Y} L ${x + PAN_HALF_W - 6} ${panY}`} stroke="#7A5233" strokeWidth={2.8} />
        <rect x={x - PAN_HALF_W} y={panY} width={PAN_HALF_W * 2} height={PAN_H} rx={4} fill="#D7A169" stroke={INK} strokeWidth={2.6} />
      </g>
    );
  }
  return <TimberPad x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} />;
}

function PanWeight({ theme, x, y, i }: { theme: BalanceTheme; x: number; y: number; i: number }) {
  if (theme === "clam") {
    const sp = pieceSprite("shell");
    if (sp) return <image key={i} href={sp.url} x={x - DISC_R} y={y - DISC_R} width={DISC_R * 2} height={DISC_R * 2} />;
    return (
      <g key={i} transform={`translate(${x} ${y})`}>
        <path d={`M 0 ${DISC_R} C ${-DISC_R * 1.2} ${DISC_R}, ${-DISC_R * 1.2} ${-DISC_R}, 0 ${-DISC_R} C ${DISC_R * 1.2} ${-DISC_R}, ${DISC_R * 1.2} ${DISC_R}, 0 ${DISC_R} Z`} fill={PALETTE.peach} stroke={INK} strokeWidth={1.8} />
        <path d={`M 0 ${DISC_R} L ${-DISC_R * 0.5} ${-DISC_R * 0.7} M 0 ${DISC_R} L 0 ${-DISC_R} M 0 ${DISC_R} L ${DISC_R * 0.5} ${-DISC_R * 0.7}`} stroke={INK} strokeWidth={1} opacity={0.5} />
      </g>
    );
  }
  if (theme === "snow") return <circle key={i} cx={x} cy={y} r={DISC_R * 0.9} fill="#F8FAFC" stroke="#0072B2" strokeWidth={2} />;
  if (theme === "baobab") return <path key={i} d={`M ${x - DISC_R * 0.8} ${y + DISC_R * 0.5} C ${x - DISC_R * 0.5} ${y - DISC_R}, ${x + DISC_R * 0.6} ${y - DISC_R}, ${x + DISC_R} ${y - DISC_R * 0.4} C ${x + DISC_R * 0.7} ${y + DISC_R * 0.7}, ${x - DISC_R * 0.2} ${y + DISC_R}, ${x - DISC_R * 0.8} ${y + DISC_R * 0.5} Z`} fill="#E69F00" stroke={INK} strokeWidth={1.8} />;
  const sp = pieceSprite("stone");
  if (sp) return <image key={i} href={sp.url} x={x - DISC_R * 1.15} y={y - DISC_R * 1.15} width={DISC_R * 2.3} height={DISC_R * 2.3} />;
  return <ellipse key={i} cx={x} cy={y} rx={DISC_R} ry={DISC_R * 0.82} fill="#B7C0CB" stroke={INK} strokeWidth={1.8} />;
}

function ThemeFloor({ theme }: { theme: BalanceTheme }) {
  if (theme === "clam") return <SeaFloor width={SCENE_W} floorY={FLOOR_Y} />;
  if (theme === "snow") return <SnowFloor width={SCENE_W} floorY={FLOOR_Y} />;
  if (theme === "baobab") return <BaobabFloor width={SCENE_W} floorY={FLOOR_Y} />;
  return null; // Seesaw River uses the real painted river & mossy boulder backdrop directly
}

export interface BalanceScaleProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BalanceScale(props: BalanceScaleProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  const spec = useMemo(() => asBalance(props.activity), [props.activity]);
  const river = resolveBalanceTheme(props.activity) === "river";
  // Seat Seesaw River's live painted wooden log squarely on `river_stage_base.webp`'s mossy boulder posts.
  const riverCls = river && !spec.judge && level !== "abstract" ? "flex h-full min-h-0 flex-col items-center justify-end pt-[clamp(48px,10vh,76px)] sm:pl-14 sm:pt-[clamp(110px,20vh,170px)] short:pl-8 short:pt-[clamp(6px,4vh,20px)]" : undefined;
  return (
    <div data-testid="balance" data-tier={level} className={riverCls}>
      {spec.judge ? (
        <BalanceJudgeBoard {...props} spec={spec} />
      ) : level === "abstract" ? (
        <AbstractPad {...props} />
      ) : (
        <BalanceBoard key={level} {...props} tier={level} spec={spec} />
      )}
    </div>
  );
}

function BalanceJudgeBoard({
  activity,
  spec,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
}: BalanceScaleProps & { spec: BalanceSpec }) {
  const theme = resolveBalanceTheme(activity);
  const diff = spec.rightValue - spec.leftValue;
  const angle = diff === 0 ? 0 : Math.max(-14, Math.min(14, diff * 2.5));
  const panY = PIVOT_Y + PAN_DROP;
  const leftX = PIVOT_X - BEAM_HALF;
  const rightX = PIVOT_X + BEAM_HALF;
  const rad = (angle * Math.PI) / 180;
  const dy = Math.sin(rad) * BEAM_HALF;

  return (
    <div data-testid="balance-judge" className="flex flex-col items-center gap-4 px-2 pb-2">
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />
      <div className="rounded-2xl border-[3px] border-jg-ink bg-white/90 px-5 py-2 text-2xl font-black text-jg-ink backdrop-blur-sm">
        {spec.leftLabel} = {spec.rightLabel}
      </div>
      <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} width={360} height={240} role="img" aria-label={`Balance scale comparing ${spec.leftLabel} and ${spec.rightLabel}`} className="h-auto w-full max-w-md overflow-visible">
        <ThemeFloor theme={theme} />
        {theme !== "river" && <Boulder cx={PIVOT_X} top={PIVOT_Y} bottom={FLOOR_Y + 4} halfWidth={FULCRUM_HALF_W + 6} />}
        <g data-testid="balance-beam" data-angle={angle} transform={`rotate(${angle.toFixed(2)} ${PIVOT_X} ${PIVOT_Y})`}>
          {theme === "river" ? (
            <RealRiverLog cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} />
          ) : (
            <LogBeam cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} thick={BEAM_H} />
          )}
        </g>
        <g transform={`translate(0 ${(-dy).toFixed(2)})`}>
          {theme !== "river" && <ThemePan theme={theme} x={leftX} panY={panY} />}
          {discPositions(Math.min(15, Math.max(0, Math.round(spec.leftValue)))).map((p, i) => (
            <PanWeight key={i} theme={theme} x={leftX + p.x} y={(theme === "river" ? PIVOT_Y - 14 : panY + PAN_H / 2) + p.y + (theme === "river" ? 12 : 0)} i={i} />
          ))}
        </g>
        <g transform={`translate(0 ${dy.toFixed(2)})`}>
          {theme !== "river" && <ThemePan theme={theme} x={rightX} panY={panY} />}
          {discPositions(Math.min(15, Math.max(0, Math.round(spec.rightValue)))).map((p, i) => (
            <PanWeight key={i} theme={theme} x={rightX + p.x} y={(theme === "river" ? PIVOT_Y - 14 : panY + PAN_H / 2) + p.y + (theme === "river" ? 12 : 0)} i={i} />
          ))}
        </g>
      </svg>
      <div className="flex flex-wrap justify-center gap-4">
        <button
          type="button"
          data-testid="balance-judge-true"
          aria-label="True, both sides are the same"
          disabled={celebrating}
          onClick={() => onAnswer({ kind: "choice", value: "true" })}
          className="min-h-16 min-w-40 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-[#A8E6CF] px-6 text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 disabled:opacity-50"
        >
          <span aria-hidden="true">✓ </span>Same
        </button>
        <button
          type="button"
          data-testid="balance-judge-false"
          aria-label="False, the sides are not the same"
          disabled={celebrating}
          onClick={() => onAnswer({ kind: "choice", value: "false" })}
          className="min-h-16 min-w-40 cursor-pointer rounded-2xl border-[3px] border-jg-ink bg-[#FFD3B0] px-6 text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 disabled:opacity-50"
        >
          <span aria-hidden="true">✗ </span>Not the same
        </button>
      </div>
    </div>
  );
}

function BalanceBoard({
  activity,
  spec,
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
}: BalanceScaleProps & { tier: SceneTier; spec: BalanceSpec }) {
  const snapAliases = useMemo(() => ({ [`balance-${spec.missing}`]: [PAN_SNAP_ID] }), [spec.missing]);
  const interaction = useInteraction(() => buildBalanceScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene } = interaction;
  const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
  const placed = pan ? pan.occupants.length : 0;
  const state = balanceState(placed, spec.shownValue);
  const theme = resolveBalanceTheme(activity);
  const clam = theme === "clam";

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
  const panY = PIVOT_Y + PAN_DROP;
  const knownStones = discPositions(Math.max(0, Math.round(spec.shownValue)));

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

  const decor = (view: LeverView | null) => {
    const restBalanced = view === null ? state === "balanced" : Math.abs(view.restAngle) < 0.5 && state === "balanced";
    return (
      <g>
        <ThemeFloor theme={theme} />
        {theme !== "river" && <Boulder cx={PIVOT_X} top={PIVOT_Y} bottom={FLOOR_Y + 4} halfWidth={FULCRUM_HALF_W + 6} />}
        {beam(
          view,
          theme === "river" ? (
            <>
              {restBalanced && (
                <ellipse cx={PIVOT_X} cy={PIVOT_Y} rx={165} ry={28} fill="#009E73" opacity={0.18} />
              )}
              <RealRiverLog cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} />
            </>
          ) : (
            <LogBeam cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} thick={BEAM_H} />
          ),
        )}
        {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
          hangPan(
            view,
            x,
            <>
              <ThemePan theme={theme} x={x} panY={panY} />
              {x === knownX &&
                knownStones.map((p, i) => (
                  <PanWeight key={i} theme={theme} x={knownX + p.x} y={panY + PAN_H / 2 + p.y} i={i} />
                ))}
            </>,
          ),
        )}
        <text x={knownX} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {spec.shownLabel}
        </text>
      </g>
    );
  };

  return (
    <>
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />
      <p data-testid="balance-known" className="sr-only">
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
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
          clam
            ? `Clam seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and shells to put on it`
            : theme === "snow"
              ? `Alpine seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and snowballs to put on it`
              : theme === "baobab"
                ? `Baobab seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and pods to put on it`
                : `Log seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty resting pad on the ${spec.missing} side, and river stones to put on it`
        }
        decor={decor}
        lever={lever}
        decorBounds={{ x: 0, y: PIVOT_Y - 82, w: SCENE_W, h: SCENE_H - PIVOT_Y + 82 }}
      />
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
