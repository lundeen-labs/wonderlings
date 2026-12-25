import { describe, expect, it } from "vitest";
import { LANDS } from "../../story/lands";
import { BIOME_CLIMATES, biomeFor, computeAmbientGust } from "./biomes";
import { LIVING_FRAG, LIVING_VERT } from "./biomeShader";

describe("biome climate engine", () => {
  it("defines distinct climates for every one of the 14 lands", () => {
    for (const land of LANDS) {
      const climate = biomeFor(land.id);
      expect(climate.id).toBe(land.id);
      expect(climate.waterStrength).toBeGreaterThan(0);
      expect(climate.foliageStrength).toBeGreaterThan(0);
      expect(climate.gustPeriodSec).toBeGreaterThan(0);
    }
    expect(BIOME_CLIMATES.reef.weatherKind).toBe("caustics");
    expect(BIOME_CLIMATES.reef.particleKind).toBe("bubbles");
    expect(BIOME_CLIMATES.polar.weatherKind).toBe("aurora");
    expect(BIOME_CLIMATES.wetlands.particleKind).toBe("rain");
    expect(BIOME_CLIMATES.space.particleKind).toBe("stardust");
  });

  it("falls back safely to jungle for unknown land identifiers", () => {
    expect(biomeFor("unknown-land").id).toBe("jungle");
  });

  it("computes bounded smooth gust waves over time", () => {
    for (const climate of Object.values(BIOME_CLIMATES)) {
      for (let t = 0; t <= 30; t += 1.5) {
        const g = computeAmbientGust(climate, t);
        expect(g).toBeGreaterThanOrEqual(0);
        expect(g).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it("keeps wind calm most of each cycle and varies breeze timing across consecutive cycles", () => {
    const jungle = BIOME_CLIMATES.jungle;
    const cycle = Math.max(14, jungle.gustPeriodSec * 1.6);
    const sampleCycle = (offset: number) => {
      let calmCount = 0;
      let peak = 0;
      let peakAt = 0;
      const samples = 50;
      for (let i = 0; i < samples; i++) {
        const g = computeAmbientGust(jungle, offset * cycle + (i / samples) * cycle);
        if (g === 0) calmCount++;
        if (g > peak) {
          peak = g;
          peakAt = i / samples;
        }
      }
      return { calmCount, peak, peakAt, samples };
    };
    const c0 = sampleCycle(0);
    const c1 = sampleCycle(1);
    expect(c0.calmCount).toBeGreaterThan(c0.samples * 0.65);
    expect(c0.peak).toBeCloseTo(jungle.windGustAmp, 2);
    expect(c1.calmCount).toBeGreaterThan(c1.samples * 0.65);
    expect(Math.abs(c0.peakAt - c1.peakAt)).toBeGreaterThan(0.05);
  });

  it("exposes WebGL2 biome, ripple, and habitat uniforms in LIVING_FRAG", () => {
    expect(LIVING_VERT).toContain("#version 300 es");
    expect(LIVING_FRAG).toContain("uniform int uWeatherKind;");
    expect(LIVING_FRAG).toContain("uniform int uParticleKind;");
    expect(LIVING_FRAG).toContain("uniform vec4 uRipples[4];");
    expect(LIVING_FRAG).toContain("uniform vec4 uHabitats[8];");
  });

  it("samples uPaint with unwrapped coordinates and soft-focus mipmap outer bleed", () => {
    expect(LIVING_FRAG).toContain("texture(uPaint, sampleUv)");
    expect(LIVING_FRAG).toContain("textureLod(uPaint, sampleUv, lod)");
    expect(LIVING_FRAG).not.toContain("clamp(uv + offset, vec2(0.001), vec2(0.999))");
  });
});
