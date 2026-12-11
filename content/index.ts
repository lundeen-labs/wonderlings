import type { Activity, HintStep } from "../core/types";
import { exprValue } from "../core/balance";
import { SKILL_DAG } from "../mastery/dag";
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
} from "./generators";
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

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    activitySchema.parse(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
    if (item.type === "balance_equation") checkBalance(item);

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
  return item.skills.every((skill) => Object.hasOwn(SKILL_DAG, skill));
}

// Validated at module load — importing this module throws on invalid content.
const ALL_CONTENT: Activity[] = assembleContent();

/** The served pool: every live item (the session, the warm-up, the narration and the Godot export read it). */
export const CONTENT: Activity[] = ALL_CONTENT.filter(isLiveItem);

/**
 * Items already written for a place that has not opened, held out of `CONTENT` until its skills move into
 * `SKILL_DAG`: Kelp Forest's subtraction facts (`subtraction.within_20`) and Hammock Hollow's hops of 2 or
 * more (`operations.join_separate_10`). docs/curriculum/land-alignment.md gives each its one home.
 */
export const WAITING_CONTENT: Activity[] = ALL_CONTENT.filter((item) => !isLiveItem(item));
