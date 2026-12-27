/**
 * The manipulable object model — a pure, backend-agnostic scene graph the
 * interaction kernel mutates in response to gestures (from {@link arena}) or
 * keyboard moves. No React, no Pixi: a renderer reads {@link Scene.version} to
 * know when to re-draw, and the backend (or a headless test) drives the same
 * pure behaviors. Every mutating function bumps `version` so a memoized
 * consumer (React `useSyncExternalStore`, or the answer-derivation in the
 * session loop) re-reads on any change.
 *
 * "Home" design choice: when {@link beginDrag} lifts an entity we stash its
 * pre-drag center on `data._homeX`/`data._homeY` (and the snap it was in is
 * already vacated). A missed {@link endDrag} reverts `pos` to that home, so a
 * drag that lands nowhere snaps back to exactly where it started — including
 * the empty-tray "shelf" position for a never-placed counter.
 */

import type { Vec2, Rect } from "./geometry";
import { clamp, closestPointOnSegment, pointInRect, pointInCircle } from "./geometry";
import type { Answer } from "../player/kernel";
import { resolveSnap, type SnapResult } from "./snap";

export type EntityKind = "counter" | "rod" | "unit" | "marker" | "weight" | "key" | "slot";

export type Shape = { type: "rect"; w: number; h: number } | { type: "circle"; r: number };

export type Constraint =
  | { type: "axis"; from: Vec2; to: Vec2 } // marker locked to the number-line axis
  | { type: "rect"; bounds: Rect }
  | { type: "none" };

export interface Entity {
  id: string;
  kind: EntityKind;
  /** Scene-space center. */
  pos: Vec2;
  shape: Shape;
  draggable: boolean;
  constraint?: Constraint;
  /** Snap target id it currently sits in, or null (free / in-hand). */
  occupies: string | null;
  a11yLabel: string;
  tabIndexOrder: number;
  /** Free-form numeric/string scalars (e.g. {tickValue: 7}); also holds `_homeX`/`_homeY`. */
  data?: Record<string, number | string>;
}

export interface SnapTarget {
  id: string;
  pos: Vec2;
  /** Magnetic capture radius. */
  radius: number;
  /** cell = 1, group-of-ten zone = 10. */
  capacity: number;
  /** Entity ids snapped here. */
  occupants: string[];
  accepts: EntityKind[];
  a11yLabel: string;
  /**
   * Drawn footprint (scene px) of the drop zone, for the visual stage. Absent → the
   * stage draws a circle of ~the magnet radius. Purely visual; snapping still uses
   * `radius`.
   */
  size?: { w: number; h: number };
  /**
   * Draw this snap AS another snap (its id): a second drop target laid over a drawn
   * zone, such as dropping a ten on the Ones zone to break it into ones. The stage
   * draws no art of its own for it and glows the named snap when it is the drop
   * candidate; its accessible region and label are still there.
   */
  drawnAs?: string;
}

/**
 * What just happened in the scene, emitted synchronously by every mutating
 * behavior. The game layer (stage juice, the characters, the player) listens to
 * these instead of diffing scene state. `snapId` is the snap the entity landed in
 * (`null` = it went back home / missed).
 */
export type SceneEvent =
  | { type: "pickup"; entityId: string }
  | { type: "drop"; entityId: string; snapId: string | null; via: "drag" | "key" | "tap" };

export type SceneListener = (ev: SceneEvent) => void;

export interface Scene {
  entities: Map<string, Entity>;
  snaps: SnapTarget[];
  allowPan: boolean;
  /** Bumped on any mutation (drives React/backend re-read). */
  version: number;
  deriveAnswer: (s: Scene) => Answer;
  /** Event subscribers (see {@link onSceneEvent}). Created by {@link createScene}. */
  listeners?: Set<SceneListener>;
  /**
   * The smallest hit box, in scene px. A stage drawn smaller than its scene sets this so every
   * piece still takes a 56 px press on screen (56 divided by its drawn scale). Default MIN_HIT.
   */
  hitMin?: number;
}

/**
 * Create a scene at version 0. Every draggable entity's starting position is
 * recorded as its ORIGIN (`data._originX/_originY`) so a tap on a placed piece can
 * send it back to the tray it came from.
 */
export function createScene(init: Omit<Scene, "version" | "listeners">): Scene {
  for (const e of init.entities.values()) {
    if (!e.draggable) continue;
    if (typeof e.data?._originX === "number") continue;
    e.data = { ...(e.data ?? {}), _originX: e.pos.x, _originY: e.pos.y };
  }
  return { ...init, version: 0, listeners: new Set() };
}

/** Subscribe to scene events; returns the unsubscribe. */
export function onSceneEvent(s: Scene, fn: SceneListener): () => void {
  if (s.listeners === undefined) s.listeners = new Set();
  s.listeners.add(fn);
  return () => {
    s.listeners?.delete(fn);
  };
}

/** One app-wide listener for every scene's events (the sound effects, audio/sceneSfx.ts). */
export type SceneTap = (ev: SceneEvent, scene: Scene) => void;

let sceneTap: SceneTap | null = null;

/**
 * Install (or, with null, remove) the one app-wide listener every scene's events also go to, after the scene's own
 * listeners, also when it has none. The shell's sound engine installs it once, so every board, free play and the
 * warm-up sound alike without touching their code. A failing tap never breaks the scene.
 */
export function setSceneTap(tap: SceneTap | null): void {
  sceneTap = tap;
}

function emit(s: Scene, ev: SceneEvent): void {
  if (s.listeners !== undefined) for (const fn of [...s.listeners]) fn(ev);
  try {
    sceneTap?.(ev, s);
  } catch {
    // a sound is never worth a broken board
  }
}

export function bump(s: Scene): void {
  s.version++;
}

/** Vacate an entity from whatever snap currently holds it (mutates snap + entity). */
function vacate(s: Scene, entity: Entity): void {
  if (entity.occupies === null) return;
  const snap = s.snaps.find((sn) => sn.id === entity.occupies);
  if (snap !== undefined) {
    const idx = snap.occupants.indexOf(entity.id);
    if (idx !== -1) snap.occupants.splice(idx, 1);
  }
  entity.occupies = null;
  if (snap !== undefined) arrangeOccupants(s, snap);
}

/** Gap (scene px) between pieces resting in a multi-slot zone. */
const ZONE_GAP = 6;

/**
 * Lay the occupants of a multi-slot zone (capacity > 1 with a drawn `size`) out
 * in rows that fill from the BOTTOM of the zone up — pieces rest on the floor of
 * the pan / zone instead of piling onto one point. Each occupant's real `pos` is
 * moved, so hit-testing, the keyboard path and the visual all agree on where a
 * piece is. Zones without a `size` (and capacity-1 cells) keep the centred rule.
 */
export function arrangeOccupants(s: Scene, snap: SnapTarget): void {
  if (snap.capacity <= 1 || snap.size === undefined) return;
  const pieces = snap.occupants
    .map((id) => s.entities.get(id))
    .filter((e): e is Entity => e !== undefined);
  if (pieces.length === 0) return;
  const ext = (e: Entity) =>
    e.shape.type === "circle" ? { w: e.shape.r * 2, h: e.shape.r * 2 } : { w: e.shape.w, h: e.shape.h };
  const cellW = Math.max(...pieces.map((e) => ext(e).w)) + ZONE_GAP;
  const cellH = Math.max(...pieces.map((e) => ext(e).h)) + ZONE_GAP;
  const cols = Math.max(1, Math.floor((snap.size.w - ZONE_GAP) / cellW));
  const rowsUsed = Math.ceil(pieces.length / cols);
  const left = snap.pos.x - snap.size.w / 2 + ZONE_GAP / 2 + cellW / 2;
  const bottom = snap.pos.y + snap.size.h / 2 - ZONE_GAP / 2 - cellH / 2;
  // A tall pile compresses (pieces overlap a little) rather than growing out of the zone.
  const room = snap.size.h - ZONE_GAP - cellH;
  const pitch = rowsUsed > 1 ? Math.min(cellH, Math.max(0, room) / (rowsUsed - 1)) : cellH;
  pieces.forEach((e, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    // centre a partially-filled row
    const inRow = row === rowsUsed - 1 ? pieces.length - row * cols : cols;
    const rowOffset = ((cols - inRow) * cellW) / 2;
    e.pos = { x: left + rowOffset + col * cellW, y: bottom - row * pitch };
  });
}

/**
 * Lift an entity to start a drag: vacate its snap and record where it came from
 * (its home) so a missed drag can revert. Mark it in-hand (`occupies = null`).
 */
export function beginDrag(s: Scene, entityId: string): void {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return;
  entity.data = {
    ...(entity.data ?? {}),
    _homeX: entity.pos.x,
    _homeY: entity.pos.y,
    // the slot it was lifted out of ("" = it came from the tray)
    _homeSnap: entity.occupies ?? "",
  };
  vacate(s, entity);
  bump(s);
  emit(s, { type: "pickup", entityId });
}

/** Apply the entity's constraint, then set its position. */
export function dragTo(s: Scene, entityId: string, p: Vec2): void {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return;
  const c = entity.constraint;
  if (c !== undefined && c.type === "axis") {
    entity.pos = closestPointOnSegment(p, c.from, c.to);
  } else if (c !== undefined && c.type === "rect") {
    entity.pos = {
      x: clamp(p.x, c.bounds.x, c.bounds.x + c.bounds.w),
      y: clamp(p.y, c.bounds.y, c.bounds.y + c.bounds.h),
    };
  } else {
    entity.pos = { x: p.x, y: p.y };
  }
  bump(s);
}

/**
 * Resolve a drag release: snap to the nearest accepting target in range (set
 * `occupies`, push the occupant, center the entity on the snap), or revert to
 * the recorded home on a miss.
 */
export function endDrag(s: Scene, entityId: string): SnapResult {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return { snapId: null, pos: { x: 0, y: 0 } };

  const result = resolveSnap(s, entity);
  if (result.snapId !== null) {
    const snap = s.snaps.find((sn) => sn.id === result.snapId)!;
    entity.pos = { x: result.pos.x, y: result.pos.y };
    entity.occupies = snap.id;
    if (!snap.occupants.includes(entity.id)) snap.occupants.push(entity.id);
    arrangeOccupants(s, snap);
  } else {
    // Miss. What is drawn must always equal what is counted:
    //  - lifted from the tray → back to where it was picked up;
    //  - lifted out of a slot and it has a tray origin → back to the tray (it is no
    //    longer counted, so it must not be drawn in the slot);
    //  - lifted out of a slot with no tray (a regrouped ten) → back into that slot.
    const homeSnapId = typeof entity.data?._homeSnap === "string" ? entity.data._homeSnap : "";
    const ox = entity.data?._originX;
    const oy = entity.data?._originY;
    const homeSnap = homeSnapId !== "" ? s.snaps.find((sn) => sn.id === homeSnapId) : undefined;
    if (homeSnap !== undefined && (typeof ox !== "number" || typeof oy !== "number")) {
      entity.occupies = homeSnap.id;
      if (!homeSnap.occupants.includes(entity.id)) homeSnap.occupants.push(entity.id);
      entity.pos = { x: homeSnap.pos.x, y: homeSnap.pos.y };
      arrangeOccupants(s, homeSnap);
      bump(s);
      emit(s, { type: "drop", entityId, snapId: homeSnap.id, via: "drag" });
      return { snapId: homeSnap.id, pos: { x: entity.pos.x, y: entity.pos.y } };
    }
    if (homeSnap !== undefined && typeof ox === "number" && typeof oy === "number") {
      entity.pos = { x: ox, y: oy };
    } else {
      const hx = entity.data?._homeX;
      const hy = entity.data?._homeY;
      if (typeof hx === "number" && typeof hy === "number") entity.pos = { x: hx, y: hy };
    }
    entity.occupies = null;
  }
  bump(s);
  emit(s, { type: "drop", entityId, snapId: result.snapId, via: "drag" });
  return result;
}

/**
 * The first snap, in authored (reading) order, that accepts `entity` and has room.
 * Reading order — not distance — so tap-to-place fills a ten-frame left-to-right,
 * top row first, the way a child counts.
 */
export function firstOpenSnap(s: Scene, entity: Entity): SnapTarget | null {
  for (const snap of s.snaps) {
    if (!snap.accepts.includes(entity.kind)) continue;
    if (snap.occupants.length >= snap.capacity) continue;
    return snap;
  }
  return null;
}

/**
 * Tap-to-place — the small-hands path. A tap on a FREE piece hops it into the first
 * open snap that accepts it (one tap = one object placed, so one-to-one counting is
 * preserved); a tap on a PLACED piece sends it back to its tray origin. Axis-bound
 * pieces (the number-line marker) are moved by dragging only, so a tap is ignored.
 * Locked pieces (`data.locked`) never move.
 */
export function tapEntity(s: Scene, entityId: string): void {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return;
  if (!entity.draggable || entity.data?.locked || entity.constraint?.type === "axis") {
    bump(s);
    return;
  }
  if (entity.occupies === null) {
    const snap = firstOpenSnap(s, entity);
    if (snap === null) {
      bump(s);
      return;
    }
    entity.pos = { x: snap.pos.x, y: snap.pos.y };
    entity.occupies = snap.id;
    snap.occupants.push(entity.id);
    arrangeOccupants(s, snap);
    bump(s);
    emit(s, { type: "drop", entityId, snapId: snap.id, via: "tap" });
    return;
  }
  const ox = entity.data?._originX;
  const oy = entity.data?._originY;
  // A piece born in place (e.g. a regrouped ten) has no tray to go back to.
  if (typeof ox !== "number" || typeof oy !== "number") {
    bump(s);
    return;
  }
  vacate(s, entity);
  entity.pos = { x: ox, y: oy };
  bump(s);
  emit(s, { type: "drop", entityId, snapId: null, via: "tap" });
}

/** KEYBOARD path: place an entity into a snap if it accepts the kind and has room. */
export function moveEntityToSnap(s: Scene, entityId: string, snapId: string): void {
  const entity = s.entities.get(entityId);
  const snap = s.snaps.find((sn) => sn.id === snapId);
  if (entity === undefined || snap === undefined) return;
  if (!snap.accepts.includes(entity.kind)) return;
  if (snap.occupants.length >= snap.capacity) return;
  vacate(s, entity); // leave any prior snap first
  entity.pos = { x: snap.pos.x, y: snap.pos.y };
  entity.occupies = snap.id;
  if (!snap.occupants.includes(entity.id)) snap.occupants.push(entity.id);
  arrangeOccupants(s, snap);
  bump(s);
  emit(s, { type: "drop", entityId, snapId, via: "key" });
}

/** Minimum touch target (scene px) — matches the 44px box the stage draws per piece. */
export const MIN_HIT = 44;

function hitShape(p: Vec2, entity: Entity, min: number): boolean {
  if (entity.shape.type === "circle") {
    return pointInCircle(p, entity.pos, Math.max(entity.shape.r, min / 2));
  }
  // rect: pos is the center, so build a top-left rect from half-extents.
  const r: Rect = {
    x: entity.pos.x - Math.max(entity.shape.w, min) / 2,
    y: entity.pos.y - Math.max(entity.shape.h, min) / 2,
    w: Math.max(entity.shape.w, min),
    h: Math.max(entity.shape.h, min),
  };
  return pointInRect(p, r);
}

/**
 * Hit-test the draggable entity under a point. Hit boxes grown to the minimum size can overlap on
 * a crowded tray, so the piece whose centre is nearest wins (then the highest tabIndexOrder).
 */
export function entityAt(s: Scene, p: Vec2): Entity | null {
  const min = s.hitMin ?? MIN_HIT;
  let best: Entity | null = null;
  let bestD = Infinity;
  for (const e of s.entities.values()) {
    if (!e.draggable || !hitShape(p, e, min)) continue;
    const d = (p.x - e.pos.x) ** 2 + (p.y - e.pos.y) ** 2;
    if (d < bestD || (d === bestD && best !== null && e.tabIndexOrder > best.tabIndexOrder)) {
      best = e;
      bestD = d;
    }
  }
  return best;
}
