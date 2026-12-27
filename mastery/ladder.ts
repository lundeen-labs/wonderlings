/**
 * Adaptive Endless-Level Ladder (Kaernbach 1991 weighted 80%-target up-down staircase).
 *
 * Design principles (aligned with Wonderlings non-negotiables):
 *  - Visible `level` is strictly monotone non-decreasing (`1 + Math.floor(solved / roundSize)`),
 *    so a child's celebratory milestone never drops backwards after a miss.
 *  - Hidden `skillFloat` in `[1, MAX_ENDLESS_TIER]` walks +0.25 on first-try success and -1.0 on a
 *    miss, converging at P(correct) = 1.0 / (0.25 + 1.0) = 0.80 — the center of SUCCESS_BAND.
 *  - Tension & release wave shaping: every `challengeEvery`th level boosts tier by +1; the opening
 *    item of each ordinary level eases by -1 for a warm-up release.
 */

import { ENDLESS_DEFAULTS } from "../core/constants";
import type { Attempt, CpaLevel, SkillId } from "../core/types";
import type { MasteryState } from "./select";

export const MAX_ENDLESS_TIER = 8;

export interface ParsedEndlessId {
  slotKey: string;
  regionId: string;
  kindSlug: string;
  tier: number;
  signature: string;
}

export interface LadderState {
  regionId: string;
  /** Monotone celebration level (1, 2, 3, ...). */
  level: number;
  /** Solved items inside the current level `[0, roundSize - 1]`. */
  solvedInLevel: number;
  /** Target problems per level (`ENDLESS_DEFAULTS.roundSize`). */
  roundSize: number;
  /** True when the current level is a challenge level (every Nth). */
  isChallengeLevel: boolean;
  /** Raw Kaernbach staircase float in `[1, MAX_ENDLESS_TIER]`. */
  rating: number;
  /** Rounded discrete tier in `1..MAX_ENDLESS_TIER`, before wave/Elo offsets. */
  baseTier: number;
  /** Target presentation tier for the next item (`1..MAX_ENDLESS_TIER`). */
  effectiveTier: number;
  /** CPA presentation derived from `effectiveTier`. */
  cpa: CpaLevel;
  /** Trailing endless slot keys (`<regionId>/<kindSlug>`), oldest -> newest. */
  recentSlots: string[];
  /** Trailing endless signatures, oldest -> newest. */
  recentSigs: string[];
  /** Total solved answers recorded in this region. */
  solvedCount: number;
}

export function isEndlessId(activityId: string): boolean {
  return activityId.startsWith("endless:");
}

export function parseEndlessId(activityId: string): ParsedEndlessId | null {
  if (!isEndlessId(activityId)) return null;
  const parts = activityId.split(":");
  if (parts.length < 4) return null;
  const slotKey = parts[1];
  const slash = slotKey.indexOf("/");
  if (slash <= 0 || slash >= slotKey.length - 1) return null;
  const tierRaw = parts[2];
  if (!tierRaw.startsWith("t")) return null;
  const tier = Number.parseInt(tierRaw.slice(1), 10);
  if (!Number.isFinite(tier) || tier < 1) return null;
  const signature = parts.slice(3).join(":");
  return {
    slotKey,
    regionId: slotKey.slice(0, slash),
    kindSlug: slotKey.slice(slash + 1),
    tier,
    signature,
  };
}

export function formatEndlessId(slotKey: string, tier: number, signature: string): string {
  return `endless:${slotKey}:t${tier}:${signature}`;
}

export function endlessLevel(solvedCount: number): number {
  return 1 + Math.floor(Math.max(0, solvedCount) / ENDLESS_DEFAULTS.roundSize);
}

export function endlessProgressInLevel(solvedCount: number): { solvedInLevel: number; roundSize: number } {
  const s = Math.max(0, solvedCount);
  return { solvedInLevel: s % ENDLESS_DEFAULTS.roundSize, roundSize: ENDLESS_DEFAULTS.roundSize };
}

export function clampTier(tier: number): number {
  return Math.max(1, Math.min(MAX_ENDLESS_TIER, Math.round(tier)));
}

export function cpaForTier(tier: number): CpaLevel {
  if (tier <= 2) return "concrete";
  if (tier <= 5) return "pictorial";
  return "abstract";
}

function belongsToRegion(a: Attempt, regionId: string, skillSet: ReadonlySet<SkillId>): boolean {
  const parsed = parseEndlessId(a.activityId);
  if (parsed !== null) return parsed.regionId === regionId;
  return a.skills.some((s) => skillSet.has(s));
}

export function computeLadderState(
  regionId: string,
  regionSkills: readonly SkillId[],
  attempts: readonly Attempt[],
  mastery: MasteryState,
): LadderState {
  const skillSet = new Set(regionSkills);
  const regional = attempts
    .filter((a) => belongsToRegion(a, regionId, skillSet))
    .sort((a, b) => a.ts - b.ts);

  // Count solved endless attempts cleanly toward the visible monotone Level counter
  // (starting smoothly at Level 1 when transitioning into endless post-mastery play).
  let endlessSolved = 0;
  for (const a of regional) {
    if (a.correct && isEndlessId(a.activityId)) endlessSolved += 1;
  }

  const level = endlessLevel(endlessSolved);
  const { solvedInLevel, roundSize } = endlessProgressInLevel(endlessSolved);
  const isChallengeLevel = level > 1 && level % ENDLESS_DEFAULTS.challengeEvery === 0;

  // Initialize Kaernbach rating from regional average P(known) in [1, 4], then walk history.
  const avgPKnown =
    regionSkills.length === 0
      ? 0.5
      : regionSkills.reduce((acc, s) => acc + (mastery[s]?.pKnown ?? 0.2), 0) / regionSkills.length;
  let rating = 1 + Math.max(0, Math.min(1, avgPKnown)) * 3;

  // Walk the trailing window of regional attempts so recent performance governs placement.
  const window = regional.slice(-32);
  for (const a of window) {
    if (a.correct) rating += ENDLESS_DEFAULTS.hitStep;
    else rating -= ENDLESS_DEFAULTS.missStep;
    rating = Math.max(1, Math.min(MAX_ENDLESS_TIER, rating));
  }

  const baseTier = clampTier(rating);
  let effectiveTier = baseTier;
  if (isChallengeLevel) {
    effectiveTier = clampTier(baseTier + ENDLESS_DEFAULTS.challengeOffset);
  } else if (solvedInLevel === 0 && level > 1) {
    effectiveTier = clampTier(baseTier + ENDLESS_DEFAULTS.warmupOffset);
  }

  const recentSlots: string[] = [];
  const recentSigs: string[] = [];
  for (const a of regional) {
    const parsed = parseEndlessId(a.activityId);
    if (parsed !== null) {
      recentSlots.push(parsed.slotKey);
      recentSigs.push(parsed.signature);
    }
  }

  return {
    regionId,
    level,
    solvedInLevel,
    roundSize,
    isChallengeLevel,
    rating,
    baseTier,
    effectiveTier,
    cpa: cpaForTier(effectiveTier),
    recentSlots: recentSlots.slice(-ENDLESS_DEFAULTS.recentWindow),
    recentSigs: recentSigs.slice(-ENDLESS_DEFAULTS.recentWindow),
    solvedCount: endlessSolved,
  };
}
