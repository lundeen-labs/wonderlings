/**
 * Scene builder for the pan-balance manipulative — the data the new `interaction/`
 * runtime plays. Mirrors the REFERENCE ten-frame port ({@link import("./tenFrameScene").buildTenFrameScene}):
 * it turns a `balance_equation` {@link Activity} into a pure {@link Scene} (one pan =
 * a high-capacity magnetic snap target on the MISSING side, a tray of draggable
 * `weight` entities, and a `deriveAnswer` that reports how many weights sit on the pan).
 * The adapter component ({@link import("../manipulatives/BalanceScale").default})
 * feeds this to {@link import("../interaction/useInteraction").useInteraction}; the
 * kernel owns all gesture/keyboard behavior, so this file is just geometry + the
 * answer rule + the balance read-out the adapter surfaces as text.
 *
 * Direct-manipulation model (replaces the old +/- stepper): the child DRAGS a weight
 * from the tray onto the missing pan. The pan is one snap that `accepts: ["weight"]`
 * with capacity high enough for any K-2 key; dropping inside its magnetic radius snaps
 * the weight to the pan and marks it occupied. The committed answer is the number of
 * weights currently on the pan — identical to what the old renderer produced, so
 * `gradeAnswer` (value === the number in the box, `balanceKey`) is unchanged.
 *
 * The KNOWN side (the fixed weights, e.g. `3 + 4`) is described to the adapter via
 * {@link asBalance} (`shownValue` + `shownLabel`) and rendered as static/labelled text;
 * the "balanced / needs more / too many" state is derived from the pan occupant count
 * and surfaced by the adapter as text + `aria-live` (never color alone).
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, arrangeOccupants, createScene } from "../interaction/scene";
import {
  asBalance,
  type BalanceSpec,
  SCENE_H,
  PIVOT_X,
  PIVOT_Y,
  BEAM_HALF,
  PAN_DROP,
  DISC_R,
} from "../manipulatives/balanceLayout";
import { sceneTier, type SceneTier } from "./tier";

/** The stable id of the single missing-side pan snap. */
export const PAN_SNAP_ID = "missing-pan";

/** Weight disc radius for the draggable entities (matches the layout's disc size). */
const WEIGHT_R = DISC_R + 4; // a touch larger than a stacked disc so it's grabbable
/** Pictorial weights are plain dots the size of the known side's drawn dots. */
const DOT_R = DISC_R + 1;

/**
 * Magnetic capture radius for the pan. Generous so an imprecise child drop still
 * clicks onto the pan plate — the "magnetic snap" the spec calls for.
 */
const PAN_SNAP_R = 84;

/** Drawn footprint of the pan's resting area; its bottom edge is the pan plate. */
const PAN_ZONE = { w: 128, h: 96 } as const;

/** Pan capacity — comfortably above any K-2 balance key (teens at most). */
const PAN_CAPACITY = 20;

/** Gap between the bottom of the scene and the tray row of weights. */
const TRAY_GAP = 26;
/** Horizontal pitch of weights laid out in the tray. */
const TRAY_PITCH = WEIGHT_R * 2 + 10;

/**
 * Pan-center x for a side. The beam runs ±{@link BEAM_HALF} from {@link PIVOT_X};
 * each pan hangs {@link PAN_DROP} below its beam end.
 */
function panCenter(side: "left" | "right"): { x: number; y: number } {
  const x = side === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  return { x, y: PIVOT_Y + PAN_DROP };
}

/** Narrow the activity union to the balance variant (reuses {@link asBalance}). */
function asBalanceBuild(activity: Activity): BalanceSpec {
  // asBalance throws on the wrong type, matching the ten-frame port's guard.
  return asBalance(activity);
}

/** The single missing-side pan as a high-capacity weight snap at the pan center. */
function buildPan(missing: "left" | "right"): SnapTarget {
  const { x, y } = panCenter(missing);
  return {
    id: PAN_SNAP_ID,
    // Zone centre sits half a zone above the plate so stones rest ON the pan.
    pos: { x, y: y - PAN_ZONE.h / 2 },
    size: { w: PAN_ZONE.w, h: PAN_ZONE.h },
    radius: PAN_SNAP_R,
    capacity: PAN_CAPACITY,
    occupants: [],
    accepts: ["weight"],
    a11yLabel: "balance pan",
  };
}

/** Weights per tray row before stacking downward. */
const TRAY_PER_ROW = 4;

/**
 * Build the tray of draggable weights below the scene, CENTERED under the missing
 * pan's x. Centering matters for the keyboard path: the DOM mirror's ArrowUp aims at
 * the nearest accepting snap that is *dominantly above* the held entity (|dy| ≥ |dx|),
 * so the tray must sit roughly under the pan for ArrowUp to reach it. We supply more
 * than any K-2 key needs so the child never runs out; a missed drop reverts a weight
 * to its tray "home" (the kernel records `_homeX/_homeY` on
 * {@link import("../interaction/scene").beginDrag}).
 */
function buildTray(supply: number, panX: number, tier: SceneTier): Entity[] {
  const r = tier === "pictorial" ? DOT_R : WEIGHT_R;
  const trayTop = SCENE_H + TRAY_GAP;
  const perRow = Math.min(TRAY_PER_ROW, supply);
  const rowWidth = (perRow - 1) * TRAY_PITCH;
  const startX = panX - rowWidth / 2;
  const weights: Entity[] = [];
  for (let i = 0; i < supply; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    weights.push({
      id: `weight-${i}`,
      kind: "weight",
      pos: {
        x: startX + col * TRAY_PITCH,
        y: trayTop + row * (WEIGHT_R * 2 + 10),
      },
      shape: { type: "circle", r },
      draggable: true,
      occupies: null,
      a11yLabel: `weight ${i + 1}`,
      // Stable forward Tab order after the pan.
      tabIndexOrder: i,
    });
  }
  return weights;
}

/**
 * The stones already fixed on the child's pan when part of that side is known ("? + 6" has six):
 * locked weights (`data.locked`) that sit on the pan from the start, count toward its weight, and
 * never move. The child's answer counts only the stones they add.
 */
function buildGiven(given: number, tier: SceneTier): Entity[] {
  const r = tier === "pictorial" ? DOT_R : WEIGHT_R;
  const stones: Entity[] = [];
  for (let i = 0; i < given; i++) {
    stones.push({
      id: `given-${i}`,
      kind: "weight",
      pos: { x: 0, y: 0 }, // placed on the pan by arrangeOccupants below
      shape: { type: "circle", r },
      draggable: false,
      occupies: PAN_SNAP_ID,
      a11yLabel: `stone already on the pan ${i + 1}`,
      tabIndexOrder: 1000 + i, // after the tray, which is what the child moves
      data: { locked: 1 },
    });
  }
  return stones;
}

/**
 * Compose the balance scene for an activity at a CPA level.
 *
 * Tiers: `concrete` is a wooden seesaw with stones; `pictorial` keeps the same pan,
 * the same tray and the same moves with each stone drawn as a plain dot (the
 * renderer draws the scale as a line drawing and the known side as the same dots).
 * The answer rule is identical at both tiers. `abstract` is answered on the
 * AbstractPad ("3 + 4 = ?"), so the renderer never builds a scene for it and
 * {@link sceneTier} rejects it here.
 */
export function buildBalanceScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asBalanceBuild(activity);
  const tier = sceneTier(cpaLevel);

  const pan = buildPan(spec.missing);
  // Supply enough to reach the key with headroom, without overfilling the pan past its capacity.
  const supply = Math.min(PAN_CAPACITY - spec.given, Math.max(spec.key + 4, 12));
  const weights = buildTray(supply, pan.pos.x, tier);
  const given = buildGiven(spec.given, tier);

  const entities = new Map<string, Entity>();
  for (const w of weights) entities.set(w.id, w);
  for (const g of given) entities.set(g.id, g);
  pan.occupants.push(...given.map((g) => g.id));

  /**
   * The answer = number of weights the CHILD put on the missing pan: the pan's occupants minus the
   * locked stones that were there from the start. That is the number in the box, which is what
   * `gradeAnswer` checks (`balanceKey`).
   */
  const deriveAnswer = (s: Scene): Answer => {
    const p = s.snaps.find((sn) => sn.id === PAN_SNAP_ID);
    const added = p ? p.occupants.filter((id) => !s.entities.get(id)?.data?.locked).length : 0;
    return { kind: "count", value: added };
  };

  const scene = createScene({ entities, snaps: [pan], allowPan: false, deriveAnswer });
  arrangeOccupants(scene, pan); // the given stones rest on the plate
  return scene;
}
