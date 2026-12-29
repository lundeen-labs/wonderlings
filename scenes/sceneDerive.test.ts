import { describe, it, expect } from "vitest";
import type { Activity, CpaLevel } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene";
import { buildBarModelScene } from "./barModelScene";
import { buildAddThreeScene } from "./addThreeScene";
import { addThreeTotal, barKey } from "../core/garden";
import { buildTenFrameScene } from "./tenFrameScene";
import { buildMakeTenScene } from "./makeTenScene";
import { buildNumberLineScene } from "./numberLineScene";
import { buildBaseTenScene, TENS_ZONE, ONES_ZONE } from "./baseTenScene";
import { buildBalanceScene, PAN_SNAP_ID } from "./balanceScene";
import { buildNumberPathScene, pearlId } from "./numberPathScene";
import { buildNumberBondScene, BOND_SNAP_ID } from "./numberBondScene";
import { answerFromEntry, isSpatialActivity } from "../manipulatives/abstractSentence";
import { CONTENT } from "../content";
import type { SceneTier } from "./tier";

/**
 * The CPA round trip: for every spatial activity type at every tier, a correct
 * interaction produces an Answer `gradeAnswer` marks correct, and a wrong one an
 * Answer it marks wrong. Concrete and pictorial play the scene (moves → deriveAnswer);
 * abstract types the number on the pad (entry → answerFromEntry). One table, so a
 * tier can never drift from the grader.
 */

const base = { skills: ["s"], promptAudio: "a" };

interface Case {
  name: string;
  activity: Activity;
  /** Play the scene to the given value (concrete / pictorial). */
  play: (scene: Scene, value: number) => void;
  build: (a: Activity, tier: SceneTier) => Scene;
  right: number;
  wrong: number;
}

function placeInCells(scene: Scene, value: number, firstCell = 0) {
  const free = [...scene.entities.values()].filter((e) => e.draggable && e.kind === "counter");
  for (let i = 0; i < value; i++) moveEntityToSnap(scene, free[i].id, `cell-${firstCell + i}`);
}

function placeTensOnes(scene: Scene, value: number) {
  const rods = [...scene.entities.values()].filter((e) => e.kind === "rod");
  const units = [...scene.entities.values()].filter((e) => e.kind === "unit");
  for (let i = 0; i < Math.floor(value / 10); i++) moveEntityToSnap(scene, rods[i].id, TENS_ZONE);
  for (let i = 0; i < value % 10; i++) moveEntityToSnap(scene, units[i].id, ONES_ZONE);
}

function placeOnPan(scene: Scene, value: number) {
  const weights = [...scene.entities.values()].filter((e) => e.kind === "weight");
  for (let i = 0; i < value; i++) moveEntityToSnap(scene, weights[i].id, PAN_SNAP_ID);
}

function placeInBond(scene: Scene, value: number) {
  const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
  for (let i = 0; i < value; i++) moveEntityToSnap(scene, counters[i].id, BOND_SNAP_ID);
}

const cases: Case[] = [
  {
    name: "ten_frame_build 7",
    activity: { ...base, id: "tf7", type: "ten_frame_build", target: 7, frames: 1, cpa: "concrete" },
    build: buildTenFrameScene,
    play: (s, v) => placeInCells(s, v),
    right: 7,
    wrong: 6,
  },
  {
    name: "ten_frame_build 13 (two frames)",
    activity: { ...base, id: "tf13", type: "ten_frame_build", target: 13, frames: 2, cpa: "concrete" },
    build: buildTenFrameScene,
    play: (s, v) => placeInCells(s, v),
    right: 13,
    wrong: 3,
  },
  {
    name: "make_ten 6",
    activity: { ...base, id: "mt6", type: "make_ten", addend: 6, cpa: "concrete" },
    build: buildMakeTenScene,
    play: (s, v) => placeInCells(s, v, 6),
    right: 4,
    wrong: 3, // one short of ten
  },
  {
    name: "number_line_jump 3 → 7",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 3, target: 7, step: 4, cpa: "pictorial" },
    build: buildNumberLineScene,
    play: (s, v) => moveEntityToSnap(s, "marker", `tick-${v}`),
    right: 7,
    wrong: 8,
  },
  {
    name: "number_line_jump 8 → 5 (back)",
    activity: { ...base, id: "nlb", type: "number_line_jump", start: 8, target: 5, step: -3, cpa: "pictorial" },
    build: buildNumberLineScene,
    play: (s, v) => moveEntityToSnap(s, "marker", `tick-${v}`),
    right: 5,
    wrong: 2,
  },
  {
    name: "base_ten_compose 34",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34, cpa: "concrete" },
    build: buildBaseTenScene,
    play: placeTensOnes,
    right: 34,
    wrong: 43,
  },
  {
    name: "balance_equation 3 + 4 = ?",
    activity: {
      ...base,
      id: "br",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
      cpa: "pictorial",
    },
    build: buildBalanceScene,
    play: placeOnPan,
    right: 7,
    wrong: 6,
  },
  {
    name: "balance_equation ? = 5",
    activity: {
      ...base,
      id: "bl",
      type: "balance_equation",
      left: { left: 2, op: "+", right: 3 },
      right: 5,
      missing: "left",
      cpa: "pictorial",
    },
    build: buildBalanceScene,
    play: placeOnPan,
    right: 5,
    wrong: 4,
  },
  {
    name: "number_path 98 → 102 (count on across 100)",
    activity: { ...base, id: "np", type: "number_path", start: 98, target: 102, step: 1, cpa: "concrete" },
    build: buildNumberPathScene,
    play: (s, v) => moveEntityToSnap(s, "marker", pearlId(v)),
    right: 102,
    wrong: 112,
  },
  {
    name: "number_path 46 → 36 (ten less)",
    activity: { ...base, id: "npt", type: "number_path", start: 46, target: 36, step: 10, cpa: "concrete" },
    build: buildNumberPathScene,
    play: (s, v) => moveEntityToSnap(s, "marker", pearlId(v)),
    right: 36,
    wrong: 45,
  },
  {
    name: "number_bond 3 + ? = 7",
    activity: { ...base, id: "nbp", type: "number_bond", whole: 7, parts: [3, 4], missing: "part", cpa: "concrete" },
    build: buildNumberBondScene,
    play: placeInBond,
    right: 4,
    wrong: 7,
  },
  {
    name: "number_bond 2 + 6 = ?",
    activity: { ...base, id: "nbw", type: "number_bond", whole: 8, parts: [2, 6], missing: "whole", cpa: "pictorial" },
    build: buildNumberBondScene,
    play: placeInBond,
    right: 8,
    wrong: 6,
  },
];

function answerAt(c: Case, tier: CpaLevel, value: number): Answer {
  if (tier === "abstract") return answerFromEntry(c.activity, value);
  const scene = c.build(c.activity, tier);
  c.play(scene, value);
  return scene.deriveAnswer(scene);
}

describe("CPA round trip: every spatial activity × every tier grades through gradeAnswer", () => {
  for (const c of cases) {
    for (const tier of ["concrete", "pictorial", "abstract"] as const) {
      it(`${c.name} @ ${tier}: right is correct, wrong is not`, () => {
        expect(gradeAnswer(c.activity, answerAt(c, tier, c.right)).correct).toBe(true);
        expect(gradeAnswer(c.activity, answerAt(c, tier, c.wrong)).correct).toBe(false);
      });
    }
  }

  it("every tier yields the SAME Answer for the same value, so diagnosis is tier-blind", () => {
    for (const c of cases) {
      for (const v of [c.right, c.wrong]) {
        const concrete = answerAt(c, "concrete", v);
        expect(answerAt(c, "pictorial", v)).toEqual(concrete);
        expect(answerAt(c, "abstract", v)).toEqual(concrete);
        expect(gradeAnswer(c.activity, answerAt(c, "abstract", v))).toEqual(gradeAnswer(c.activity, concrete));
      }
    }
  });

  it("pictorial base ten regroups ten squares into a stick in the tens zone, value conserved", () => {
    const a: Activity = { ...base, id: "bt20", type: "base_ten_compose", value: 20, cpa: "pictorial" };
    const scene = buildBaseTenScene(a, "pictorial");
    const rods = [...scene.entities.values()].filter((e) => e.kind === "rod");
    const units = [...scene.entities.values()].filter((e) => e.kind === "unit");
    moveEntityToSnap(scene, rods[0].id, TENS_ZONE);
    for (const u of units) moveEntityToSnap(scene, u.id, ONES_ZONE);
    const answer = scene.deriveAnswer(scene);
    expect(answer).toEqual({ kind: "compose", tens: 2, ones: 0 });
    expect(gradeAnswer(a, answer).correct).toBe(true);
    // The regrouped ten wears the pictorial stick body, not a concrete tower.
    const tens = scene.snaps.find((s) => s.id === TENS_ZONE)!.occupants.map((id) => scene.entities.get(id)!);
    const widths = new Set(tens.map((e) => (e.shape.type === "rect" ? e.shape.w : 0)));
    expect(widths.size).toBe(1);
    expect([...widths][0]).toBe(rods[0].shape.type === "rect" ? rods[0].shape.w : -1);
  });
});

describe("every shipped spatial item (CONTENT) at the two scene tiers", () => {
  /** Build + play an item's scene at a tier to `value`, returning the derived Answer. */
  function play(a: Activity, tier: SceneTier, value: number): Answer {
    switch (a.type) {
      case "ten_frame_build": {
        const s = buildTenFrameScene(a, tier);
        placeInCells(s, value);
        return s.deriveAnswer(s);
      }
      case "make_ten": {
        const s = buildMakeTenScene(a, tier);
        placeInCells(s, value, a.addend);
        return s.deriveAnswer(s);
      }
      case "number_line_jump": {
        const s = buildNumberLineScene(a, tier);
        moveEntityToSnap(s, "marker", `tick-${value}`);
        return s.deriveAnswer(s);
      }
      case "base_ten_compose": {
        const s = buildBaseTenScene(a, tier);
        placeTensOnes(s, value);
        return s.deriveAnswer(s);
      }
      case "balance_equation": {
        const s = buildBalanceScene(a, tier);
        placeOnPan(s, value);
        return s.deriveAnswer(s);
      }
      case "number_path": {
        const s = buildNumberPathScene(a, tier);
        moveEntityToSnap(s, "marker", pearlId(value));
        return s.deriveAnswer(s);
      }
      case "bar_model": {
        const s = buildBarModelScene(a, tier);
        const tray = [...s.entities.values()].filter((e) => e.draggable);
        if (tray.length < value) throw new Error(`${a.id}: tray=${tray.length} < value=${value}`);
        for (let i = 0; i < value; i++) tapEntity(s, tray[i].id); // tap-to-place: into the open room
        return s.deriveAnswer(s);
      }
      case "add_three": {
        const s = buildAddThreeScene(a, tier);
        placeInCells(s, value);
        return s.deriveAnswer(s);
      }
      case "number_bond": {
        const s = buildNumberBondScene(a, tier);
        placeInBond(s, value);
        return s.deriveAnswer(s);
      }
      default:
        throw new Error(`not a spatial activity: ${a.type}`);
    }
  }

  /** The key, and a neighbouring value the same board can hold. */
  function keyAndMiss(a: Activity): [number, number] {
    switch (a.type) {
      case "ten_frame_build":
        return [a.target, a.target - 1];
      case "make_ten":
        return [10 - a.addend, 9 - a.addend];
      case "number_line_jump":
        return [a.target, a.target === 0 ? 1 : a.target - 1];
      case "base_ten_compose":
        return [a.value, a.value % 10 === 9 ? a.value - 1 : a.value + 1];
      case "balance_equation": {
        const e = a[a.missing];
        const key = typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
        return [key, key + 1];
      }
      case "number_path":
        return [a.target, a.target === a.start + 1 ? a.target + 1 : a.target - 1]; // a neighbouring pearl that is not the start
      case "bar_model":
        return [barKey(a), barKey(a) - 1];
      case "add_three":
        return [addThreeTotal(a), addThreeTotal(a) - 1];
      case "number_bond": {
        const key = a.missing === "whole" ? a.whole : a.parts[1];
        return [key, key + 1];
      }
      default:
        throw new Error(`not a spatial activity: ${a.type}`);
    }
  }

  const STAGE_SCENE_TYPES = new Set([
    "ten_frame_build",
    "make_ten",
    "number_line_jump",
    "base_ten_compose",
    "balance_equation",
    "number_path",
    "bar_model",
    "add_three",
    "number_bond",
  ]);
  const spatial = CONTENT.filter(
    (a) =>
      isSpatialActivity(a) &&
      STAGE_SCENE_TYPES.has(a.type) &&
      !(a.type === "base_ten_compose" && (a.mode === "hundreds" || a.mode === "decimals")) &&
      !(a.type === "number_line_jump" && a.unit !== undefined) &&
      !(a.type === "balance_equation" && (a.judge === true || a.place !== "balance_bay")) &&
      !(a.type === "bar_model" && a.place !== "coral_garden"),
  );
  for (const tier of ["concrete", "pictorial"] as const) {
    it(`@ ${tier}: the key grades correct and a neighbour does not, for all ${spatial.length} items`, () => {
      for (const a of spatial) {
        const [key, miss] = keyAndMiss(a);
        expect(gradeAnswer(a, play(a, tier, key)).correct, `${a.id} key ${key}`).toBe(true);
        expect(gradeAnswer(a, play(a, tier, miss)).correct, `${a.id} miss ${miss}`).toBe(false);
      }
    });
  }
});
