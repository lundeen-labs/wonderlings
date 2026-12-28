/**
 * Ten-frame manipulative — the reference adapter. It builds the ten-frame
 * {@link Scene} ({@link buildTenFrameScene}), binds it with {@link useInteraction},
 * and plays it on the shared {@link Stage}: in Banana Grove the child drags (or taps)
 * bananas into the ten pockets of Beaker's woven basket; a teen number on Tower Cliffs
 * fills Atlas's wooden crates with nuts, one crate per ten. All gesture, keyboard and
 * answer logic lives in the runtime + stage; this component only supplies the decor
 * and the Done button.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — bananas into a basket (nuts into crates for teen numbers);
 *   pictorial — the same cells and moves drawn as dots in an ink-outlined frame;
 *   abstract  — the sentence only ("5 + 2 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change (progression, a fallback after
 * misses, "Show me with blocks") builds a fresh scene at the new tier.
 *
 * `testHarness` is kept for API compatibility with the earlier Pixi build (it forced
 * the DOM path); the stage is DOM/SVG only now, so it has no effect.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildTenFrameScene, CHAIN, chainCellCenter, chainSize } from "../scenes/tenFrameScene";
import type { SceneTier } from "../scenes/tier";
import { canvasSize, cellLayout, CELL, CELLS_PER_FRAME, GAP, PAD, ROWS } from "./layout";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { BasketFrame, CrateFrame } from "../game/boards";

export interface TenFrameProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function TenFrame(props: TenFrameProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="ten-frame" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <TenFrameBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function TenFrameBoard({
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
}: TenFrameProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildTenFrameScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const frames = activity.type === "ten_frame_build" ? activity.frames : 1;
  const { width, height } = canvasSize(frames);
  const pictorial = tier === "pictorial";
  const chain = activity.type === "ten_frame_build" && activity.layout === "chain" && frames === 1;
  const bananaGrove = activity.type === "ten_frame_build" && frames === 1;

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
        pieceSkin={bananaGrove ? () => "banana" : undefined}
        themedSlots={bananaGrove}
        hintHighlight={hintHighlight}
        label={
          bananaGrove
            ? chain
              ? "Two banana baskets of five spaces each, and bananas to put in them"
              : "Banana basket with ten spaces, and bananas to put in it"
            : pictorial
              ? "Two ten-frames with ten spaces each, and dots to put in them"
              : "Two nut crates with ten spaces each, and nuts to put in them"
        }
        decor={
          chain ? (
            <g>
              {[0, 1].map((c) => {
                const top = chainCellCenter(c * 5);
                return (
                  <BasketFrame
                    key={c}
                    x={top.x - CELL / 2 - 6}
                    y={top.y - CELL / 2 - 6}
                    w={CELL + 12}
                    h={5 * CHAIN.link + 8}
                  />
                );
              })}
            </g>
          ) : (
            <g>
              {/* one frame per ten, so a teen number reads as "a full ten and some more" */}
              {Array.from({ length: frames }, (_, f) => {
                const box = {
                  x: 2,
                  y: cellLayout(f * CELLS_PER_FRAME).y - PAD / 2 - 2,
                  w: width - 4,
                  h: ROWS * CELL + (ROWS - 1) * GAP + PAD + 4,
                };
                if (!bananaGrove && pictorial) {
                  return (
                    <rect key={f} {...box} width={box.w} height={box.h} rx={6} fill="#ffffff" stroke={INK} strokeWidth={2.5} />
                  );
                }
                return bananaGrove ? <BasketFrame key={f} {...box} /> : <CrateFrame key={f} {...box} />;
              })}
            </g>
          )
        }
        decorBounds={chain ? { x: -60, y: 0, w: chainSize().width + 120, h: chainSize().height } : { x: 0, y: 0, w: width, h: height }}
      />
      <DoneButton testId="tenframe-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
