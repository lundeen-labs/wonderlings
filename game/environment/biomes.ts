/**
 * Biome-authentic atmospheric climates, weather shaders, particles, wind physics, and
 * contact-lighting integration for all 14 Wonderlings lands.
 *
 * Pure data + math module (`0` React/DOM dependencies) consumed by both `LivingPainting`
 * (GPU WebGL2 uniforms) and land/stage overlays (biome-matched shadows & ambient tint).
 */

export type BiomeId =
  | "jungle"
  | "reef"
  | "sky"
  | "desert"
  | "mountains"
  | "savanna"
  | "polar"
  | "space"
  | "waterfall"
  | "orchard"
  | "town"
  | "grove"
  | "canyon"
  | "wetlands";

export type WeatherKind = "sunbeams" | "caustics" | "aurora" | "nebula" | "overcast" | "breeze";

export type ParticleKind = "pollen" | "bubbles" | "snow" | "rain" | "petals" | "dust" | "stardust" | "mist";

const WEATHER_CODE: Record<WeatherKind, number> = {
  sunbeams: 0,
  caustics: 1,
  aurora: 2,
  nebula: 3,
  overcast: 4,
  breeze: 5,
};

const PARTICLE_CODE: Record<ParticleKind, number> = {
  pollen: 0,
  bubbles: 1,
  snow: 2,
  rain: 3,
  petals: 4,
  dust: 5,
  stardust: 6,
  mist: 7,
};

export type RGB = readonly [number, number, number];

export interface BiomeClimate {
  readonly id: BiomeId;
  readonly weatherKind: WeatherKind;
  readonly weatherCode: number;
  readonly particleKind: ParticleKind;
  readonly particleCode: number;
  readonly lightTint: RGB;
  readonly particleTint: RGB;
  readonly shadowTint: string;
  readonly ambientFilter: string;
  readonly waterStrength: number;
  readonly foliageStrength: number;
  readonly windBase: number;
  readonly windGustAmp: number;
  readonly gustPeriodSec: number;
  readonly backdropBg: string;
}

function climate(spec: Omit<BiomeClimate, "weatherCode" | "particleCode">): BiomeClimate {
  return {
    ...spec,
    weatherCode: WEATHER_CODE[spec.weatherKind],
    particleCode: PARTICLE_CODE[spec.particleKind],
  };
}

export const BIOME_CLIMATES: Record<BiomeId, BiomeClimate> = {
  jungle: climate({
    id: "jungle",
    weatherKind: "sunbeams",
    particleKind: "pollen",
    lightTint: [1.0, 0.9, 0.62],
    particleTint: [1.0, 0.95, 0.72],
    shadowTint: "rgba(22, 48, 28, 0.34)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(38, 72, 34, 0.25)) saturate(1.04)",
    waterStrength: 1.0,
    foliageStrength: 1.0,
    windBase: 0.35,
    windGustAmp: 0.45,
    gustPeriodSec: 11.0,
    backdropBg: "#3f8f4f",
  }),
  reef: climate({
    id: "reef",
    weatherKind: "caustics",
    particleKind: "bubbles",
    lightTint: [0.55, 0.92, 1.0],
    particleTint: [0.85, 0.98, 1.0],
    shadowTint: "rgba(8, 48, 72, 0.32)",
    ambientFilter: "drop-shadow(0 2px 4px rgba(14, 92, 128, 0.32)) brightness(0.99)",
    waterStrength: 1.35,
    foliageStrength: 1.15,
    windBase: 0.45,
    windGustAmp: 0.35,
    gustPeriodSec: 9.0,
    backdropBg: "#1e6888",
  }),
  sky: climate({
    id: "sky",
    weatherKind: "breeze",
    particleKind: "pollen",
    lightTint: [0.96, 0.97, 1.0],
    particleTint: [1.0, 0.99, 0.9],
    shadowTint: "rgba(42, 66, 98, 0.24)",
    ambientFilter: "drop-shadow(0 3px 4px rgba(64, 112, 168, 0.22)) brightness(1.02)",
    waterStrength: 0.9,
    foliageStrength: 1.25,
    windBase: 0.65,
    windGustAmp: 0.6,
    gustPeriodSec: 8.5,
    backdropBg: "#5ba6d6",
  }),
  desert: climate({
    id: "desert",
    weatherKind: "sunbeams",
    particleKind: "dust",
    lightTint: [1.0, 0.85, 0.56],
    particleTint: [1.0, 0.88, 0.64],
    shadowTint: "rgba(78, 44, 18, 0.34)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(138, 86, 36, 0.26)) sepia(0.06)",
    waterStrength: 0.7,
    foliageStrength: 0.85,
    windBase: 0.55,
    windGustAmp: 0.5,
    gustPeriodSec: 12.0,
    backdropBg: "#d69956",
  }),
  mountains: climate({
    id: "mountains",
    weatherKind: "overcast",
    particleKind: "snow",
    lightTint: [0.88, 0.94, 1.0],
    particleTint: [0.96, 0.99, 1.0],
    shadowTint: "rgba(32, 48, 72, 0.3)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(56, 86, 128, 0.25)) saturate(0.96)",
    waterStrength: 0.9,
    foliageStrength: 1.15,
    windBase: 0.6,
    windGustAmp: 0.55,
    gustPeriodSec: 9.5,
    backdropBg: "#5d7d9c",
  }),
  savanna: climate({
    id: "savanna",
    weatherKind: "sunbeams",
    particleKind: "dust",
    lightTint: [1.0, 0.88, 0.58],
    particleTint: [1.0, 0.92, 0.66],
    shadowTint: "rgba(72, 48, 18, 0.33)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(124, 82, 32, 0.24)) saturate(1.05)",
    waterStrength: 0.9,
    foliageStrength: 1.2,
    windBase: 0.5,
    windGustAmp: 0.45,
    gustPeriodSec: 10.5,
    backdropBg: "#c99648",
  }),
  polar: climate({
    id: "polar",
    weatherKind: "aurora",
    particleKind: "snow",
    lightTint: [0.48, 0.96, 0.84],
    particleTint: [0.92, 0.98, 1.0],
    shadowTint: "rgba(22, 54, 88, 0.28)",
    ambientFilter: "drop-shadow(0 2px 4px rgba(48, 132, 168, 0.26)) brightness(1.01)",
    waterStrength: 1.0,
    foliageStrength: 0.75,
    windBase: 0.55,
    windGustAmp: 0.5,
    gustPeriodSec: 10.0,
    backdropBg: "#396e94",
  }),
  space: climate({
    id: "space",
    weatherKind: "nebula",
    particleKind: "stardust",
    lightTint: [0.68, 0.76, 1.0],
    particleTint: [0.95, 0.92, 1.0],
    shadowTint: "rgba(24, 24, 68, 0.38)",
    ambientFilter: "drop-shadow(0 0 6px rgba(130, 155, 255, 0.32))",
    waterStrength: 0.25,
    foliageStrength: 0.35,
    windBase: 0.18,
    windGustAmp: 0.22,
    gustPeriodSec: 13.5,
    backdropBg: "#1b2448",
  }),
  waterfall: climate({
    id: "waterfall",
    weatherKind: "sunbeams",
    particleKind: "mist",
    lightTint: [0.94, 0.98, 0.86],
    particleTint: [0.9, 0.98, 1.0],
    shadowTint: "rgba(18, 48, 52, 0.32)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(24, 82, 88, 0.25)) saturate(1.04)",
    waterStrength: 1.4,
    foliageStrength: 1.15,
    windBase: 0.45,
    windGustAmp: 0.4,
    gustPeriodSec: 9.0,
    backdropBg: "#2f6f8f",
  }),
  orchard: climate({
    id: "orchard",
    weatherKind: "sunbeams",
    particleKind: "petals",
    lightTint: [1.0, 0.91, 0.68],
    particleTint: [1.0, 0.84, 0.88],
    shadowTint: "rgba(44, 58, 26, 0.3)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(64, 92, 34, 0.22)) saturate(1.03)",
    waterStrength: 0.9,
    foliageStrength: 1.25,
    windBase: 0.42,
    windGustAmp: 0.48,
    gustPeriodSec: 10.0,
    backdropBg: "#5f8c46",
  }),
  town: climate({
    id: "town",
    weatherKind: "breeze",
    particleKind: "pollen",
    lightTint: [1.0, 0.94, 0.78],
    particleTint: [1.0, 0.96, 0.82],
    shadowTint: "rgba(52, 42, 34, 0.28)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(72, 58, 44, 0.22))",
    waterStrength: 0.85,
    foliageStrength: 0.95,
    windBase: 0.35,
    windGustAmp: 0.35,
    gustPeriodSec: 12.0,
    backdropBg: "#7f8f6e",
  }),
  grove: climate({
    id: "grove",
    weatherKind: "sunbeams",
    particleKind: "pollen",
    lightTint: [0.98, 0.94, 0.66],
    particleTint: [0.96, 1.0, 0.68],
    shadowTint: "rgba(28, 52, 24, 0.34)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(42, 78, 32, 0.26)) saturate(1.04)",
    waterStrength: 0.95,
    foliageStrength: 1.15,
    windBase: 0.38,
    windGustAmp: 0.42,
    gustPeriodSec: 11.5,
    backdropBg: "#3d7a42",
  }),
  canyon: climate({
    id: "canyon",
    weatherKind: "sunbeams",
    particleKind: "dust",
    lightTint: [1.0, 0.84, 0.6],
    particleTint: [1.0, 0.86, 0.68],
    shadowTint: "rgba(82, 38, 22, 0.35)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(128, 62, 36, 0.26)) saturate(1.03)",
    waterStrength: 0.85,
    foliageStrength: 0.85,
    windBase: 0.52,
    windGustAmp: 0.5,
    gustPeriodSec: 10.5,
    backdropBg: "#b86842",
  }),
  wetlands: climate({
    id: "wetlands",
    weatherKind: "overcast",
    particleKind: "rain",
    lightTint: [0.76, 0.88, 0.94],
    particleTint: [0.82, 0.92, 1.0],
    shadowTint: "rgba(24, 46, 52, 0.32)",
    ambientFilter: "drop-shadow(0 2px 3px rgba(32, 68, 74, 0.28)) saturate(0.95)",
    waterStrength: 1.25,
    foliageStrength: 1.1,
    windBase: 0.48,
    windGustAmp: 0.42,
    gustPeriodSec: 9.5,
    backdropBg: "#3b6b6b",
  }),
};

export function biomeFor(landId: string): BiomeClimate {
  return BIOME_CLIMATES[landId as BiomeId] ?? BIOME_CLIMATES.jungle;
}

/** Calm-by-default intermittent ambient breeze envelope: rests at 0 most of the cycle and swells softly every so often. */
export function computeAmbientGust(climateSpec: BiomeClimate, tSec: number): number {
  const cycle = Math.max(12, climateSpec.gustPeriodSec * 1.6);
  const u = (((tSec % cycle) + cycle) % cycle) / cycle;
  if (u < 0.12 || u > 0.37) return 0;
  const bell = 0.5 - 0.5 * Math.cos(((u - 0.12) / 0.25) * Math.PI * 2);
  return Math.max(0, Math.min(1.5, climateSpec.windGustAmp * bell));
}
