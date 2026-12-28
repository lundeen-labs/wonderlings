/**
 * Quick look at Jaguar Rocks: Sage shows things in groups (spots on a rock die, paw prints, fireflies in a
 * ten-frame, fingers, berries on two leaves) and the child taps the stone number card for how many.
 *
 * NO timer and no flash: the picture stays in view the whole time, and nothing is hidden or counted down
 * (non-negotiable). Subitizing is taught by seeing the groups, which the hint rings ("3 and 2").
 *
 * The cards: 1 to 5 for a quick look within 5, else 1 to 10 in two rows of five. Each card is a real button
 * named by its number, at least 56 px, drawn as a stone with the numeral big inside (ink with a white halo);
 * a tap commits that number (no Done). Tab and Enter or Space work; the picture is one labelled image.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`): concrete draws Sage's jungle things,
 * pictorial the same positions as plain dots, abstract the groups as numbers ("4 + 1") with no picture.
 */

import { useId } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { LOOK_H, LOOK_W, LookPicture } from "../game/rocksArt";
import { NUMERAL_HALO, NumberShape } from "../game/padArt";
import { areaSpriteUrl } from "../game/areaSprites";
import { PALETTE } from "../game/palette";

type Look = Extract<Activity, { type: "quick_look" }>;

function asLook(activity: Activity): Look {
  if (activity.type !== "quick_look") throw new Error(`QuickLook expected quick_look, got ${activity.type}`);
  return activity;
}

/** What the picture shows, in words, for a screen reader: the things and the groups the eye sees. */
const THING: Record<Look["arrangement"], [string, string]> = {
  dice: ["spot on Sage's rock", "spots on Sage's rock"],
  scatter: ["paw print", "paw prints"],
  ten_frame: ["firefly in the frame", "fireflies in the frame"],
  fingers: ["finger up", "fingers up"],
  domino: ["berry on the leaves", "berries on the leaves"],
};

function pictureLabel(look: Look): string {
  const [one, many] = THING[look.arrangement];
  const groups = look.groups.map((g) => `a group of ${g}`).join(" and ");
  return look.groups.length > 1 ? `${groups}: ${many}` : `${look.count === 1 ? one : many}, in one group`;
}

/** The cards on offer: 1 to 5 within five, 1 to 10 for a structured look past five. */
export function cardNumbers(look: Look): number[] {
  const top = look.count <= 5 && look.arrangement !== "ten_frame" && look.arrangement !== "fingers" ? 5 : 10;
  return Array.from({ length: top }, (_, i) => i + 1);
}

export interface QuickLookProps extends RendererProps {
  /** Accepted for prop-shape parity with the other renderers. */
  testHarness?: boolean;
}

export default function QuickLook({ activity, onAnswer, cpaLevel, hintHighlight, reducedMotion, calmMode = false, celebrating = false }: QuickLookProps) {
  const look = asLook(activity);
  const level = cpaLevel ?? activity.cpa;
  const titleId = useId();
  const motion = !reducedMotion && !calmMode;
  const rings = hintHighlight !== undefined;
  const cards = cardNumbers(look);
  const stoneUrl = areaSpriteUrl("stone-card");

  return (
    <div data-testid="quick-look" data-tier={level} data-arrangement={look.arrangement} className="flex h-full min-h-0 flex-col items-center gap-3 short:gap-2">
      {level === "abstract" ? (
        <p data-testid="look-sentence" className="m-0 text-5xl font-black text-jg-ink" style={{ textShadow: NUMERAL_HALO }}>
          <span className="sr-only">How many in all? </span>
          {look.groups.join(" + ")} <span aria-hidden="true">= ?</span>
        </p>
      ) : (
        <div className="relative min-h-[96px] w-full max-w-[820px] flex-1">
          <svg
            data-testid="look-picture"
            role="img"
            aria-labelledby={titleId}
            viewBox={`0 0 ${LOOK_W} ${LOOK_H}`}
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 h-full w-full"
          >
            <title id={titleId}>{pictureLabel(look)}</title>
            <LookPicture look={look} pictorial={false} rings={rings} pulse={motion} />
          </svg>
        </div>
      )}
      <fieldset
        aria-label="Number cards: how many do you see?"
        data-testid="look-cards"
        className="m-0 grid min-w-0 gap-2.5 border-0 p-0 short:gap-1.5"
        style={{ gridTemplateColumns: `repeat(${Math.min(5, cards.length)}, minmax(56px, 64px))` }}
      >
        {cards.map((n) => (
          <button
            key={n}
            type="button"
            data-testid={`look-card-${n}`}
            aria-label={String(n)}
            disabled={celebrating}
            onClick={() => onAnswer({ kind: "count", value: n })}
            className="relative flex aspect-square min-h-14 min-w-14 cursor-pointer items-center justify-center rounded-2xl border-0 bg-transparent p-0 text-[30px] font-black text-jg-ink transition-transform duration-100 hover:scale-105 active:translate-y-1 disabled:cursor-default disabled:opacity-60"
            style={stoneUrl ? { backgroundImage: `url(${stoneUrl})`, backgroundSize: "contain" } : undefined}
          >
            {!stoneUrl && <NumberShape look="stone" />}
            <span aria-hidden="true" className="relative" style={{ textShadow: NUMERAL_HALO, color: PALETTE.ink }}>
              {n}
            </span>
          </button>
        ))}
      </fieldset>
    </div>
  );
}
