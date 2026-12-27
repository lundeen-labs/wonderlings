import { CALIBRATION_DEFAULTS } from "../core/constants";
import type { Attempt } from "../core/types";

/**
 * Online Elo calibration — Wonderlings' take on Duolingo's "Birdbrain". After every
 * attempt, the learner's ability and the answered item's difficulty are nudged
 * toward each other by the outcome (an Elo update), so item selection can use the
 * *observed* difficulty of each item for this learner instead of relying solely
 * on BKT's static slip/guess. The model is fully reconstructible by replaying the
 * on-device attempts trace (`fromAttempts`), so it needs no separate persistence —
 * the trace is the single source of truth.
 *
 * Units are logits; expected success is the logistic of (ability − difficulty).
 */
export interface EloModel {
  ability: number;
  difficulty: Map<string, number>;
}

export function initElo(): EloModel {
  return { ability: CALIBRATION_DEFAULTS.initAbility, difficulty: new Map() };
}

const logistic = (x: number): number => 1 / (1 + Math.exp(-x));

/**
 * Collapse procedural endless ids (`endless:<slot>:t<tier>:<sig>`) into their
 * difficulty bucket (`endless:<slot>:t<tier>`) so per-tier difficulty estimates
 * accumulate meaningfully instead of leaking across unique signatures. Static
 * curriculum ids are returned unchanged.
 */
export function calibrationKey(activityId: string): string {
  if (!activityId.startsWith("endless:")) return activityId;
  const parts = activityId.split(":");
  if (parts.length < 4) return activityId;
  return `${parts[0]}:${parts[1]}:${parts[2]}`;
}

/**
 * Discrete tier adjustment (-1, 0, +1) from the live Elo difficulty estimate of
 * a procedural endless bucket: if the item tier has measured harder than the
 * learner's ability by >= 0.45 logits, step down; if easier by >= 0.45 logits, step up.
 */
export function eloTierNudge(model: EloModel, slotKey: string, tier: number): -1 | 0 | 1 {
  const bucket = `endless:${slotKey}:t${tier}`;
  const d = model.difficulty.get(bucket);
  if (d === undefined) return 0;
  const gap = model.ability - d;
  if (gap <= -0.45) return -1;
  if (gap >= 0.45) return 1;
  return 0;
}

/** Predicted P(success) of `activityId` for the current ability. */
export function expectedSuccess(model: EloModel, activityId: string): number {
  const key = calibrationKey(activityId);
  const d = model.difficulty.get(key) ?? CALIBRATION_DEFAULTS.initDifficulty;
  return logistic(model.ability - d);
}

/**
 * Apply one graded attempt. Ability rises and item difficulty falls on success
 * (and vice-versa) by the prediction error — the standard Elo/Rasch online step.
 * Returns a new model; the input is left unmodified except for the difficulty Map
 * entry of this item (cloned-on-write semantics are unnecessary for our use).
 */
export function updateElo(model: EloModel, activityId: string, correct: boolean): EloModel {
  const k = CALIBRATION_DEFAULTS.learningRate;
  const key = calibrationKey(activityId);
  const d = model.difficulty.get(key) ?? CALIBRATION_DEFAULTS.initDifficulty;
  const expected = logistic(model.ability - d);
  const outcome = correct ? 1 : 0;
  const error = outcome - expected;

  const difficulty = new Map(model.difficulty);
  difficulty.set(key, d - k * error); // item gets easier when answered right
  return { ability: model.ability + k * error, difficulty };
}

/** Rebuild the model by replaying a trace in timestamp order (deterministic). */
export function fromAttempts(attempts: Attempt[]): EloModel {
  const ordered = [...attempts].sort((a, b) => a.ts - b.ts);
  let model = initElo();
  for (const a of ordered) model = updateElo(model, a.activityId, a.correct);
  return model;
}
