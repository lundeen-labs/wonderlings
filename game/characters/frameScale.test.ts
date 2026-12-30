import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { type FrameScaleTable, frameScaleOf } from "./frameScale";

describe("frameScale — constant visual size across all 67 animals", () => {
  it("returns 1 when table is empty or frame is absent, and returns measured factor otherwise", () => {
    const sample: FrameScaleTable = { nova: { celebrate3_05: 1.38 } };
    expect(frameScaleOf(null, "nova", "celebrate3_05")).toBe(1);
    expect(frameScaleOf(sample, "nova", "idle_01")).toBe(1);
    expect(frameScaleOf(sample, "nova", "celebrate3_05")).toBe(1.38);
  });

  it("ships a valid, bounded frame-scales.json covering all 67 cast animals", () => {
    const web = JSON.parse(readFileSync(resolve(process.cwd(), "public/sprites/frame-scales.json"), "utf8")) as FrameScaleTable;
    const animals = Object.keys(web);
    expect(animals.length).toBe(67);
    for (const [animal, frames] of Object.entries(web)) {
      for (const [stem, scale] of Object.entries(frames)) {
        expect(stem.length, `${animal}:${stem}`).toBeGreaterThan(0);
        expect(scale, `${animal}:${stem}`).toBeGreaterThanOrEqual(0.78);
        expect(scale, `${animal}:${stem}`).toBeLessThanOrEqual(1.38);
      }
    }
  });
});
