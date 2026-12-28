import type { CharacterState } from "../characters/types";

/**
 * Pure per-animal autonomous AI behavior profiles and state scheduler.
 * Gives each cast companion its own independent cadence and non-repeating
 * repertoire of illustrated sprite actions rather than lockstep group motion.
 */
export interface AnimalBehaviorProfile {
  readonly minIdleMs: number;
  readonly maxIdleMs: number;
  readonly actions: readonly CharacterState[];
}

export interface AnimalBrain {
  readonly animalId: string;
  readonly seed: number;
  readonly nextAtMs: number;
  readonly lastAction: CharacterState | null;
  readonly stepCount: number;
}

const DEFAULT_PROFILE: AnimalBehaviorProfile = {
  minIdleMs: 16_000,
  maxIdleMs: 28_000,
  actions: ["demonstrate", "welcome", "hint", "attention"],
};

export const ANIMAL_PROFILES: Readonly<Record<string, AnimalBehaviorProfile>> = {
  beaker: { minIdleMs: 14_000, maxIdleMs: 24_000, actions: ["demonstrate", "hint", "welcome", "attention"] },
  rhythm: { minIdleMs: 16_000, maxIdleMs: 26_000, actions: ["demonstrate", "encourage", "celebrate1", "welcome"] },
  atlas: { minIdleMs: 20_000, maxIdleMs: 32_000, actions: ["demonstrate", "hint", "encourage", "welcome"] },
  pixel: { minIdleMs: 18_000, maxIdleMs: 30_000, actions: ["demonstrate", "hint", "attention", "welcome"] },
  sage: { minIdleMs: 20_000, maxIdleMs: 32_000, actions: ["demonstrate", "hint", "encourage", "welcome"] },
  // Palette and Zen animate via prop-free idle breathing, blinks, lively mouth smiles, and auto-gestures.
  palette: { minIdleMs: 18_000, maxIdleMs: 28_000, actions: ["idle"] },
  zen: { minIdleMs: 24_000, maxIdleMs: 38_000, actions: ["idle"] },
  newton: { minIdleMs: 20_000, maxIdleMs: 32_000, actions: ["welcome", "hint", "encourage"] },
};

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 997;
}

export function profileFor(animalId: string): AnimalBehaviorProfile {
  return ANIMAL_PROFILES[animalId] ?? DEFAULT_PROFILE;
}

export function createAnimalBrain(animalId: string, nowMs: number): AnimalBrain {
  const seed = hashId(animalId);
  const p = profileFor(animalId);
  const span = Math.max(100, p.maxIdleMs - p.minIdleMs);
  const initialDelay = Math.round(p.minIdleMs * 0.6 + ((seed % 19) / 18) * span);
  return {
    animalId,
    seed,
    nextAtMs: nowMs + initialDelay,
    lastAction: null,
    stepCount: 0,
  };
}

/** Advances an animal's independent behavior timer; emits a new state only when its cooldown expires. */
export function stepAnimalBrain(
  brain: AnimalBrain,
  nowMs: number,
  isBusy: boolean,
): { brain: AnimalBrain; action: CharacterState | null } {
  if (isBusy || nowMs < brain.nextAtMs) {
    return { brain, action: null };
  }
  const prof = profileFor(brain.animalId);
  const step = brain.stepCount + 1;
  let picked = prof.actions[(brain.seed + step) % prof.actions.length] ?? "idle";
  if (prof.actions.length > 1 && picked === brain.lastAction) {
    picked = prof.actions[(brain.seed + step + 1) % prof.actions.length] ?? picked;
  }
  const frac = ((brain.seed + step * 37) % 23) / 22;
  const delay = Math.round(prof.minIdleMs + frac * (prof.maxIdleMs - prof.minIdleMs));
  return {
    brain: {
      ...brain,
      nextAtMs: nowMs + delay,
      lastAction: picked,
      stepCount: step,
    },
    action: picked === "idle" ? null : picked,
  };
}

/** Resets this animal's autonomous cooldown right when a player interacts directly with it. */
export function acknowledgePlayer(brain: AnimalBrain, nowMs: number): { brain: AnimalBrain; action: CharacterState } {
  const prof = profileFor(brain.animalId);
  const action: CharacterState = prof.actions.length === 1 && prof.actions[0] === "idle" ? "idle" : "welcome";
  return {
    brain: {
      ...brain,
      nextAtMs: nowMs + prof.maxIdleMs,
      lastAction: action,
      stepCount: brain.stepCount + 1,
    },
    action,
  };
}
