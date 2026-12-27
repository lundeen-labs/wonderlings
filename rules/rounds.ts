/**
 * Practice rounds (step 3, design section 3.11): facts and words only, only once step one is held, offered and
 * never forced, at most once per skill per session. A round ends after about a minute measured inside (never
 * shown: no clock, bar or countdown) or 15 questions; the child sees only their own count for that round.
 */

import type { SkillId } from "../core/types";
import { R } from "./constants";
import { NO_MIX_GROUPS } from "./lookAlikes";

/** What a skill practises: facts, words, or anything else (no rounds). */
export type RoundKind = "facts" | "words" | "other";

/** Whether a round may be offered for a skill now. */
export function roundOffered(_skill: SkillId, kind: RoundKind, held: boolean, offeredThisSession: boolean): boolean {
  return kind !== "other" && held && !offeredThisSession;
}

/** The kind of question a facts round asks: the number-fact pad. */
export const FACT_TYPE = "fact_recall";

/**
 * What a skill practises, from the kinds of question it has: facts when more than half are number-fact questions
 * (the fact pad; a round then asks only those), words when it is one of the word skills, else other.
 */
export function roundKindFor(skill: SkillId, itemTypes: readonly string[]): RoundKind {
  const facts = itemTypes.filter((t) => t === FACT_TYPE).length;
  if (itemTypes.length > 0 && facts / itemTypes.length > R.ROUND_FACT_SHARE) return "facts";
  return NO_MIX_GROUPS.words.includes(skill) ? "words" : "other";
}

/** Whether a round may be offered now: `roundOffered`, and only after ROUND_OFFER_AFTER questions of the visit. */
export function roundOfferNow(servedThisVisit: number, kind: RoundKind, held: boolean, offeredThisSession: boolean): boolean {
  return servedThisVisit >= R.ROUND_OFFER_AFTER && roundOffered("", kind, held, offeredThisSession);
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
