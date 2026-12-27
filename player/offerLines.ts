import type { Offer } from "../rules/miss";

/**
 * What the place's animal says when it offers an easier way after misses on two different questions (step 3,
 * design section 3.5): the picture version, then real things, then the skill underneath. Listed for narration in
 * `audio/lines.ts`, so each place's animal gets its clips at the next render (the device voice until then).
 */
export const OFFER_LINES = {
  pictorial: "Want to see it with pictures?",
  concrete: "Want to try it with real things?",
  underneath: "Want to try an easier one first?",
} as const;

/** The line for an offer, or null for none. */
export function offerLine(offer: Offer): string | null {
  if (offer === null) return null;
  if (offer.kind === "underneath") return OFFER_LINES.underneath;
  return offer.level === "pictorial" ? OFFER_LINES.pictorial : OFFER_LINES.concrete;
}

/**
 * What the place's animal says around a practice round (step 3, design section 3.8): the offer, the child's own
 * last count, and the count when the round ends. Only the child's own counts, never anyone else's, no clock.
 */
export const ROUND_LINES = {
  offer: "Want a quick round of facts?",
  last: (n: number) => `Last time you answered ${n}.`,
  count: (n: number) => `You answered ${n}!`,
} as const;
