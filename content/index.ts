import type { Activity, HintStep } from "../core/types";
import { exprValue } from "./balance";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog"; // the Jungle regions an item with no place plays in
import { activitySchema } from "./schema";
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  leapFrogItems,
  savedBalanceItems,
  compareQuantityItems,
  reefItems,
  octopusCaveItems,
  jungleAreaItems,
} from "./generators";
import { gardenItems } from "./gardenGenerators"; // Coral Garden: story problems and three schools
import { patternStripItems, sortBinsItems } from "./treetopsItems"; // Toucan Treetops
import { growsByOne, repeatsUnit } from "../core/treetops"; // a pattern's own rule
import { PRODUCIBLE_TAGS } from "../player/diagnose";
import { CORRECTIONS } from "./misconceptions";
import { hintsFor, type ResolvedHint } from "./hintLibrary";
import { assertKindFloors } from "./kindFloor"; // at least 24 items per kind, or a small-range floor with its reason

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


/**
 * A balance item's own rules. The box is encoded in the content data as its intended answer, so both
 * sides are fully evaluable: a pan the child loads must balance the other side. A true/false item
 * (`missing: "neither"`) may be false, which is the point of it, and has no box. A box inside a side
 * (`unknown`) needs that side to be a sum, with at least one stone in the box and one beside it.
 */
function checkBalance(item: Extract<Activity, { type: "balance_equation" }>): void {
  const lhs = exprValue(item.left);
  const rhs = exprValue(item.right);
  if (item.missing === "neither") {
    if (item.unknown !== undefined) throw new Error(`True/false balance_equation ${item.id} cannot have a box`);
    return;
  }
  if (lhs !== rhs) {
    throw new Error(`Unbalanced balance_equation ${item.id}: left=${lhs} != right=${rhs}`);
  }
  if (item.unknown === undefined) return;
  const side = item[item.missing];
  if (typeof side === "number" || side.op !== "+") {
    throw new Error(`balance_equation ${item.id}: a box inside a side needs that side to be a sum`);
  }
  if (side.left < 1 || side.right < 1) {
    throw new Error(`balance_equation ${item.id}: the box and the stones beside it must each be at least 1`);
  }
}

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
    if (item.type === "balance_equation") checkBalance(item);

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

/** Every item written so far, live or not. */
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
    ...patternStripItems(),
    ...sortBinsItems(),
    ...jungleAreaItems(),
  ];
  validateContent(items); // fail the build/import on any invalid content row
  return items;
}

/**
 * Whether an item can be served now: every skill it exercises is in the live graph (`SKILL_DAG`). An
 * item tagged with a skill that is only charted (`story/skills.ts`), because its place or land has not
 * opened, is not: the session must never serve a skill whose place the child cannot visit.
 */
export function isLiveItem(item: Activity): boolean {
  if (!item.skills.every((skill) => Object.hasOwn(SKILL_DAG, skill))) return false;
  // An item with no `place` plays in a Jungle region (its guide, story and board). One whose skill is
  // another place's (Kelp Forest's subtraction, Hammock Hollow's adding to and taking from) waits: that
  // place serves its own items, so these never play under the wrong guide.
  return item.place !== undefined || item.skills.every((skill) => REGIONS.some((r) => r.skills.includes(skill)));
}

// Validated at module load — importing this module throws on invalid content.
const ALL_CONTENT: Activity[] = assembleContent();

/** The served pool: every live item (the session, the warm-up, the narration and the Godot export read it). */
export const CONTENT: Activity[] = ALL_CONTENT.filter(isLiveItem);
assertKindFloors(CONTENT); // fail the build on a served kind with fewer items than its floor

/**
 * Items held out of `CONTENT`: those whose skill is only charted, and Banana Grove's old hops of 2 or more,
 * now Hammock Hollow's `operations.join_separate_10`. Hammock Hollow plays number bonds, not a number line,
 * so the hops wait; the ids stay defined, so no save loses one, and a hop a save solved still counts toward
 * the skill's range (`keptLadders` in `shell/session.ts`). docs/curriculum/land-alignment.md gives each its
 * one home. (The old subtraction facts play at Kelp Forest: they carry `place: "kelp_forest"`.)
 */
export const WAITING_CONTENT: Activity[] = ALL_CONTENT.filter((item) => !isLiveItem(item));

/**
 * Items no longer served by any place, kept with their ids so a save that names one still finds it:
 * Seesaw River's 50 old plain-sum balance items (`savedBalanceItems`). Validated like every other item.
 * A save's right answers on them still count toward `equality.relation`'s range (`keptLadders`).
 */
export const RETIRED_CONTENT: Activity[] = savedBalanceItems();
validateContent(RETIRED_CONTENT);
