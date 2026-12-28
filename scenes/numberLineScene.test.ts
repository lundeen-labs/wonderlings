import { describe, it, expect } from "vitest";
import { buildNumberLineScene } from "./numberLineScene";
import { moveEntityToSnap } from "../interaction/scene";
import { tickX, AXIS_Y } from "../manipulatives/numberLineLayout";
import type { Activity } from "../core/types";

function makeActivity(start: number, target: number, step?: number): Activity {
  return {
    id: "nl",
    type: "number_line_jump",
    start,
    target,
    ...(step !== undefined ? { step } : {}),
    skills: ["number_sense.count_on"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("buildNumberLineScene", () => {
  it("builds a snap per integer tick 0..max (max = max(10, target)), cap 1 accepting markers", () => {
    const scene = buildNumberLineScene(makeActivity(0, 7), "concrete");
    // max = max(10, 7) = 10 → ticks 0..10 → 11 snaps
    expect(scene.snaps).toHaveLength(11);
    for (const snap of scene.snaps) {
      expect(snap.capacity).toBe(1);
      expect(snap.accepts).toEqual(["marker"]);
    }
  });

  it("a target beyond 10 widens the line to 0..target", () => {
    const scene = buildNumberLineScene(makeActivity(2, 14), "concrete");
    // max = max(10, 14) = 14 → ticks 0..14 → 15 snaps
    expect(scene.snaps).toHaveLength(15);
  });

  it("each tick snap is positioned at its layout x along the axis and labels its value", () => {
    const scene = buildNumberLineScene(makeActivity(0, 7), "concrete");
    for (let n = 0; n <= 10; n++) {
      const snap = scene.snaps.find((s) => s.id === `tick-${n}`)!;
      expect(snap).toBeDefined();
      expect(snap.pos.x).toBe(tickX(n));
      expect(snap.pos.y).toBe(AXIS_Y);
      expect(snap.a11yLabel).toMatch(new RegExp(`\\b${n}\\b`));
    }
  });

  it("has exactly one draggable marker entity, axis-constrained, starting on the start tick", () => {
    const scene = buildNumberLineScene(makeActivity(3, 9), "concrete");
    const markers = [...scene.entities.values()].filter((e) => e.kind === "marker");
    expect(markers).toHaveLength(1);
    const marker = markers[0];
    expect(marker.draggable).toBe(true);
    expect(marker.constraint?.type).toBe("axis");
    // sits at the start tick center
    expect(marker.pos.x).toBe(tickX(3));
    expect(marker.pos.y).toBe(AXIS_Y);
  });

  it("the marker occupies the start tick snap so an untouched line derives the start value", () => {
    const scene = buildNumberLineScene(makeActivity(3, 9), "concrete");
    const startSnap = scene.snaps.find((s) => s.id === "tick-3")!;
    expect(startSnap.occupants).toHaveLength(1);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 3 });
  });

  it("the axis constraint endpoints span tick 0 to tick max", () => {
    const scene = buildNumberLineScene(makeActivity(0, 12), "concrete");
    const marker = [...scene.entities.values()].find((e) => e.kind === "marker")!;
    const c = marker.constraint!;
    if (c.type !== "axis") throw new Error("expected axis constraint");
    expect(c.from).toEqual({ x: tickX(0), y: AXIS_Y });
    expect(c.to).toEqual({ x: tickX(12), y: AXIS_Y });
  });

  it("deriveAnswer reports the tick the marker currently occupies", () => {
    const scene = buildNumberLineScene(makeActivity(0, 7), "concrete");
    const marker = [...scene.entities.values()].find((e) => e.kind === "marker")!;
    moveEntityToSnap(scene, marker.id, "tick-7");
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 7 });
  });

  it("moving the marker vacates its old tick (one occupant total) and derives the new tick", () => {
    const scene = buildNumberLineScene(makeActivity(2, 9), "concrete");
    const marker = [...scene.entities.values()].find((e) => e.kind === "marker")!;
    // start occupies tick-2
    moveEntityToSnap(scene, marker.id, "tick-5");
    expect(scene.snaps.find((s) => s.id === "tick-2")!.occupants).toEqual([]);
    expect(scene.snaps.find((s) => s.id === "tick-5")!.occupants).toEqual([marker.id]);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 5 });
  });

  it("builds the same ticks and full marker size at concrete and pictorial", () => {
    const concrete = buildNumberLineScene(makeActivity(0, 8), "concrete");
    const pictorial = buildNumberLineScene(makeActivity(0, 8), "pictorial");
    expect(pictorial.snaps.map((s) => s.id)).toEqual(concrete.snaps.map((s) => s.id));
    const r = (s: typeof concrete) => {
      const shape = s.entities.get("marker")!.shape;
      return shape.type === "circle" ? shape.r : 0;
    };
    expect(r(pictorial)).toBe(r(concrete));
    expect(pictorial.entities.get("marker")!.constraint).toEqual(concrete.entities.get("marker")!.constraint);
  });

  it("abstract is answered on the AbstractPad, so building a scene for it throws", () => {
    expect(() => buildNumberLineScene(makeActivity(0, 8), "abstract")).toThrow(/AbstractPad/);
  });

  it("throws on a non number_line_jump activity", () => {
    const wrong = {
      ...makeActivity(0, 7),
      type: "ten_frame_build",
      target: 5,
      frames: 1,
    } as unknown as Activity;
    expect(() => buildNumberLineScene(wrong, "concrete")).toThrow();
  });
});
