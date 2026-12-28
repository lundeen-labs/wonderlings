/**
 * Scene builder for the number bond (Hammock Hollow) on the `interaction/` runtime, built like the
 * balance port ({@link import("./balanceScene").buildBalanceScene}): one high-capacity snap on the
 * MISSING circle of the bond, a tray of draggable counters (Zen's coconuts, or dots when pictorial),
 * and a `deriveAnswer` that counts the counters in the missing circle.
 *
 * The bond is three circles joined by lines: the whole on top (Zen's hammock) and the two parts below
 * (two leaf nests hanging from it on vines). The known circles are drawn, with their pieces and
 * numerals, by the renderer; only the missing circle is a drop target, so every counter the child
 * moves goes to the one place the answer is read from. The answer is a count, so it matches
 * `gradeAnswer`'s number_bond check (the whole, or the second part) exactly.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene } from "../interaction/scene";
import { markSize, sceneTier, type SceneTier } from "./tier";

/** The id of the one drop target, the missing circle (the hint ring and `gradeAnswer` read it). */
export const BOND_SNAP_ID = "bond-missing";

export const BOND_W = 440;
export const BOND_H = 300;

/** Where each of the bond's three circles rests, and its drawn footprint, in scene px. */
export const BOND_SPOTS = {
  whole: { x: 220, y: 100, w: 280, h: 96 },
  left: { x: 104, y: 240, w: 190, h: 92 },
  right: { x: 336, y: 240, w: 190, h: 92 },
} as const;

export type BondSpot = keyof typeof BOND_SPOTS;

/** A coconut's radius in the hammock, kept full size across concrete and pictorial tiers. */
export const BOND_PIECE_R = 18;
const TRAY_GAP = 30;
const TRAY_PER_ROW = 6;
const TRAY_PITCH = BOND_PIECE_R * 2 + 14;
/** Room for any key within 10, with spares so the child is never short. */
const CAPACITY = 12;

type Bond = Extract<Activity, { type: "number_bond" }>;

/** Narrow the activity union to the number bond. */
export function asBond(activity: Activity): Bond {
  if (activity.type !== "number_bond") throw new Error(`buildNumberBondScene received a ${activity.type} activity`);
  return activity;
}

/** Which circle is missing: the whole, or the right-hand part (`parts[1]`); the left part is `parts[0]`. */
export function missingSpot(bond: Bond): BondSpot {
  return bond.missing === "whole" ? "whole" : "right";
}

/** The number each circle holds: the answer key for the missing one. */
export function spotValue(bond: Bond, spot: BondSpot): number {
  return spot === "whole" ? bond.whole : spot === "left" ? bond.parts[0] : bond.parts[1];
}

/**
 * Where `count` pieces of radius `r` rest in a circle's footprint: rows filled from the floor up,
 * the same rule the runtime uses for the pieces the child drops (`arrangeOccupants`), so the drawn
 * pieces of a known circle sit the way placed ones do.
 */
export function restingSpots(count: number, spot: BondSpot, r: number): Array<{ x: number; y: number }> {
  const box = BOND_SPOTS[spot];
  const gap = 6;
  const cell = r * 2 + gap;
  const cols = Math.max(1, Math.floor((box.w - gap) / cell));
  const rows = Math.ceil(count / cols);
  const left = box.x - box.w / 2 + gap / 2 + cell / 2;
  const bottom = box.y + box.h / 2 - gap / 2 - cell / 2;
  const room = box.h - gap - cell;
  const pitch = rows > 1 ? Math.min(cell, Math.max(0, room) / (rows - 1)) : cell;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = row === rows - 1 ? count - row * cols : cols;
    return { x: left + ((cols - inRow) * cell) / 2 + col * cell, y: bottom - row * pitch };
  });
}

function buildTray(supply: number, tier: SceneTier): Entity[] {
  const r = markSize(BOND_PIECE_R, tier);
  const perRow = Math.min(TRAY_PER_ROW, supply);
  const startX = BOND_W / 2 - ((perRow - 1) * TRAY_PITCH) / 2;
  return Array.from({ length: supply }, (_, i) => ({
    id: `counter-${i}`,
    kind: "counter" as const,
    pos: { x: startX + (i % perRow) * TRAY_PITCH, y: BOND_H + TRAY_GAP + Math.floor(i / perRow) * TRAY_PITCH },
    shape: { type: "circle" as const, r },
    draggable: true,
    occupies: null,
    a11yLabel: `counter ${i + 1}`,
    tabIndexOrder: i,
  }));
}

/**
 * Compose the number bond scene at a CPA level. `concrete`: coconuts into Zen's hammock or a leaf
 * nest; `pictorial`: the same moves with dots into a plain circle. `abstract` is the sentence on the
 * AbstractPad ("3 + ? = 7"), so {@link sceneTier} rejects it here.
 */
export function buildNumberBondScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const bond = asBond(activity);
  const tier = sceneTier(cpaLevel);
  const spot = BOND_SPOTS[missingSpot(bond)];
  const key = spotValue(bond, missingSpot(bond));
  const snap: SnapTarget = {
    id: BOND_SNAP_ID,
    pos: { x: spot.x, y: spot.y },
    size: { w: spot.w, h: spot.h },
    radius: 120,
    capacity: CAPACITY,
    occupants: [],
    accepts: ["counter"],
    a11yLabel: bond.missing === "whole" ? "the whole, at the top" : "the empty part",
  };
  const supply = Math.min(CAPACITY, Math.max(key + 3, 6));
  const entities = new Map<string, Entity>();
  for (const e of buildTray(supply, tier)) entities.set(e.id, e);

  /** The answer: how many counters rest in the missing circle. */
  const deriveAnswer = (s: Scene): Answer => {
    const target = s.snaps.find((sn) => sn.id === BOND_SNAP_ID);
    return { kind: "count", value: target ? target.occupants.length : 0 };
  };

  return createScene({ entities, snaps: [snap], allowPan: false, deriveAnswer });
}
