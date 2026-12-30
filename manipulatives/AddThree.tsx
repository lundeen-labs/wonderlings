/**
 * Coral Garden's three schools (`add_three`): three anemone rooms, each holding a school of fish of
 * its own shape (clownfish, blue tang, puffer) with its number in a bubble under it, and two coral
 * ten-frames above. The child swims the fish up into the ten-frames; the strategy the hints name is
 * to fill the first ten with the two schools that make ten, then add the third (1.OA.3).
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — fish and coral;
 *   pictorial — the same rooms, cells and moves as a plain drawing with dots;
 *   abstract  — "7 + 5 + 3 = ?" on the {@link AbstractPad}.
 *
 * Sound events for the audio system (docs/plans/specs/audio-music-sfx.md): `garden.fish.pickup`,
 * `garden.fish.swim-in` (a fish lands in a cell), `garden.fish.swim-home`, and `garden.ten.filled`
 * (the first ten-frame's tenth cell fills: the made ten), plus the shared answer beats.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildAddThreeScene, FRAME_TOP, FRAME_X, GARDEN_CELL, ROOM, ROOM_X } from "../scenes/addThreeScene";
import type { SceneTier } from "../scenes/tier";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { CoralFrame, GardenFloor, GardenRoom, NumberBubble } from "../game/gardenArt";
import { gardenFishSkin } from "../game/gardenStory";

export interface AddThreeProps extends RendererProps {
  /** Kept for API compatibility with the other scene adapters; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

const SCENE_W = FRAME_X[1] + 5 * GARDEN_CELL + 40;
/** Scene px of open water left of the board (see decorBounds). */
const LEFT_ROOM = 70;

export default function AddThree(props: AddThreeProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="add-three" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <AddThreeBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function AddThreeBoard({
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
}: AddThreeProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildAddThreeScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  if (activity.type !== "add_three") return null;
  const bubbleY = ROOM.top + ROOM.h + 30;

  const isSky = activity.place === "balloon_port";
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
        pieceSkin={isSky ? () => "lantern" as const : gardenFishSkin}
        label={
          isSky
            ? `Hummy's balloon port: two sky frames and three baskets holding ${activity.addends[0]}, ${activity.addends[1]} and ${activity.addends[2]} sky lanterns`
            : `Clementine's coral ten-frames, and three schools of fish: ${activity.addends[0]} clownfish, ${activity.addends[1]} blue tangs and ${activity.addends[2]} puffer fish`
        }
        decor={
          <g>
            {FRAME_X.map((x) =>
              isSky ? (
                <rect key={x} x={x} y={FRAME_TOP} width={5 * GARDEN_CELL} height={2 * GARDEN_CELL} rx={16} fill="#F0F9FF" fillOpacity={0.45} stroke="#2B4C7E" strokeWidth={3} />
              ) : (
                <CoralFrame key={x} x={x} y={FRAME_TOP} w={5 * GARDEN_CELL} h={2 * GARDEN_CELL} pictorial={false} />
              ),
            )}
            {!isSky && <GardenFloor width={SCENE_W} y={bubbleY + 26} />}
            {ROOM_X.map((x, school) => (
              <g key={x}>
                {isSky ? (
                  <rect x={x} y={ROOM.top} width={ROOM.w} height={ROOM.h} rx={16} fill="#FFF7E0" fillOpacity={0.55} stroke="#6A482A" strokeWidth={3} />
                ) : (
                  <GardenRoom x={x} y={ROOM.top} w={ROOM.w} h={ROOM.h} pictorial={false} />
                )}
                <NumberBubble x={x + ROOM.w / 2} y={bubbleY} value={activity.addends[school]} pictorial={false} />
              </g>
            ))}
          </g>
        }
        // Room at the left for the Map button that floats top-left on a sideways phone: the coral ten-frames
        // sit clear of it instead of under it (the sound button on the right stays clear without any).
        decorBounds={{ x: -LEFT_ROOM, y: 0, w: SCENE_W + LEFT_ROOM, h: bubbleY + 46 }}
      />
      <DoneButton testId="addthree-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
