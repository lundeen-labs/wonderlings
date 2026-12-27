import { BKT_DEFAULTS, LEGACY_HALF_LIFE_MS, LEGACY_REVIEW_THRESHOLD, MASTERY_THRESHOLD } from "../core/constants";
import type { BktState } from "./bkt";
import { isMastered } from "./bkt";

/**
 * Time-decay of retention — the forgetting model every leading adaptive app has
 * (Duolingo's Half-Life Regression, Anki/FSRS retrievability, BKT-with-forgetting)
 * and the one piece Wonderlings lacked. BKT `pKnown` is the durable competence and
 * is NEVER mutated by time; instead we compute, on the fly, how *retrievable* that
 * competence is right now given how long it's been since the skill was practised.
 *
 * Crucially this is decoupled from unlock/mastery gating: a prerequisite stays
 * mastered (and downstream skills stay unlocked) forever once learned — retention
 * decay only governs whether a mastered skill resurfaces for spaced *review*, so a
 * decayed skill is revisited, not re-locked.
 *
 * Step 3 (2026-12-27): this model no longer schedules reviews. The check schedule at 7, 21 and 56 days
 * (`rules/checks.ts`) does, and an old save's mastered skill gets its first check no later than this model
 * would have reviewed it (`legacyReviewDueAt`), so no saved review date is lost. Kept for that conversion.
 *
 * Model: exponential relaxation of pKnown toward the prior (the floor), with a
 * half-life. At one half-life the retrievable estimate is the midpoint between the
 * learned pKnown and the prior; it asymptotes to the prior, never below.
 */

/** Elapsed time after which retrievability falls to the midpoint of (pKnown, prior). */
export const RETENTION_HALF_LIFE_MS = LEGACY_HALF_LIFE_MS; // 14 days, shared with Godot (rules/constants.ts)

/**
 * A mastered skill is due for spaced review once its retrievable estimate drops
 * below this. Set below MASTERY_THRESHOLD (0.95) so review is a gentler bar than
 * mastery — you revisit before you've truly forgotten, which is the whole point
 * of spaced repetition (review at the edge of recall, not after a lapse).
 */
export const REVIEW_THRESHOLD = LEGACY_REVIEW_THRESHOLD; // 0.8, shared with Godot

/** Retrievable estimate of `state.pKnown` after `elapsedMs` since last practice. */
export function retrievability(
  state: BktState,
  elapsedMs: number,
  halfLifeMs = RETENTION_HALF_LIFE_MS,
): number {
  const floor = BKT_DEFAULTS.pInit;
  if (elapsedMs <= 0) return state.pKnown;
  // 0.5^(t / halfLife): one half-life → factor 0.5 → midpoint of (pKnown, floor).
  const factor = Math.pow(0.5, elapsedMs / halfLifeMs);
  return floor + (state.pKnown - floor) * factor;
}

/**
 * True when a skill the learner has mastered has decayed below the review bar and
 * should resurface. Unmastered skills are never "due for review" — they're still
 * being learned through normal selection, not reviewed.
 */
export function isDueForReview(
  state: BktState,
  elapsedMs: number,
  threshold = REVIEW_THRESHOLD,
): boolean {
  if (!isMastered(state, MASTERY_THRESHOLD)) return false;
  return retrievability(state, elapsedMs) < threshold;
}
