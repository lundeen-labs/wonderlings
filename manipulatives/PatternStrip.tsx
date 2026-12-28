/**
 * Palette's pattern strip in Toucan Treetops: her pattern sits in the nests along her branch, and the
 * child puts feathers, berries, flowers and leaves into the empty nests (drag, tap in order, or the
 * keyboard) to copy it, carry it on, build the part that repeats, or grow it. Graded on the sequence.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`), all on the same board and moves:
 *   concrete  - the story pieces in woven nests on a branch;
 *   pictorial - plain marks of five shapes (triangle, circle, star, diamond, square) in dashed spots;
 *   abstract  - letter tiles (A, B, C), the pattern's code.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildPatternStripScene, patternLayout, pieceOfEntity } from "../scenes/patternStripScene";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import { Branch, Canopy } from "../game/treetops";
import { treetopSkin } from "../game/treetopsStory";
import { patternLetters } from "../core/treetops";
import type { CpaLevel } from "../core/types";

export default function PatternStrip(props: RendererProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="pattern-strip" data-tier={level}>
      <PatternBoard key={level} {...props} level={level} />
    </div>
  );
}

function PatternBoard({ activity, reducedMotion, calmMode, celebrating, onUntouchedDone, bigCelebration, demonstrating, onAnswer, onSceneEvent, hintHighlight, level }: RendererProps & { level: CpaLevel }) {
  const interaction = useInteraction(() => buildPatternStripScene(activity, level), onAnswer, { reducedMotion, calmMode, onEvent: onSceneEvent });
  if (activity.type !== "pattern_strip") return null;
  const unit = activity.unit;
  const letters = patternLetters(unit);
  const layout = patternLayout(activity);
  const plain = false;
  const said = level === "abstract" ? "letter tiles" : "feathers, berries, flowers and leaves";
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
        tier={level === "abstract" ? "pictorial" : "concrete"}
        hintHighlight={hintHighlight}
        label={`Palette's branch: her pattern in her nests, your empty nests, and ${said} to put in them`}
        pieceSkin={(e) => treetopSkin(pieceOfEntity(e) ?? unit[0], level)}
        pieceCaption={level === "abstract" ? (e) => letters.get(pieceOfEntity(e) ?? unit[0]) : undefined}
        decor={
          <g>
            <Canopy x={0} y={0} w={layout.width} h={layout.height} pictorial={plain} />
            <Branch branches={layout.branches} pictorial={plain} />
          </g>
        }
        decorBounds={{ x: -8, y: -16, w: layout.width + 16, h: layout.height + 20 }}
      />
      <DoneButton testId="pattern-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
