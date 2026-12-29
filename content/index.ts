import type { Activity, HintStep } from "../core/types";
import { evalExpr } from "../core/math";
import { activitySchema } from "./schema";
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  leapFrogItems,
  compareQuantityItems,
  reefItems,
  octopusCaveItems,
  jungleAreaItems,
} from "./generators";
import { balloonPortAddThreeItems, gardenItems } from "./gardenGenerators"; // Coral Garden + Balloon Port
import { patternStripItems, sortBinsItems } from "./treetopsItems"; // Toucan Treetops + Cloud Meadow
import { mathMidItems } from "./mathMid";
import { mathAdvItems } from "./mathAdv";
import { readingItems } from "./readingItems";
import { scienceItems } from "./scienceItems";
import { growsByOne, repeatsUnit } from "../core/treetops"; // a pattern's own rule
import { PRODUCIBLE_TAGS } from "../player/diagnose";
import { CORRECTIONS } from "./misconceptions";
import { hintsFor, type ResolvedHint } from "./hintLibrary";

/** The four hint rungs every item must resolve with non-empty copy (spec §8). */
const HINT_RUNGS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"];

/**
 * Build-failing hint-coverage invariant (spec §18): every rung must carry
 * non-empty `speech` AND `caption` so a pre-reader is never left without a
 * spoken cue or on-screen text. Exported so the guard can be unit-tested against
 * a hand-built (intentionally blank) rung record without a `hintsFor` seam.
 */
export function assertHintCoverage(
  hints: Record<HintStep, ResolvedHint>,
  id: string,
): void {
  for (const rung of HINT_RUNGS) {
    const h = hints[rung];
    if (!h || h.speech.trim() === "" || h.caption.trim() === "") {
      throw new Error(
        `Incomplete hint coverage for ${id}: rung "${rung}" needs non-empty speech and caption`,
      );
    }
  }
}

/** Build-failing check for balanced equations (skipping judge=true true/false checks). */

/**
 * A pattern strip's answer must follow its own rule, so its nests can be filled one right way: a
 * copy repeats the model, "extend" and "unit" keep repeating the unit, "grow" grows by one.
 */
function assertPatternRule(item: Extract<Activity, { type: "pattern_strip" }>): void {
  const strip = [...item.shown, ...item.answer];
  const ok =
    item.mode === "copy"
      ? item.answer.join() === item.shown.join() && repeatsUnit(item.shown, item.unit)
      : item.mode === "extend"
        ? repeatsUnit(strip, item.unit) && item.shown.length >= item.unit.length * 2
        : item.mode === "unit"
          ? item.answer.join() === item.unit.join() && repeatsUnit(item.shown, item.unit) && item.shown.length >= item.unit.length * 2
          : item.unit.length === 2 && growsByOne(strip, item.unit) && growsByOne(item.shown, item.unit);
  if (!ok) throw new Error(`Pattern strip ${item.id} does not follow its ${item.mode} rule`);
}

/** A sort's baskets are all different and take every piece; a match's nests all want the pile's one kind. */
function assertSortable(item: Extract<Activity, { type: "sort_bins" }>): void {
  const ok =
    item.mode === "sort"
      ? new Set(item.bins).size === item.bins.length && item.items.every((p) => item.bins.includes(p)) && item.bins.every((b) => item.items.includes(b))
      : item.items.length >= item.bins.length && [...item.items, ...item.bins].every((p) => p === item.bins[0]);
  if (!ok) throw new Error(`Sort bins ${item.id} cannot be sorted as its ${item.mode} says`);
}

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    activitySchema.parse(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
    if (item.type === "balance_equation" && !item.judge) {
      const lhs = evalExpr(item.left);
      const rhs = evalExpr(item.right);
      if (lhs !== rhs) {
        throw new Error(
          `Unbalanced balance_equation ${item.id}: left=${lhs} != right=${rhs}`,
        );
      }
    }

    if (item.type === "pattern_strip") assertPatternRule(item);
    if (item.type === "sort_bins") assertSortable(item);
    if (item.type === "number_bond" && item.parts[0] + item.parts[1] !== item.whole) {
      throw new Error(`Number bond ${item.id}: parts ${item.parts.join(" + ")} do not make the whole ${item.whole}`);
    }
    if (item.type === "quick_look" && item.groups.reduce((a, b) => a + b, 0) !== item.count) {
      throw new Error(`Quick look ${item.id}: groups ${item.groups.join(" + ")} do not make ${item.count}`);
    }

    // ---- Misconception closure (spec §18) ----
    const declared = item.misconceptionTags ?? [];
    // (a) Every declared tag must resolve to a child-facing correction, else a
    //     diagnosed misconception would have nothing to say.
    for (const tag of declared) {
      if (!CORRECTIONS[tag]) {
        throw new Error(
          `Missing CORRECTIONS entry for misconception tag "${tag}" declared by ${item.id}`,
        );
      }
    }
    // (b) Every tag the diagnoser CAN emit for this type must be declared, so a
    //     diagnoser can never surface a tag the item didn't carry.
    for (const producible of PRODUCIBLE_TAGS[item.type]) {
      if (!declared.includes(producible)) {
        throw new Error(
          `Item ${item.id} is missing producible misconception tag "${producible}"`,
        );
      }
    }

    // ---- Hint coverage (spec §18) ----
    assertHintCoverage(hintsFor(item), item.id);
  }
}

function assembleContent(): Activity[] {
  const items: Activity[] = [
    ...tenFrameBuildItems(),
    ...makeTenItems(),
    ...factRecallItems(),
    ...baseTenItems(),
    ...balanceEquationItems(),
    ...numberLineJumpItems(),
    ...leapFrogItems(),
    ...compareQuantityItems(),
    ...reefItems(),
    ...octopusCaveItems(), // Octopus Cave: Inky's pearl path to 120
    ...gardenItems(),
    ...balloonPortAddThreeItems(),
    ...patternStripItems(),
    ...sortBinsItems(),
    ...jungleAreaItems(),
    ...mathMidItems(),
    ...mathAdvItems(),
    ...readingItems(),
    ...scienceItems(),
  ];
  validateContent(items); // fail the build/import on any invalid content row
  return items;
}

// Validated at module load — importing this module throws on invalid content.
export const CONTENT: Activity[] = assembleContent();
