/**
 * Ecological animal-to-habitat interaction rules for all 67 cast animals across the 14 lands.
 *
 * Pure deterministic model (`0` React/DOM dependencies) mapping each animal's locomotion gait and
 * water nature to ambient home physics (floating in reef/water, banking in sky wind, hanging in
 * jungle canopy, grounded on stones) and bidirectional disturbance reactions between landscape
 * weather/ripples and resident characters.
 */

import type { CharacterState } from "../characters/types";
import type { BiomeId } from "./biomes";

export type HabitatGait = "hop" | "walk" | "waddle" | "fly" | "hover" | "swim" | "inch" | "scuttle" | "climb";
export type WaterHabit = "avoid" | "wade" | "swim" | "float" | "pad" | "only" | "dive";

export interface AnimalHabitat {
  readonly move: HabitatGait;
  readonly water: WaterHabit;
}

export interface WorldRipple {
  readonly id: number;
  readonly u: number;
  readonly v: number;
  readonly startedAtMs: number;
  readonly strength: number;
}

export interface HabitatAnchor {
  readonly u: number;
  readonly v: number;
  readonly radiusUv: number;
  readonly aquatic: boolean;
}

export interface HabitatPose {
  readonly dx: number;
  readonly dy: number;
  readonly rotDeg: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

export type DisturbanceSource = "tap" | "animal" | "gust";

export interface HabitatReaction {
  readonly state: CharacterState;
  readonly rippleStrength: number;
}

const DEFAULT_HABITAT: AnimalHabitat = { move: "walk", water: "avoid" };

export const ANIMAL_HABITATS: Readonly<Record<string, AnimalHabitat>> = {
  newton: { move: "walk", water: "wade" },
  beaker: { move: "hop", water: "wade" },
  rhythm: { move: "hop", water: "pad" },
  atlas: { move: "walk", water: "wade" },
  pixel: { move: "hop", water: "wade" },
  palette: { move: "fly", water: "avoid" },
  zen: { move: "climb", water: "swim" },
  echo: { move: "fly", water: "avoid" },
  sage: { move: "walk", water: "swim" },
  journey: { move: "hover", water: "avoid" },
  shelly: { move: "scuttle", water: "wade" },
  otto: { move: "walk", water: "float" },
  clementine: { move: "swim", water: "only" },
  inky: { move: "swim", water: "only" },
  bluebell: { move: "fly", water: "avoid" },
  albert: { move: "fly", water: "dive" },
  hummy: { move: "hover", water: "avoid" },
  gus: { move: "waddle", water: "swim" },
  cammie: { move: "walk", water: "wade" },
  rosie: { move: "walk", water: "avoid" },
  finn: { move: "hop", water: "avoid" },
  tilly: { move: "walk", water: "wade" },
  gracie: { move: "hop", water: "avoid" },
  marty: { move: "walk", water: "avoid" },
  luna: { move: "walk", water: "avoid" },
  yuki: { move: "walk", water: "wade" },
  mo: { move: "walk", water: "avoid" },
  gigi: { move: "walk", water: "wade" },
  ziggy: { move: "walk", water: "wade" },
  leo: { move: "walk", water: "avoid" },
  frost: { move: "hop", water: "avoid" },
  poppy: { move: "waddle", water: "swim" },
  bo: { move: "walk", water: "swim" },
  bella: { move: "swim", water: "only" },
  lumi: { move: "hover", water: "avoid" },
  orbit: { move: "fly", water: "avoid" },
  nova: { move: "fly", water: "avoid" },
  twinkle: { move: "hover", water: "avoid" },
  dash: { move: "hop", water: "dive" },
  kip: { move: "fly", water: "dive" },
  paddle: { move: "waddle", water: "swim" },
  sal: { move: "swim", water: "only" },
  ripple: { move: "walk", water: "swim" },
  nell: { move: "walk", water: "swim" },
  bea: { move: "hover", water: "avoid" },
  nutmeg: { move: "climb", water: "avoid" },
  inchy: { move: "inch", water: "avoid" },
  hazel: { move: "walk", water: "avoid" },
  dabble: { move: "waddle", water: "swim" },
  penny: { move: "walk", water: "avoid" },
  roxie: { move: "walk", water: "wade" },
  millie: { move: "hop", water: "avoid" },
  ollie: { move: "walk", water: "avoid" },
  mimi: { move: "fly", water: "avoid" },
  dottie: { move: "hover", water: "avoid" },
  clover: { move: "hop", water: "avoid" },
  chip: { move: "hop", water: "avoid" },
  rory: { move: "hop", water: "wade" },
  bruno: { move: "hop", water: "avoid" },
  sunny: { move: "scuttle", water: "avoid" },
  ringo: { move: "climb", water: "avoid" },
  tucker: { move: "fly", water: "avoid" },
  patch: { move: "walk", water: "avoid" },
  hattie: { move: "walk", water: "wade" },
  moss: { move: "walk", water: "swim" },
  zip: { move: "hover", water: "avoid" },
  benny: { move: "waddle", water: "swim" },
};

export function habitatFor(animalId: string): AnimalHabitat {
  return ANIMAL_HABITATS[animalId] ?? DEFAULT_HABITAT;
}

/** True when the animal inhabits open water or reef currents (receives ambient water ripples). */
export function isAquaticHabitat(animalId: string, biomeId: BiomeId | string): boolean {
  if (biomeId === "reef") return true;
  const h = habitatFor(animalId);
  return h.water === "only" || h.water === "float" || h.water === "pad" || h.move === "swim";
}

/**
 * Solidly grounded habitat pose: keeps characters stationary on their stages with zero continuous
 * rocking/bobbing/tilting so players never experience motion sickness; life comes from sprite frames.
 */
export function habitatPoseStyle(
  _animalId: string,
  _biomeId: BiomeId | string,
  _tSec: number,
  _gust: number,
  _still: boolean,
  _offsetSeed = 0,
  _inviting = false,
): HabitatPose {
  return { dx: 0, dy: 0, rotDeg: 0, scaleX: 1, scaleY: 1 };
}

/** Deterministic ecological reaction when a tap, gust, or neighboring animal ripple reaches an animal. */
export function reactionForDisturbance(
  animalId: string,
  biomeId: BiomeId | string,
  distUv: number,
  source: DisturbanceSource,
): HabitatReaction | null {
  if (source !== "gust" && distUv > 0.34) return null;
  const h = habitatFor(animalId);

  if (source === "animal" || (source === "tap" && distUv <= 0.08)) {
    return { state: "welcome", rippleStrength: 1.0 };
  }
  if (source === "gust") {
    if (h.move === "fly" || h.move === "hover" || h.move === "climb" || isAquaticHabitat(animalId, biomeId)) {
      return { state: "hint", rippleStrength: 0.55 };
    }
    return null;
  }
  if (isAquaticHabitat(animalId, biomeId) || h.water === "dive" || h.water === "wade") {
    return { state: "celebrate1", rippleStrength: 0.78 };
  }
  if (h.move === "fly" || h.move === "hover") {
    return { state: "hint", rippleStrength: 0.65 };
  }
  return { state: "attention", rippleStrength: 0.38 };
}
