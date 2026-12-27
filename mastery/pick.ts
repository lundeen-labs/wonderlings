/**
 * The suggested place (docs/curriculum/architecture.md §3.3): with every area open, one area at a time is
 * suggested, never required. Each live place gets a score from three parts:
 *
 *   0.5 × fringe   1 when the place has a skill that is ready to learn (readiness ≥ 60%) and not mastered
 *   0.3 × review   the share of the place's skills that are due for spaced review (mastery/retention.ts)
 *   0.2 × variety  1 when the place is not one of the last two the child played
 *
 * The highest score wins; ties go to the earlier place on the path (the scope-and-sequence order of
 * `REGIONS`). Readiness of a skill is the product of its prerequisites' P(known); a prerequisite the
 * child has never practised counts at the BKT prior (20%). Pure: no state, no I/O.
 *
 * Restored from curriculum wave 0 (eaaadd12), where it was "Newton's pick". No animal travels with the
 * child any more (2026-12-10): the suggestion is a soft glow on the place's own station, nobody says it,
 * and the on-ramp offer is spoken by the animal of the place being played (`hintVoiceFor`).
 */

import type { SkillId } from "../core/types"; // the skill id type
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants"; // starting chance a skill is known, and the mastery cut-off
import { prerequisitesOf } from "./dag"; // the prerequisites of a skill

/** Readiness at or above this share means a skill is ready to learn now (architecture §3.3: 0.6). */
export const READY_AT = 0.6;

/** The weights of the three parts of the score, from architecture §3.3 (they add up to 1). */
export const PICK_WEIGHTS = { fringe: 0.5, review: 0.3, variety: 0.2 } as const;

/** One place the pick can choose: its id, the name a grown-up reads, and its skills in teaching order. */
export interface PickPlace {
  id: string; // the place's id
  name: string; // the place's display name
  skills: readonly SkillId[]; // the skills the place teaches
}

/** What the pick reads: the places, P(known) per skill, the skills due for review, the places played last (newest first). */
export interface PickInput {
  places: readonly PickPlace[]; // the places to choose from
  pKnown: Readonly<Record<SkillId, number>>; // chance each skill is known, 0 to 1
  due: ReadonlySet<SkillId>; // skills due for review
  recent: readonly string[]; // ids of recently played places, newest first
  /** The skill labels a grown-up reads in the reason ("making ten"); falls back to the skill id. */
  labelOf?: (skill: SkillId) => string;
}

/** One place's score, with its three parts, so the grown-ups' view can show exactly how it was computed. */
export interface PlaceScore {
  placeId: string; // the id of the place this score is for
  fringe: number; // 0 or 1
  review: number; // 0 to 1: the share of its skills due for review
  variety: number; // 0 or 1
  total: number; // 0.5 × fringe + 0.3 × review + 0.2 × variety
}

/** The pick: the chosen place, the sentence that explains it, and every place's score. */
export interface Pick {
  placeId: string; // the id of the suggested place
  reason: string; // plain-words reason shown to grown-ups
  scores: PlaceScore[]; // every place's score, for the grown-ups' table
}

/** P(known) of a skill: what the child has shown, or the BKT prior when never practised. */
function known(pKnown: Readonly<Record<SkillId, number>>, skill: SkillId): number {
  return pKnown[skill] ?? BKT_DEFAULTS.pInit; // 20% before any practice
}

/** Readiness of a skill: the product of its prerequisites' P(known); 1 for a skill with none. */
export function readiness(skill: SkillId, pKnown: Readonly<Record<SkillId, number>>): number {
  return prerequisitesOf(skill).reduce((r, pre) => r * known(pKnown, pre), 1); // every prerequisite must be known
}

/** True when a skill is mastered (P(known) at or above the mastery threshold, 95%). */
function mastered(pKnown: Readonly<Record<SkillId, number>>, skill: SkillId): boolean {
  return (pKnown[skill] ?? 0) >= MASTERY_THRESHOLD; // only practised skills can be mastered
}

/** The skills of a place that are ready to learn and not mastered yet, in teaching order. */
export function fringeSkills(place: PickPlace, pKnown: Readonly<Record<SkillId, number>>): SkillId[] {
  return place.skills.filter((s) => !mastered(pKnown, s) && readiness(s, pKnown) >= READY_AT); // ready, not done
}

/** How many first-try misses in a row make the place's guide offer an easier place (architecture §3.3, on-ramp step 3). */
export const ONRAMP_MISSES = 3;

/**
 * The on-ramp's offer (architecture §3.3 step 3): after {@link ONRAMP_MISSES} first-try misses in a row in a
 * place, its guide offers (never forces) the earliest place on the path that teaches an unmastered prerequisite
 * of one of this place's skills that are not ready yet. Input: the places, the current place's id, P(known).
 * Returns that place, or null when every skill here is ready (nothing easier to suggest). Changes nothing.
 */
export function onRampPlace(places: readonly PickPlace[], placeId: string, pKnown: Readonly<Record<SkillId, number>>): PickPlace | null {
  const here = places.find((p) => p.id === placeId); // the place the child is in
  if (here === undefined) return null; // an unknown place has no on-ramp
  const notReady = here.skills.filter((s) => !mastered(pKnown, s) && readiness(s, pKnown) < READY_AT); // skills here that are not ready
  const missing = new Set(notReady.flatMap((s) => prerequisitesOf(s)).filter((pre) => !mastered(pKnown, pre))); // their unmastered prerequisites
  return places.find((p) => p.id !== placeId && p.skills.some((s) => missing.has(s))) ?? null; // the earliest place that teaches one
}

/** What the place's guide says when it offers the on-ramp place: a question, never "you are not ready". */
export function onRampLine(placeName: string): string {
  return `Want to try ${placeName} for a bit?`; // architecture §3.3: an offer, the same words for every place
}

/** Score every place (pure). Input: see {@link PickInput}. Returns one score per place, in the places' order. */
export function scorePlaces(input: PickInput): PlaceScore[] {
  const lastTwo = new Set(input.recent.slice(0, 2)); // the places of the last two sessions
  return input.places.map((place) => { // score each place in turn
    const fringe = fringeSkills(place, input.pKnown).length > 0 ? 1 : 0; // something ready to learn here
    const dueHere = place.skills.filter((s) => input.due.has(s)).length; // skills due for review here
    const review = place.skills.length === 0 ? 0 : dueHere / place.skills.length; // as a share of the place's skills
    const variety = lastTwo.has(place.id) ? 0 : 1; // a change of scene
    const total = PICK_WEIGHTS.fringe * fringe + PICK_WEIGHTS.review * review + PICK_WEIGHTS.variety * variety; // the weighted sum
    return { placeId: place.id, fringe, review, variety, total }; // this place's id, its three parts and their weighted total
  });
}

/**
 * Choose the suggested place (pure). Input: see {@link PickInput}. Returns the place with the highest score,
 * the earlier place on the path on a tie, and one plain sentence a grown-up can read about why.
 * Returns null only when there are no places.
 */
export function suggestPlace(input: PickInput): Pick | null {
  const scores = scorePlaces(input); // every place's score
  if (scores.length === 0) return null; // nothing to suggest
  let best = 0; // index of the best place so far
  for (let i = 1; i < scores.length; i++) if (scores[i].total > scores[best].total + 1e-9) best = i; // strictly higher wins; ties keep the earlier place
  const place = input.places[best]; // the chosen place
  const score = scores[best]; // and its score
  const label = input.labelOf ?? ((s: SkillId) => s); // how a skill is named to a grown-up
  const ready = fringeSkills(place, input.pKnown); // what is ready to learn there
  const due = place.skills.filter((s) => input.due.has(s)); // what is due for review there
  let because: string; // the reason, in plain words
  if (score.fringe === 1 && due.length > 0) because = `${label(ready[0])} is ready to learn next, and ${label(due[0])} is due for a review`; // both
  else if (score.fringe === 1) because = `${label(ready[0])} is ready to learn next`; // something new is ready
  else if (due.length > 0) because = `${label(due[0])} is due for a review`; // a review keeps it fresh
  else because = "it is a change from the last places played"; // only variety separates the places
  const percent = Math.round(score.total * 100); // the score as a whole percentage
  return { // the suggestion
    placeId: place.id, // the suggested place
    reason: `${place.name} is suggested next, because ${because}. Score ${percent}% (50% ready to learn, 30% due for review, 20% a change of place).`, // the grown-up sentence
    scores, // every place's score, for the grown-ups' table
  };
}
