/**
 * Endless adaptive play past mastery (restored from curriculum wave acf9defc, rewritten onto the boards
 * and places that exist now). When a place's skills are all mastered, the session stops dead-ending on its
 * finished items and serves endless items: the place's own kinds of board in turn, at the tier the hidden
 * staircase in `mastery/ladder.ts` has settled on (about 80% first-try success), never the same item twice
 * in a row.
 *
 * An endless item is one of the place's served items (`content/endlessSlots.ts`), at the band of numbers
 * its tier asks for, in one of its faces (`content/endlessVary.ts`), drawn at the tier's picture level
 * where the board has one (`cpaForTier`: concrete, then pictorial, then the number sentence). Its id is
 * `endless:<place>/<kind>:t<tier>:<template id>~<face>@<c|p|a>`; the template id keeps the place's own item
 * findable, and no shipped save holds an endless id from before this module.
 *
 * Every endless item passes the same checks as the served pool (`validateContent`: schema, answer key,
 * misconception closure, hint coverage) before it is served; one that fails is served as written instead.
 */

import { ENDLESS_DEFAULTS } from "../core/constants";
import type { Activity, CpaLevel } from "../core/types";
import { eloTierNudge, type EloModel } from "../mastery/calibration";
import { clampTier, cpaForTier, formatEndlessId, type LadderState, parseEndlessId } from "../mastery/ladder";
import { isSpatialActivity } from "../manipulatives/abstractSentence"; // the boards with a picture level per tier
import { facesOf } from "./endlessVary";
import { type EndlessSlot, homeOf, kindSlug, slotByKey, slotsFor, templatesAtTier } from "./endlessSlots";
import { validateContent } from "./index";

/** A whole number in `0..n-1` from a random source in `[0, 1)`. */
function pickIndex(n: number, rand: () => number): number {
  return Math.min(n - 1, Math.floor(rand() * n));
}

/** The picture level an item is drawn at on a tier: the tier's own on a board that has levels, else as written. */
function cpaAt(item: Activity, tier: number): CpaLevel {
  return isSpatialActivity(item) ? cpaForTier(tier) : item.cpa;
}

/** An endless signature without its picture level, so the same item drawn another way still counts as a repeat. */
function sigCore(signature: string): string {
  const at = signature.lastIndexOf("@");
  return at < 0 ? signature : signature.slice(0, at);
}

/** Whether an item passes every check the served pool passes. */
function isValid(item: Activity): boolean {
  try {
    validateContent([item]);
    return true;
  } catch {
    return false;
  }
}

/**
 * An endless item of a slot at a tier: a template from the tier's band, in one of its faces, at the tier's
 * picture level. Inputs: the slot, the tier, a random source, and template signatures to avoid when another
 * is free. Returns a valid item with its endless id.
 */
export function buildEndless(slot: EndlessSlot, tier: number, rand: () => number, avoid: ReadonlySet<string> = new Set()): Activity {
  const t = clampTier(tier);
  const band = templatesAtTier(slot, t);
  const faces = band.flatMap((template) => facesOf(template).map((face) => ({ template, face })));
  const fresh = faces.filter(({ template, face }) => !avoid.has(`${template.id}~${face.tag}`));
  const pool = fresh.length > 0 ? fresh : faces;
  const { template, face } = pool[pickIndex(pool.length, rand)];
  const cpa = cpaAt(face.item, t);
  const signature = `${template.id}~${face.tag}@${cpa[0]}`;
  const item: Activity = { ...face.item, cpa, id: formatEndlessId(slot.slotKey, t, signature), promptAudio: `endless.${slot.slotKey}.${template.id}` };
  if (isValid(item)) return item;
  const plain = `${template.id}~as@${template.cpa[0]}`; // the face or picture level did not hold: the item as written
  return { ...template, id: formatEndlessId(slot.slotKey, t, plain), promptAudio: `endless.${slot.slotKey}.${template.id}` };
}

/** The slot an item was drawn from: by its endless id, else by its place and kind. */
export function slotForItem(item: Activity): EndlessSlot | undefined {
  const parsed = parseEndlessId(item.id);
  return slotByKey(parsed === null ? `${homeOf(item)}/${kindSlug(item)}` : parsed.slotKey);
}

/**
 * The next endless item for a place: a slot not among the last few played (every kind gets its turn), at
 * the ladder's tier nudged by the slot's measured difficulty (`eloTierNudge`), avoiding the recent items.
 * Inputs: the ladder state, the Elo model (optional) and a random source. Returns null for a place with no
 * served items.
 */
export function generateEndlessActivity(ladder: LadderState, elo?: EloModel, rand: () => number = Math.random): Activity | null {
  const slots = slotsFor(ladder.regionId);
  if (slots.length === 0) return null;
  const avoidCount = Math.min(slots.length - 1, 3);
  const recentSlots = new Set(ladder.recentSlots.slice(-avoidCount));
  const open = slots.filter((s) => !recentSlots.has(s.slotKey));
  const pool = open.length > 0 ? open : slots;
  const slot = pool[pickIndex(pool.length, rand)];
  const nudge = elo ? eloTierNudge(elo, slot.slotKey, ladder.effectiveTier) : 0;
  const tier = clampTier(ladder.effectiveTier + nudge);
  const avoid = new Set(ladder.recentSigs.slice(-ENDLESS_DEFAULTS.recentWindow).map(sigCore));
  return buildEndless(slot, tier, rand, avoid);
}
