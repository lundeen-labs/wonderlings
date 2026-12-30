/**
 * Number bond in Hammock Hollow: two parts make a whole. Zen's hammock is the whole and two leaf nests
 * hanging from it on vines are the parts; the known circles already hold their coconuts and show their
 * numerals on wooden tags. The child drags (or taps, or moves with the keyboard) coconuts from the tray into
 * the one empty circle, then presses Done. The answer is how many are in it (see numberBondScene).
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — coconuts into the hammock or a nest;
 *   pictorial — the same moves with dots into three plain circles joined by lines;
 *   abstract  — the sentence only ("3 + ? = 7") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * Plays on the shared {@link Stage}: every coconut is a real button, the hint ring falls on the empty
 * circle (`bond-missing`), and the count in the empty circle is said in words as well as on its tag.
 */

import { useMemo } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { asBond, BOND_H, BOND_SNAP_ID, BOND_W, buildNumberBondScene, missingSpot, spotValue } from "../scenes/numberBondScene";
import type { SceneTier } from "../scenes/tier";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { BondBoard, type BondCircle } from "../game/hammockArt";

export interface NumberBondProps extends RendererProps {
  /** Kept for API compatibility with the other renderers; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function NumberBond(props: NumberBondProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="number-bond" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <NumberBondBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function NumberBondBoard({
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
}: NumberBondProps & { tier: SceneTier }) {
  const bond = useMemo(() => asBond(activity), [activity]);
  const interaction = useInteraction(() => buildNumberBondScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const placed = interaction.scene.snaps.find((s) => s.id === BOND_SNAP_ID)?.occupants.length ?? 0;
  const missing = missingSpot(bond);
  const circles: BondCircle[] = (["whole", "left", "right"] as const).map((spot) =>
    spot === missing ? { spot, value: null, drawn: 0 } : { spot, value: spotValue(bond, spot), drawn: spotValue(bond, spot) },
  );
  const things = "coconuts";
  const where = missing === "whole" ? "the hammock, the whole" : "the empty nest, a part";
  const known =
    bond.missing === "whole"
      ? `One part is ${bond.parts[0]}. The other part is ${bond.parts[1]}.`
      : `The whole is ${bond.whole}. One part is ${bond.parts[0]}.`;

  return (
    <div className="flex flex-col">
      <p data-testid="bond-known" className="sr-only">
        {known}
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
        label={`Zen's hammock is the whole, two leaf nests are the parts. ${known} Put coconuts in ${where}.`}
        decor={<BondBoard circles={circles} placed={placed} pictorial={false} />}
        decorBounds={{ x: 0, y: 0, w: BOND_W, h: BOND_H }}
      />
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 sm:items-end sm:gap-x-6">
        <p
          data-testid="bond-count"
          aria-live="polite"
          className="m-0 flex w-fit items-center justify-center gap-1.5 rounded-full border-[3px] border-jg-ink bg-white px-3 py-0.5 text-sm font-black text-jg-ink sm:mb-3 sm:gap-2 sm:px-5 sm:py-1 sm:text-xl"
        >
          <span aria-hidden="true">🥥</span>
          {placed} {placed === 1 ? things.slice(0, -1) : things} in {missing === "whole" ? "the hammock" : "the nest"}
        </p>
        <DoneButton testId="bond-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
      </div>
    </div>
  );
}
