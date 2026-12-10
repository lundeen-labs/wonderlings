import type { Activity } from "../core/types";
import {
  type BalanceActivity,
  balanceKey,
  exprLabel,
  exprValue,
  givenOnPan,
  isJudgeItem,
  missingLabel,
  missingSide,
  shownSide,
} from "../content/balance";

export interface BalanceSpec {
  /** Which pan the child must build (the unknown side). */
  missing: "left" | "right";
  /** The opposite (known) pan that is shown to the child. */
  shownSide: "left" | "right";
  /** Numeric weight on the known pan. */
  shownValue: number;
  /** Display label for the known pan (e.g. "3 + 4" or "7"). */
  shownLabel: string;
  /** Stones already fixed on the child's pan: the known part of a partly-hidden side ("? + 6" has 6). */
  given: number;
  /** The child's pan as written: "?" when the whole pan is the box, else "? + 6" or "2 + ?". */
  missingLabel: string;
  /** The number in the box: how many stones the child adds (the answer key). */
  key: number;
}

/** Narrow the activity union to a balance item with a pan to load (a true/false item has none). */
export function asBalance(activity: Activity): BalanceSpec {
  if (activity.type !== "balance_equation") {
    throw new Error(`BalanceScale received a ${activity.type} activity`);
  }
  const shown = shownSide(activity); // throws for a true/false item
  return {
    missing: missingSide(activity),
    shownSide: shown,
    shownValue: exprValue(activity[shown]),
    shownLabel: exprLabel(activity[shown]),
    given: givenOnPan(activity),
    missingLabel: missingLabel(activity),
    key: balanceKey(activity),
  };
}

/** A true/false balance item: both sides as loaded, and whether they weigh the same. */
export interface JudgeSpec {
  leftValue: number;
  rightValue: number;
  leftLabel: string;
  rightLabel: string;
  /** Whether the seesaw stays level: the truth of the equation. */
  holds: boolean;
}

/** Narrow the activity union to a true/false balance item. */
export function asJudge(activity: Activity): JudgeSpec {
  if (activity.type !== "balance_equation" || !isJudgeItem(activity)) {
    throw new Error(`The true/false seesaw received ${activity.id}`);
  }
  const leftValue = exprValue(activity.left);
  const rightValue = exprValue(activity.right);
  return {
    leftValue,
    rightValue,
    leftLabel: exprLabel(activity.left),
    rightLabel: exprLabel(activity.right),
    holds: leftValue === rightValue,
  };
}

/** True for a balance item the child answers true or false. */
export function isJudge(activity: Activity): activity is BalanceActivity & { missing: "neither" } {
  return activity.type === "balance_equation" && isJudgeItem(activity);
}

// --- Pixel geometry for the Pixi pan-balance scene -------------------------

/** Overall scene size. */
export const SCENE_W = 360;
export const SCENE_H = 240;

/** Beam pivot (fulcrum apex) location. */
export const PIVOT_X = SCENE_W / 2;
export const PIVOT_Y = 96;

/** Half-length of the beam (pan attachment is at the beam ends). */
export const BEAM_HALF = 130;
/** Beam thickness. */
export const BEAM_H = 10;

/** Drop from a beam end down to its pan. */
export const PAN_DROP = 56;
/** Pan plate half-width and height. */
export const PAN_HALF_W = 52;
export const PAN_H = 12;

/** Fulcrum (triangular post) base half-width and the post height down to the floor. */
export const FULCRUM_HALF_W = 34;
export const FLOOR_Y = SCENE_H - 18;

/** Weight disc radius and spacing when stacked on a pan. */
export const DISC_R = 9;
export const DISC_GAP = 4;
/** Discs per row before stacking upward. */
export const DISCS_PER_ROW = 5;

/**
 * Local-space disc positions for `count` weights on a pan, laid out in rows of
 * `DISCS_PER_ROW` stacking upward from the pan plate. Origin is the pan center.
 */
export function discPositions(count: number): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const step = DISC_R * 2 + DISC_GAP;
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / DISCS_PER_ROW);
    const col = i % DISCS_PER_ROW;
    const inRow = Math.min(count - row * DISCS_PER_ROW, DISCS_PER_ROW);
    const rowWidth = (inRow - 1) * step;
    out.push({
      x: -rowWidth / 2 + col * step,
      y: -PAN_H / 2 - DISC_R - row * step,
    });
  }
  return out;
}
