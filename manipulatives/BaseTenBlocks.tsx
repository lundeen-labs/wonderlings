/**
 * Base-ten blocks — build a number from towers of ten and single blocks. Drop
 * towers in the Tens zone and blocks in the Ones zone; ten blocks in the Ones zone
 * gather into one tower that springs over to the Tens zone (the regroup IS the
 * concept). A tower dropped on the empty Ones zone breaks back into ten blocks.
 * Plays on the shared {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — towers of ten and single blocks;
 *   pictorial — the same zones, moves and regroup drawn as sticks (tens) and
 *               small squares (ones) in ink-outlined zones;
 *   abstract  — the sentence only ("30 + 4 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * Hint highlight: the hint copy names "the place-value mat"; here that is both
 * zones, so `place-value-mat` is aliased to the tens and ones zones for the ring.
 */

import { useEffect, useRef, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { onSceneEvent as subscribeToScene } from "../interaction/scene";
import {
  buildBaseTenScene,
  regroupOnesZone,
  settleBreakZone,
  unitHomesBounds,
  TENS_ZONE,
  ONES_ZONE,
} from "../scenes/baseTenScene";
import type { SceneTier } from "../scenes/tier";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";

/** Hint-library snap names → this scene's snap ids. */
const SNAP_ALIASES = { "place-value-mat": [TENS_ZONE, ONES_ZONE] } as const;

export interface BaseTenBlocksProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BaseTenBlocks(props: BaseTenBlocksProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="base-ten" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <BaseTenBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function BaseTenBoard({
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
}: BaseTenBlocksProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildBaseTenScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene, version } = interaction;

  // Regroup ten ones into a ten as soon as a dropped one fills the Ones zone, and break
  // a ten dropped on the Ones zone into ones. Both mutate the scene outside the hook's
  // notify, so force one re-render when either happens. The regroup waits for a one to
  // be DROPPED into the full zone, so a ten just broken into ones stays broken.
  const oneDropped = useRef(false);
  useEffect(
    () =>
      subscribeToScene(scene, (ev) => {
        if (ev.type === "drop" && ev.snapId === ONES_ZONE && scene.entities.get(ev.entityId)?.kind === "unit") {
          oneDropped.current = true;
        }
      }),
    [scene],
  );
  const [, setRegroupTick] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` (a scene change) is the trigger
  useEffect(() => {
    const broke = settleBreakZone(scene, tier) !== null;
    const regrouped = oneDropped.current && regroupOnesZone(scene);
    oneDropped.current = false;
    if (broke || regrouped) setRegroupTick((t) => t + 1);
  }, [scene, version, tier]);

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
        snapAliases={SNAP_ALIASES}
        label={
          tier === "pictorial"
            ? "Tens zone and ones zone, with sticks of ten and single squares to build with"
            : "Tens zone and ones zone, with towers of ten and single blocks to build with"
        }
        snapCaption={(snap) => (snap.id === TENS_ZONE ? "Tens" : snap.id === ONES_ZONE ? "Ones" : undefined)}
        decorBounds={unitHomesBounds()}
      />
      <DoneButton testId="baseten-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
