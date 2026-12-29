import type { CpaLevel } from "../core/types";
import { CPA_FALLBACK_MISSES, CPA_PROGRESS_MASTERY } from "../core/constants";

/**
 * 4-tier CPA (Concrete -> Bridge -> Pictorial -> Abstract) presentation policy.
 *
 * A child starts an activity at its authored CPA level. As mastery rises, even
 * concrete-authored items fade smoothly up to abstract:
 *   pKnown > 0.85 -> up to "abstract"
 *   pKnown > 0.70 -> up to "pictorial" (or progress pictorial -> abstract)
 *   pKnown > 0.55 -> up to "bridge" (for concrete-authored items)
 * On misses or when a diagnosed correction recommends `cpaHint: "drop-to-concrete"`,
 * presentation drops back toward concrete so the child keeps real manipulatives.
 */

export const CPA_BRIDGE_MASTERY = 0.55;
export const CPA_ABSTRACT_MASTERY = 0.85;

const ORDER: readonly CpaLevel[] = ["concrete", "bridge", "pictorial", "abstract"];

function shift(level: CpaLevel, delta: number): CpaLevel {
  const i = ORDER.indexOf(level);
  const clamped = Math.max(0, Math.min(ORDER.length - 1, i + delta));
  return ORDER[clamped];
}

function maxLevel(a: CpaLevel, b: CpaLevel): CpaLevel {
  return ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b;
}

/** Step one level toward concrete (abstract->pictorial->bridge->concrete). */
export function fallbackLevel(current: CpaLevel): CpaLevel {
  return shift(current, -1);
}

/** Step one level toward abstract (concrete->bridge->pictorial->abstract). */
export function progressLevel(current: CpaLevel): CpaLevel {
  return shift(current, +1);
}

export interface EffectiveLevelArgs {
  /** activity.cpa — the authored start level. */
  authored: CpaLevel;
  /** pKnown for the item's primary skill, or undefined when no estimate exists. */
  skillMastery: number | undefined;
  missCount: number;
  /** "show me with ..." pressed — always force concrete. */
  forcedConcrete: boolean;
  /** Optional diagnosed correction hint (`drop-to-concrete` drops immediately toward concrete). */
  cpaHint?: "drop-to-concrete" | "stay";
}

/**
 * Resolve the 4-tier CPA level to actually render an item at.
 *
 * Precedence:
 *   1. `forcedConcrete` short-circuits to "concrete".
 *   2. Progression from `authored`:
 *        skillMastery > 0.85 -> up to "abstract"
 *        skillMastery > 0.70 -> at least "pictorial" (or one step up from pictorial -> "abstract")
 *        skillMastery > 0.55 -> at least "bridge"
 *   3. Reactive fallback (wins over progression):
 *        missCount >= 2 * CPA_FALLBACK_MISSES -> "concrete"
 *        missCount >= CPA_FALLBACK_MISSES     -> step one level toward concrete
 *        cpaHint === "drop-to-concrete"       -> drop at least one step toward concrete
 */
export function effectiveLevel(args: EffectiveLevelArgs): CpaLevel {
  const { authored, skillMastery, missCount, forcedConcrete, cpaHint } = args;

  if (forcedConcrete) return "concrete";

  // Progression first.
  let level = authored;
  if (skillMastery !== undefined) {
    if (skillMastery > CPA_ABSTRACT_MASTERY) {
      level = maxLevel(level, "abstract");
    } else if (skillMastery > CPA_PROGRESS_MASTERY) {
      level = level === "pictorial" ? "abstract" : maxLevel(level, "pictorial");
    } else if (skillMastery > CPA_BRIDGE_MASTERY) {
      level = maxLevel(level, "bridge");
    }
  }

  // Reactive fallback wins over progression.
  if (missCount >= 2 * CPA_FALLBACK_MISSES) return "concrete";
  if (missCount >= CPA_FALLBACK_MISSES) level = fallbackLevel(level);
  if (cpaHint === "drop-to-concrete" && missCount > 0) level = fallbackLevel(level);

  return level;
}
