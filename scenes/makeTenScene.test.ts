import { describe, it, expect } from "vitest";
import { buildMakeTenScene } from "./makeTenScene";
import { moveEntityToSnap } from "../interaction/scene";
import type { Activity } from "../core/types";

function makeActivity(addend: number): Activity {
  return {
    id: `make_ten:${addend}`,
    type: "make_ten",
    addend,
    skills: ["fluency.make_ten"],
    cpa: "concrete",
    promptAudio: `make_ten.${addend}`,
  };
}

/** Ids of the empty (non-pre-filled) cell snaps, in order. */
function emptyCellIds(addend: number): string[] {
  const ids: string[] = [];
  for (let i = addend; i < 10; i++) ids.push(`cell-${i}`);
  return ids;
}

/** Ids of the tray counters the child can drag. */
function trayCounterIds(scene: ReturnType<typeof buildMakeTenScene>): string[] {
  return [...scene.entities.values()]
    .filter((e) => e.draggable && e.kind === "counter")
    .sort((a, b) => a.tabIndexOrder - b.tabIndexOrder)
    .map((e) => e.id);
}

describe("buildMakeTenScene", () => {
  it("throws on the wrong activity type", () => {
    const bad: Activity = {
      id: "x",
      type: "ten_frame_build",
      target: 3,
      frames: 1,
      skills: ["number_sense.count"],
      cpa: "concrete",
      promptAudio: "a",
    };
    expect(() => buildMakeTenScene(bad, "concrete")).toThrow(/buildMakeTenScene received a ten_frame_build/);
  });

  it("creates 10 cell snaps; the first `addend` are pre-occupied, the rest empty", () => {
    const scene = buildMakeTenScene(makeActivity(3), "concrete");
    expect(scene.snaps).toHaveLength(10);
    // first 3 pre-filled
    for (let i = 0; i < 3; i++) {
      const snap = scene.snaps.find((s) => s.id === `cell-${i}`)!;
      expect(snap.occupants.length).toBe(1);
    }
    // remaining 7 empty
    for (let i = 3; i < 10; i++) {
      const snap = scene.snaps.find((s) => s.id === `cell-${i}`)!;
      expect(snap.occupants.length).toBe(0);
    }
  });

  it("pre-fill counters are LOCKED (not draggable); tray supplies exactly the complement", () => {
    const addend = 3;
    const scene = buildMakeTenScene(makeActivity(addend), "concrete");
    const all = [...scene.entities.values()].filter((e) => e.kind === "counter");
    const locked = all.filter((e) => !e.draggable);
    const tray = all.filter((e) => e.draggable);
    expect(locked).toHaveLength(addend); // 3 pre-fills, all locked
    expect(tray).toHaveLength(10 - addend); // 7 draggable, the complement
  });

  it("deriveAnswer counts ONLY child-added counters, not the locked pre-fills", () => {
    const addend = 4;
    const scene = buildMakeTenScene(makeActivity(addend), "concrete");
    // Before the child does anything: locked pre-fills occupy cells, but answer = 0.
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });

    // Child drags every tray counter into the empty cells → complement placed.
    const counters = trayCounterIds(scene);
    const empties = emptyCellIds(addend);
    expect(counters).toHaveLength(10 - addend);
    counters.forEach((cid, k) => moveEntityToSnap(scene, cid, empties[k]));

    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 10 - addend });
  });

  it("a short fill commits fewer than the complement", () => {
    const addend = 6;
    const scene = buildMakeTenScene(makeActivity(addend), "concrete");
    const counters = trayCounterIds(scene); // 4 available
    const empties = emptyCellIds(addend); // 4 empty cells
    // Place only 2 of the 4.
    moveEntityToSnap(scene, counters[0], empties[0]);
    moveEntityToSnap(scene, counters[1], empties[1]);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 2 });
  });

  it("pictorial: same cells, pre-fills, full coconut size, and answer rule", () => {
    const concrete = buildMakeTenScene(makeActivity(2), "concrete");
    const scene = buildMakeTenScene(makeActivity(2), "pictorial");
    expect(scene.snaps.map((s) => s.id)).toEqual(concrete.snaps.map((s) => s.id));
    const r = (sc: typeof scene, id: string) => {
      const shape = sc.entities.get(id)!.shape;
      return shape.type === "circle" ? shape.r : 0;
    };
    expect(r(scene, "counter-0")).toBe(r(concrete, "counter-0"));
    expect(r(scene, "prefill-0")).toBe(r(concrete, "prefill-0"));
    const counters = trayCounterIds(scene);
    const empties = emptyCellIds(2);
    counters.forEach((cid, k) => moveEntityToSnap(scene, cid, empties[k]));
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 8 });
  });

  it("abstract is answered on the AbstractPad, so building a scene for it throws", () => {
    expect(() => buildMakeTenScene(makeActivity(2), "abstract")).toThrow(/AbstractPad/);
  });
});

describe("the make-ten tray", () => {
  it("never stacks one counter on another, for every addend and tier", () => {
    for (let addend = 0; addend <= 9; addend++) {
      for (const tier of ["concrete", "pictorial"] as const) {
        const pieces = [...buildMakeTenScene(makeActivity(addend), tier).entities.values()].filter((e) => e.draggable);
        for (let i = 0; i < pieces.length; i++) {
          for (let j = i + 1; j < pieces.length; j++) {
            const a = pieces[i];
            const b = pieces[j];
            const r = a.shape.type === "circle" ? a.shape.r : 0;
            expect(Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y), `make_ten:${addend} ${tier} ${a.id}/${b.id}`).toBeGreaterThanOrEqual(2 * r);
          }
        }
      }
    }
  });
});
