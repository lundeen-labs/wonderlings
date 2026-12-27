/**
 * Practice rounds (step 3, design section 3.11): facts and words only, only once step one is held, offered and
 * never forced, at most once per skill per session. A round ends after about a minute measured inside (never
 * shown: no clock, bar or countdown) or 15 questions; the child sees only their own count for that round.
 */

import type { SkillId } from "../core/types";
import { R } from "./constants";

/** What a skill practises: facts, words, or anything else (no rounds). */
export type RoundKind = "facts" | "words" | "other";

/** Whether a round may be offered for a skill now. */
export function roundOffered(_skill: SkillId, kind: RoundKind, held: boolean, offeredThisSession: boolean): boolean {
  return kind !== "other" && held && !offeredThisSession;
}

/** Whether a round is over: about a minute inside, or 15 questions. */
export function roundEnds(elapsedMs: number, answered: number): boolean {
  return elapsedMs >= R.ROUND_MAX_MS || answered >= R.ROUND_MAX_QUESTIONS;
}

/**
 * The worked rounds a skill's first question opens with (design section 3.5): NEW_SKILL_WORKED_ROUNDS when the
 * child never met the skill, none when it was met before or is probably known (its check row says "probably").
 */
export function workedRoundsFor(metBefore: boolean, stage: string | null): number {
  return metBefore || stage === "probably" ? 0 : R.NEW_SKILL_WORKED_ROUNDS;
}

/** What the child sees at the end: their own count, nothing else. */
export function roundSummary(count: number): { count: number } {
  return { count };
}
