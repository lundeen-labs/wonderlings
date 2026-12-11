/**
 * Free play ("sandbox") — the pure half: which boards exist, the scene each one
 * plays, and the caption that counts what is on it. The no-fail sandbox the
 * competitor research credits to DragonBox and Endless Numbers: the same
 * manipulatives as the lessons, but nothing is asked, nothing is graded, nothing
 * is saved. The child just builds, and a caption says what they built in words
 * and numerals ("2 tens and 3 ones is 23").
 *
 * Four boards reuse the lesson scene builders unchanged (always at the concrete
 * level) on a synthetic, skill-less activity; the two-pan seesaw is built here,
 * because a lesson seesaw only ever has one empty pan. None of these scenes is
 * ever graded: the sandbox ignores `deriveAnswer` and reads the snaps directly.
 */

import type { Activity } from "../core/types";
import {
  bump,
  createScene,
  moveEntityToSnap,
  type Entity,
  type Scene,
  type SceneEvent,
  type SnapTarget,
} from "../interaction/scene";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { buildBaseTenScene, regroupOnesZone, TENS_ZONE, ONES_ZONE } from "../scenes/baseTenScene";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import { CELLS_PER_FRAME } from "../manipulatives/layout";
import { UNIT } from "../manipulatives/baseTenLayout";
import { BEAM_HALF, DISC_R, PAN_DROP, PIVOT_X, PIVOT_Y, SCENE_H } from "../manipulatives/balanceLayout";

export type SandboxKind = "ten_frame" | "make_ten" | "base_ten" | "number_line" | "balance";

export interface SandboxBoardInfo {
  kind: SandboxKind;
  title: string;
  /** Decorative; the title carries the meaning. */
  icon: string;
  blurb: string;
}

/** The five spatial manipulatives, in the order the picker shows them. */
export const SANDBOX_BOARDS: SandboxBoardInfo[] = [
  { kind: "ten_frame", title: "Berry baskets", icon: "🫐", blurb: "Two baskets of ten and lots of berries." },
  { kind: "make_ten", title: "Make ten", icon: "🧺", blurb: "One basket of ten. How many more to fill it?" },
  { kind: "base_ten", title: "Towers and blocks", icon: "🧱", blurb: "Build numbers from tens and ones." },
  { kind: "number_line", title: "Number log", icon: "📍", blurb: "Hop the marker from 0 to 20." },
  { kind: "balance", title: "Seesaw", icon: "⚖️", blurb: "Put stones on both sides. Can you make it even?" },
];

const base = { skills: [], cpa: "concrete" as const, promptAudio: "" };

/**
 * Skill-less activities the lesson scene builders and the stage's skins read. They
 * never enter the session, the selector or the mastery model.
 */
export const SANDBOX_ACTIVITIES: Record<SandboxKind, Activity> = {
  ten_frame: { ...base, id: "sandbox:ten_frame", type: "ten_frame_build", target: 20, frames: 2 },
  make_ten: { ...base, id: "sandbox:make_ten", type: "ten_frame_build", target: 10, frames: 1 },
  base_ten: { ...base, id: "sandbox:base_ten", type: "base_ten_compose", value: 99 },
  number_line: { ...base, id: "sandbox:number_line", type: "number_line_jump", start: 0, target: 20, step: 1 },
  balance: { ...base, id: "sandbox:balance", type: "balance_equation", left: 0, right: 0, missing: "right" },
};

// ---- the two-pan seesaw ----------------------------------------------------

export const LEFT_PAN = "left-pan";
export const RIGHT_PAN = "right-pan";
const PAN_IDS = { left: LEFT_PAN, right: RIGHT_PAN } as const;

/** Same stone and pan sizes as the lesson seesaw (scenes/balanceScene.ts). */
const WEIGHT_R = DISC_R + 4;
const PAN_ZONE = { w: 128, h: 96 } as const;
const PAN_SNAP_R = 84;
const PAN_CAPACITY = 20;
/** Stones in each side's tray (20 in all), so any pair of sides up to 10 can be built. */
export const STONES_PER_SIDE = 10;
const TRAY_PER_ROW = 4;
const TRAY_PITCH = WEIGHT_R * 2 + 10;
const TRAY_GAP = 26;

function panX(side: "left" | "right"): number {
  return side === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
}

/**
 * A seesaw with BOTH pans empty and a tray of stones under each one. Each tray sits
 * under its own pan, so the keyboard's ArrowUp from a stone aims at that side's pan
 * and ArrowLeft / ArrowRight step between the pans.
 */
export function buildSandboxBalanceScene(): Scene {
  const snaps: SnapTarget[] = (["left", "right"] as const).map((side) => ({
    id: PAN_IDS[side],
    pos: { x: panX(side), y: PIVOT_Y + PAN_DROP - PAN_ZONE.h / 2 },
    size: { w: PAN_ZONE.w, h: PAN_ZONE.h },
    radius: PAN_SNAP_R,
    capacity: PAN_CAPACITY,
    occupants: [],
    accepts: ["weight"],
    a11yLabel: `${side} pan`,
  }));
  const entities = new Map<string, Entity>();
  let tab = 0;
  for (const side of ["left", "right"] as const) {
    const rowWidth = (TRAY_PER_ROW - 1) * TRAY_PITCH;
    const startX = panX(side) - rowWidth / 2;
    for (let i = 0; i < STONES_PER_SIDE; i++) {
      const id = `stone-${side}-${i}`;
      entities.set(id, {
        id,
        kind: "weight",
        pos: {
          x: startX + (i % TRAY_PER_ROW) * TRAY_PITCH,
          y: SCENE_H + TRAY_GAP + Math.floor(i / TRAY_PER_ROW) * (WEIGHT_R * 2 + 10),
        },
        shape: { type: "circle", r: WEIGHT_R },
        draggable: true,
        occupies: null,
        a11yLabel: `stone ${i + 1} on the ${side}`,
        tabIndexOrder: tab++,
        data: { side },
      });
    }
  }
  // Never graded: the sandbox has no answer. The scene contract still needs one.
  const deriveAnswer = () => ({ kind: "count" as const, value: 0 });
  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}

/**
 * Tap-to-place fills snaps in reading order, which would send every tapped stone to
 * the LEFT pan. On the seesaw a tapped stone belongs on its own side: when a tap
 * drops a stone on the other side's pan, move it to its home side's pan (if that
 * pan has room). Drags and keyboard aims are left exactly where the child put them.
 * Returns true when it moved the stone.
 */
export function redirectTapToHomePan(scene: Scene, ev: SceneEvent): boolean {
  if (ev.type !== "drop" || ev.via !== "tap" || ev.snapId === null) return false;
  const stone = scene.entities.get(ev.entityId);
  const side = stone?.data?.side;
  if (side !== "left" && side !== "right") return false;
  const home = PAN_IDS[side];
  if (ev.snapId === home) return false;
  const pan = scene.snaps.find((s) => s.id === home);
  if (!pan || pan.occupants.length >= pan.capacity) return false;
  moveEntityToSnap(scene, ev.entityId, home);
  return true;
}

// ---- base-ten: an endless supply of ones -----------------------------------

/**
 * In a lesson, ten ones that join into a ten are used up (the supply is exactly
 * one group of ten). In free play the child keeps building, so after a regroup the
 * tray is refilled with fresh ones at the original tray spots that are free (a spot
 * still held by a one, such as a one broken out of a ten and sent home, is skipped).
 * Returns true when a regroup happened (the caller re-renders).
 *
 * The regroup only runs while the Tens zone has room. Once it holds ten towers
 * (100), the new ten would have nowhere to go and would be stranded in the Ones
 * zone, where it counts as one block ("10 tens and 1 one is 101" on a board worth
 * 110). So a full Tens zone leaves the ten ones in place: "10 tens and 10 ones is 110".
 */
export function regroupAndRefill(scene: Scene, onesHomes: { x: number; y: number }[], batch: number): boolean {
  const tens = scene.snaps.find((s) => s.id === TENS_ZONE);
  if (tens === undefined || tens.occupants.length >= tens.capacity) return false;
  if (!regroupOnesZone(scene)) return false;
  let tab = Math.max(0, ...[...scene.entities.values()].map((e) => e.tabIndexOrder)) + 1;
  const taken = [...scene.entities.values()]
    .filter((e) => e.kind === "unit")
    .map((e) => ({ x: e.data?._originX, y: e.data?._originY }));
  onesHomes.forEach((home, i) => {
    if (taken.some((t) => t.x === home.x && t.y === home.y)) return;
    const id = `unit-free-${batch}-${i}`;
    scene.entities.set(id, {
      id,
      kind: "unit",
      pos: { ...home },
      shape: { type: "rect", w: UNIT, h: UNIT },
      draggable: true,
      occupies: null,
      a11yLabel: `one cube ${i + 1}`,
      tabIndexOrder: tab++,
      data: { _originX: home.x, _originY: home.y },
    });
  });
  bump(scene);
  return true;
}

/** Where the lesson scene put its single ones, so a refill lands in the same spots. */
export function onesTrayHomes(scene: Scene): { x: number; y: number }[] {
  return [...scene.entities.values()].filter((e) => e.kind === "unit" && e.occupies === null).map((e) => ({ ...e.pos }));
}

// ---- building any board ----------------------------------------------------

export function buildSandboxScene(kind: SandboxKind): Scene {
  const activity = SANDBOX_ACTIVITIES[kind];
  switch (kind) {
    case "ten_frame":
    case "make_ten":
      return buildTenFrameScene(activity, "concrete");
    case "base_ten":
      return buildBaseTenScene(activity, "concrete");
    case "number_line":
      return buildNumberLineScene(activity, "concrete");
    case "balance":
      return buildSandboxBalanceScene();
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

// ---- captions: what is on the board, in words and numerals ----------------

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function occupied(scene: Scene, ids: (id: string) => boolean): number {
  return scene.snaps.filter((s) => ids(s.id)).reduce((n, s) => n + s.occupants.length, 0);
}

function cellIndex(id: string): number {
  const m = /^cell-(\d+)$/.exec(id);
  return m === null ? -1 : Number(m[1]);
}

/** Tens and ones on the base-ten board (rods in Tens, single blocks in Ones). */
export function baseTenCounts(scene: Scene): { tens: number; ones: number } {
  const tens = scene.snaps.find((s) => s.id === TENS_ZONE)?.occupants.length ?? 0;
  const ones = scene.snaps.find((s) => s.id === ONES_ZONE)?.occupants.length ?? 0;
  return { tens, ones };
}

/** Stones on each pan of the seesaw. */
export function panCounts(scene: Scene): { left: number; right: number } {
  return {
    left: scene.snaps.find((s) => s.id === LEFT_PAN)?.occupants.length ?? 0,
    right: scene.snaps.find((s) => s.id === RIGHT_PAN)?.occupants.length ?? 0,
  };
}

/** The tick the marker sits on (it always occupies one; 0 before it has moved). */
export function markerTick(scene: Scene): number {
  const marker = scene.entities.get("marker");
  const m = marker?.occupies ? /^tick-(\d+)$/.exec(marker.occupies) : null;
  if (m) return Number(m[1]);
  const last = marker?.data?.tickValue;
  return typeof last === "number" ? last : 0;
}

/**
 * The live caption: one sentence that counts what is on the board. Pure, so the
 * words are unit-tested and always agree with the pieces.
 */
export function sandboxCaption(kind: SandboxKind, scene: Scene): string {
  switch (kind) {
    case "ten_frame": {
      const top = occupied(scene, (id) => cellIndex(id) >= 0 && cellIndex(id) < CELLS_PER_FRAME);
      const bottom = occupied(scene, (id) => cellIndex(id) >= CELLS_PER_FRAME);
      if (top + bottom === 0) return "The baskets are empty. Put in some berries!";
      if (bottom === 0) return `${plural(top, "berry", "berries")} in the basket`;
      if (top === 0) return `${plural(bottom, "berry", "berries")} in the bottom basket`;
      return `${top} and ${bottom} is ${plural(top + bottom, "berry", "berries")} in the baskets`;
    }
    case "make_ten": {
      const n = occupied(scene, (id) => cellIndex(id) >= 0);
      if (n === 10) return "10 berries: the basket is full. That makes 10!";
      return `${plural(n, "berry", "berries")} in the basket. ${10 - n} more make 10.`;
    }
    case "base_ten": {
      const { tens, ones } = baseTenCounts(scene);
      if (tens + ones === 0) return "No blocks yet. Put towers in Tens and blocks in Ones.";
      return `${plural(tens, "ten", "tens")} and ${plural(ones, "one", "ones")} is ${tens * 10 + ones}`;
    }
    case "number_line":
      return `The marker is on ${markerTick(scene)}`;
    case "balance": {
      const { left, right } = panCounts(scene);
      const verdict =
        left === right ? "balanced" : left > right ? "the left side is heavier" : "the right side is heavier";
      return `left ${left}, right ${right}: ${verdict}`;
    }
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}
