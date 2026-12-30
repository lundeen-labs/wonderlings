/**
 * Make-ten on Lily Pond: Rhythm's bamboo raft starts with `addend` coconuts already
 * aboard (locked: dashed, lighter, not movable); the child adds the complement. Same
 * stage + runtime as the ten-frame; the answer counts only the pieces the child added
 * (see makeTenScene).
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — coconuts onto a raft with ten spaces;
 *   pictorial — the same cells and moves drawn as dots in an ink-outlined frame;
 *   abstract  — the sentence only ("6 + ? = 10") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildMakeTenScene } from "../scenes/makeTenScene";
import type { SceneTier } from "../scenes/tier";
import { canvasSize } from "./layout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { RaftFrame } from "../game/boards";

export interface MakeTenProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function MakeTen(props: MakeTenProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="make-ten" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <MakeTenBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function MakeTenBoard({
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
}: MakeTenProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildMakeTenScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { width, height } = canvasSize(1);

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
        label="Giant lily pad with ten dew cups, some coconuts already on it, and coconuts to add"
        decor={<RaftFrame x={2} y={2} w={width - 4} h={height - 4} />}
        decorBounds={{ x: 0, y: 0, w: width, h: height }}
      />
      <DoneButton testId="maketen-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
