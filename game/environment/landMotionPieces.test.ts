import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildGearQuads,
  buildPieceBatch,
  computeGearTurn,
  evalProduct,
  evalSum,
  evalWave,
  GEAR_STRIDE_FLOATS,
  type LandMotionData,
  MAX_GEARS,
  PIECE_STRIDE_FLOATS,
} from "./landMotionPieces";

const ALL_LANDS = [
  "jungle",
  "canopy",
  "reef",
  "waterfall",
  "sky",
  "desert",
  "mountains",
  "savanna",
  "polar",
  "space",
  "orchard",
  "town",
  "grove",
  "canyon",
  "wetlands",
] as const;

describe("landMotionPieces", () => {
  it("evaluates all 11 waveform kinds deterministically in bounded ranges", () => {
    for (const kind of ["sin", "cos", "saw", "par", "fade", "pop", "abs", "tw", "ease", "half", "flap"]) {
      for (const x of [0, 0.25, 0.5, 0.75, 0.99]) {
        const v = evalWave(kind, x);
        expect(Number.isFinite(v), `${kind}(${x})`).toBe(true);
        expect(Math.abs(v), `${kind}(${x})`).toBeLessThanOrEqual(1.01);
      }
    }
    expect(evalWave("unknown", 0.5)).toBe(0);
    expect(evalSum([["sin", 10, 4, 0]], 100, 1)).toBeCloseTo(110, 4);
    expect(evalProduct([["k", 0.5], ["ease", 0.8, 2, 0]], 1)).toBeCloseTo(0.4, 4);
  });

  it("loads every synced land.json pack and builds finite non-NaN piece & gear buffers", () => {
    const root = resolve(import.meta.dirname, "../..");
    for (const id of ALL_LANDS) {
      const jsonPath = resolve(root, `public/motion/lands/${id}/land.json`);
      const data = JSON.parse(readFileSync(jsonPath, "utf8")) as LandMotionData;
      expect(data.id, `${id} id`).toBe(id);
      expect(data.u.per).toHaveLength(4);
      expect(Object.keys(data.atlas).length, `${id} atlas`).toBeGreaterThan(0);

      for (const t of [0, 3.5]) {
        const batch = buildPieceBatch(data, t, 512, 512);
        expect(batch.vertexCount % 6, `${id} t=${t} quad verts`).toBe(0);
        for (let i = 0; i < batch.vertexCount * PIECE_STRIDE_FLOATS; i++) {
          expect(Number.isFinite(batch.data[i]), `${id} t=${t} float[${i}]`).toBe(true);
        }
      }

      if (id === "canyon") {
        expect(data.gears).toHaveLength(8);
        expect(data.front).toHaveLength(4);
        const quads = buildGearQuads(data.gears!, 160, 1280, 160);
        expect(quads.length).toBe(8 * 6 * GEAR_STRIDE_FLOATS);
        const turn = new Float32Array(MAX_GEARS * 4);
        computeGearTurn(data.gears!, 2.0, turn);
        expect(turn[2]).not.toBe(0);
        for (const v of turn) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });
});
