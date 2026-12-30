/**
 * Coral Garden's story problems (`bar_model`): Clementine's fish story drawn as a bar model of
 * anemone rooms. The whole room is on top, the two part rooms under it; each part's number sits in a
 * bubble at its left, the whole's above it (clear of the corner buttons), and the story's unknown in an open clam "?". The known schools are already
 * home; the child swims fish from the tray into the clam's room, one per fish counted.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — fish swimming into anemone rooms;
 *   pictorial — the same boxes and moves as a plain bar drawing with dots;
 *   abstract  — the story's number sentence ("5 + ? = 8") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * Sound events this board should fire once the audio system lands (docs/plans/specs/audio-music-sfx.md):
 * `garden.fish.pickup` (a fish lifted), `garden.fish.swim-in` (a fish lands in the open room),
 * `garden.fish.swim-home` (a fish goes back to the tray), and the shared `answer.correct` /
 * `answer.retry` beats the player already plays as chimes. Today they are the Stage's scene events
 * (`pickup` / `drop` with a snap id or null), forwarded through `onSceneEvent`.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { barLabels, barBox, buildBarModelScene, BAR_SCENE_W, FISH } from "../scenes/barModelScene";
import type { SceneTier } from "../scenes/tier";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { GardenFloor, NumberBubble } from "../game/gardenArt";
import { gardenFishSkin } from "../game/gardenStory";

export interface BarModelProps extends RendererProps {
  /** Kept for API compatibility with the other scene adapters; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BarModel(props: BarModelProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="bar-model" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <BarModelBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function BarModelBoard({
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
}: BarModelProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildBarModelScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  if (activity.type !== "bar_model") return null;
  const labels = barLabels(activity);
  // The tray of fish rests on the sandy floor under the bar (each fish's tray spot is its origin).
  const trayYs = [...interaction.scene.entities.values()].map((e) => e.data?._originY).filter((y): y is number => typeof y === "number");
  const floorY = Math.max(barBox(0).cy + barBox(0).h / 2, ...trayYs) + FISH.h / 2 + 4;

  const isPine = activity.place === "pine_hollow";
  const isTermite = activity.place === "termite_towers";
  const pieceSkin = isPine ? () => "pinecone" as const : isTermite ? () => "pod" as const : gardenFishSkin;
  const label = isPine
    ? "Marty's pine log: a big room for all pinecones, two rooms for the parts, and pinecones to place"
    : isTermite
      ? "Ziggy's mound steps: a big room for all acacia pods, two rooms for the parts, and pods to place"
      : "Clementine's coral garden: a big room for the whole school, two rooms for the parts, and fish to swim into the room with the question mark";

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
        pieceSkin={pieceSkin}
        label={label}
        decor={
          <g>
            {!isPine && !isTermite && <GardenFloor width={BAR_SCENE_W} y={floorY} />}
            {(["whole", 0, 1] as const).map((slot) => {
              const b = barBox(slot);
              const value = labels[String(slot) as "whole" | "0" | "1"];
              return <NumberBubble key={String(slot)} x={b.bubbleX} y={b.bubbleY} value={value} pictorial={false} />;
            })}
          </g>
        }
        decorBounds={{ x: -4, y: -24, w: BAR_SCENE_W + 8, h: floorY + 44 }}
      />
      <DoneButton testId="barmodel-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
