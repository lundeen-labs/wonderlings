/**
 * Number line, played as the game of the place it belongs to (`numberLineTheme`):
 *   Lily Pond     Leap Frog: Rhythm leaps lily pad to lily pad along a log over the pond;
 *   Banana Grove  Beaker swings vine knot to vine knot (counting on), or, counting back, Five
 *                 Little Monkeys Jumping on the Bed: the bed above the line holds as many monkeys
 *                 as the marker's number and the ones that fell off sit beside it.
 * The child drags the marker along the line to the target number (axis-constrained, one hop per
 * number). Plays on the shared {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — the place's game, as above;
 *   pictorial — a plain line with tick marks and a plain marker, the same moves,
 *               and one hop arc per number drawn from `start` to wherever the
 *               marker sits (see {@link hopArcs}), so the jump is drawn as it is made;
 *   abstract  — the sentence only ("3 + 4 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import type { SceneTier } from "../scenes/tier";
import type { Scene } from "../interaction/scene";
import { asNumberLine, canvasSize, tickX, AXIS_Y } from "./numberLineLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { MonkeyBed, PondLog, Sandbar, VineRope } from "../game/boards";
import { placeGuide } from "../game/guides";

/** The reef guide who hops along the sandbar, by name. */
const pieceName = (activity: Parameters<typeof placeGuide>[0]) => placeGuide(activity)?.name ?? "the marker";
import { numberLineTheme } from "../game/guides";
import { usePoseOnly } from "../game/characters/motionGate";
/** Height of a hop arc's peak above the axis (scene px). */
const HOP_RISE = 34;

export interface NumberLineProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

/**
 * The tick the marker stands on: its snap when it is set down, else (mid-drag, when
 * it has been lifted off its snap) the tick nearest to where it is, so the drawn
 * hops follow the hand instead of vanishing while the marker is carried.
 */
export function markerTick(scene: Scene, start: number): number {
  const m = scene.entities.get("marker");
  if (m === undefined) return start;
  const occupied = m.occupies !== null ? /^tick-(\d+)$/.exec(m.occupies) : null;
  if (occupied !== null) return Number(occupied[1]);
  return Math.max(0, Math.round((m.pos.x - tickX(0)) / (tickX(1) - tickX(0))));
}

/** One unit hop per number from `start` to `at`, as [from, to] tick pairs. */
export function hopArcs(start: number, at: number): Array<[number, number]> {
  const dir = at >= start ? 1 : -1;
  const hops: Array<[number, number]> = [];
  for (let n = start; n !== at; n += dir) hops.push([n, n + dir]);
  return hops;
}

export default function NumberLine(props: NumberLineProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="number-line" data-tier={level}>
      {level === "abstract" ? (
        <AbstractPad {...props} />
      ) : (
        <NumberLineBoard key={level} {...props} tier={level} />
      )}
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
  /** How far above the line the bed reaches (scene px), for the fitted board. */
  const BED_RISE = 190;

  const hopTrail = pictorial ? (
    <g data-testid="hop-arcs">
      {hopArcs(start, markerTick(interaction.scene, start)).map(([a, b]) => {
        const xa = tickX(a);
        const xb = tickX(b);
        const back = b > a ? -1 : 1; // the arrowhead's barbs trail behind the hop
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
