/**
 * Scene builder for the ten-frame manipulative — the data the new `interaction/`
 * runtime plays. This is the REFERENCE port: it turns a `ten_frame_build`
 * {@link Activity} into a pure {@link Scene} (cells = magnetic snap targets, a tray
 * of draggable counter entities, and a `deriveAnswer` that reports the count). The
 * adapter component ({@link import("../manipulatives/TenFrame").default}) feeds this
 * to {@link import("../interaction/useInteraction").useInteraction}; the kernel owns
 * all gesture/keyboard behavior, so this file is just geometry + the answer rule.
 *
 * Direct-manipulation model (replaces the old tap-to-fill toggle): the child DRAGS
 * a counter from the tray into a ten-frame cell. Each cell is a capacity-1 snap that
 * `accepts: ["counter"]`; dropping inside a cell's magnetic radius snaps the counter
 * to the cell center and marks the cell occupied. The committed answer is the number
 * of cells currently holding a counter — identical to what the old renderer produced,
 * so `gradeAnswer` (value === activity.target) is unchanged.
 *
 * Geometry is consumed from `manipulatives/layout.ts` (the shared ten-frame grid) so
 * the snap centers line up exactly with where the cells are drawn — the DOM mirror
 * and the Pixi canvas both read these same scene positions.
 *
 * Pattern note for the other 6 ports: (1) narrow the activity union with a guard that
 * throws on the wrong type; (2) build SnapTargets from the renderer's `*Layout.ts`;
 * (3) build the draggable entities; (4) return a `createScene({...})` whose
 * `deriveAnswer` maps scene occupancy → the {@link Answer} that `gradeAnswer` expects.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene } from "../interaction/scene";
import { CELL, CELLS_PER_FRAME, cellLayout, canvasSize } from "../manipulatives/layout";
import { markSize, sceneTier, type SceneTier } from "./tier";

/** Counter radius — fits comfortably inside a {@link CELL}px cell with margin. */
const COUNTER_R = Math.round(CELL * 0.4); // ~22px for the default 56px cell

/**
 * Magnetic capture radius for a cell. Generous (≈¾ of a cell) so a child's
 * imprecise drop still clicks into place — the "magnetic snap" the spec calls for —
 * while staying small enough that the *nearest* cell wins on a release between two.
 */
const CELL_SNAP_R = Math.round(CELL * 0.75); // ~42px

/** Gap between the bottom of the frame and the tray row of counters. */
const TRAY_GAP = 28;
/** Horizontal pitch of counters laid out in the tray. */
const TRAY_PITCH = COUNTER_R * 2 + 12;

/** Narrow the activity union to the ten-frame variant (mirrors `asTenFrame`). */
function asTenFrameBuild(activity: Activity): Extract<Activity, { type: "ten_frame_build" }> {
  if (activity.type !== "ten_frame_build") {
    throw new Error(`buildTenFrameScene received a ${activity.type} activity`);
  }
  return activity;
}

/**
 * Build the `frames*10` cell snap targets from the shared layout. Each cell's
 * `pos` is the cell CENTER (layout returns the top-left, so we add half a cell),
 * keeping the snap aligned with the drawn cell. Capacity 1 = one counter per cell.
 */
function buildCells(frames: 1 | 2): SnapTarget[] {
  const total = frames * CELLS_PER_FRAME;
  const cells: SnapTarget[] = [];
  for (let i = 0; i < total; i++) {
    const { x, y } = cellLayout(i);
    cells.push({
      id: `cell-${i}`,
      pos: { x: x + CELL / 2, y: y + CELL / 2 },
      radius: CELL_SNAP_R,
      capacity: 1,
      occupants: [],
      accepts: ["counter"],
      a11yLabel: `cell ${i + 1}`,
      size: { w: CELL, h: CELL },
    });
  }
  return cells;
}

/**
 * Barrel of Monkeys (`layout: "chain"`): the ten-frame stood on its side. Two chains of five links
 * hang from a branch, so a placed monkey hooks under the one above it and the 5-and-5 structure of
 * the ten-frame is kept (left chain first, top to bottom). The supply waits to the right.
 */
export const CHAIN = {
  /** Distance between the two chains' centres. */
  colGap: 96,
  /** Height of one link (a monkey hooks onto the one above). */
  link: 52,
  /** Where the first link hangs below the branch. */
  top: 46,
  /** Left edge of the first chain's slots. */
  left: 24,
} as const;

export function chainCellCenter(index: number): { x: number; y: number } {
  const col = Math.floor(index / 5);
  const row = index % 5;
  return { x: CHAIN.left + CELL / 2 + col * CHAIN.colGap, y: CHAIN.top + CELL / 2 + row * CHAIN.link };
}

/** The chains' drawn width and height (the branch spans it). */
export function chainSize(): { width: number; height: number } {
  return { width: CHAIN.left * 2 + CELL + CHAIN.colGap, height: CHAIN.top + 5 * CHAIN.link + 16 };
}

function buildChainCells(): SnapTarget[] {
  return Array.from({ length: CELLS_PER_FRAME }, (_, i) => ({
    id: `cell-${i}`,
    pos: chainCellCenter(i),
    radius: CELL_SNAP_R,
    capacity: 1,
    occupants: [],
    accepts: ["counter"],
    a11yLabel: `link ${i + 1}`,
    size: { w: CELL, h: CELL },
  }));
}

/** The monkeys waiting beside the chains, in rows of five. */
function buildChainTray(tier: SceneTier): Entity[] {
  const { width } = chainSize();
  const r = markSize(COUNTER_R, tier);
  return Array.from({ length: CELLS_PER_FRAME }, (_, i) => ({
    id: `counter-${i}`,
    kind: "counter",
    pos: { x: width + 30 + COUNTER_R + (i % 5) * TRAY_PITCH, y: CHAIN.top + CELL / 2 + Math.floor(i / 5) * (COUNTER_R * 2 + 18) },
    shape: { type: "circle" as const, r },
    draggable: true,
    occupies: null,
    a11yLabel: `counter ${i + 1}`,
    tabIndexOrder: i,
  }));
}

/**
 * Build the tray of draggable counters below the frame. We supply one counter per
 * cell (`frames*10`) so the child always has enough to reach any target without
 * running out, and a never-placed counter's drag-miss reverts to its tray "home"
 * (the kernel records `_homeX/_homeY` on {@link import("../interaction/scene").beginDrag}).
 * Counters are laid out in rows the same width as the frame.
 */
function buildTray(frames: 1 | 2, supply: number, tier: SceneTier): Entity[] {
  const { width, height } = canvasSize(frames);
  const perRow = Math.max(1, Math.floor((width - COUNTER_R) / TRAY_PITCH));
  const trayTop = height + TRAY_GAP;
  const r = markSize(COUNTER_R, tier);
  const counters: Entity[] = [];
  for (let i = 0; i < supply; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    counters.push({
      id: `counter-${i}`,
      kind: "counter",
      pos: {
        x: COUNTER_R + col * TRAY_PITCH,
        y: trayTop + row * (COUNTER_R * 2 + 12),
      },
      shape: { type: "circle", r },
      draggable: true,
      occupies: null,
      a11yLabel: `counter ${i + 1}`,
      // tabIndexOrder keeps the tray in a stable forward Tab order after the cells.
      tabIndexOrder: i,
    });
  }
  return counters;
}

/**
 * Compose the ten-frame scene for an activity at a CPA level.
 *
 * Tiers: both `concrete` and `pictorial` lay out the same cells, tray, drag/tap moves, and
 * habitat-themed counter dimensions (bananas in Banana Grove, bamboo shoots in teen crates). The
 * answer rule is identical at both tiers. `abstract` is answered on the AbstractPad (the sentence
 * "5 + 2 = ?"), so the renderer never builds a scene for it and {@link sceneTier} rejects it here.
 */
export function buildTenFrameScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asTenFrameBuild(activity);
  const tier = sceneTier(cpaLevel);

  const chain = spec.layout === "chain" && spec.frames === 1;
  const snaps = chain ? buildChainCells() : buildCells(spec.frames);
  // One counter per cell so the supply never limits the child.
  const supply = spec.frames * CELLS_PER_FRAME;
  const counters = chain ? buildChainTray(tier) : buildTray(spec.frames, supply, tier);

  const entities = new Map<string, Entity>();
  for (const c of counters) entities.set(c.id, c);

  /**
   * The answer = number of cells currently occupied by a counter. We count via the
   * snap occupants (capacity-1 cells), which is exactly the placed-counter count,
   * and matches `gradeAnswer`'s `value === activity.target` check for ten_frame_build.
   */
  const deriveAnswer = (s: Scene): Answer => {
    let value = 0;
    for (const snap of s.snaps) {
      if (snap.occupants.length > 0) value += 1;
    }
    return { kind: "count", value };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}
