/**
 * The endless slots: one per kind of board in each place that serves items today, read off the served pool
 * (`CONTENT`) instead of a hand-written table, so a new place or board joins endless play by itself.
 *
 * A slot is a place and a kind (`<placeId>/<kind>`, the key stored in endless ids, `mastery/ladder.ts`).
 * Its templates are that place's own items of that kind, easiest first, so a tier of the ladder reads as
 * a band of them: tier 1 the smallest numbers, `MAX_ENDLESS_TIER` the largest the place teaches. Endless
 * play never leaves the range a place's items already cover (its standards), it only moves through it.
 */

import type { Activity } from "../core/types";
import { regionOf } from "../game/guides"; // the Jungle region of an item with no place
import { MAX_ENDLESS_TIER } from "../mastery/ladder";
import { CONTENT } from "./index";

/** One endless slot: a kind of board in one place, with that place's items of the kind, easiest first. */
export interface EndlessSlot {
  /** `<placeId>/<kind>`, stored inside endless ids. */
  slotKey: string;
  /** The Jungle region or the open place the slot plays in. */
  placeId: string;
  /** The kind of board (`kindSlug`). */
  kind: string;
  /** The place's served items of this kind, smallest numbers first. */
  templates: readonly Activity[];
}

/** Where an item is played: its own place, else its Jungle region (the guide, board and copy follow from it). */
export function homeOf(item: Activity): string {
  return item.place ?? regionOf(item);
}

/**
 * The kind of board an item is, finer than its type where the type plays more than one game: a teen
 * ten-frame or a chain of monkeys, a hop on or back, a seesaw to load, to judge or with a box inside a pan.
 * Input: an item. Returns a slug of lower-case letters and underscores (it sits inside endless ids).
 */
export function kindSlug(item: Activity): string {
  switch (item.type) {
    case "ten_frame_build":
      return item.frames === 2 ? "teen_frame" : item.layout === "chain" ? "chain" : "frame";
    case "number_line_jump":
      return (item.step ?? item.target - item.start) < 0 ? "hop_back" : "hop_on";
    case "make_ten":
      return "make_ten";
    case "base_ten_compose":
      return "base_ten";
    case "balance_equation":
      return item.missing === "neither" ? "true_false" : item.unknown !== undefined ? "box_inside" : "load_pan";
    case "compare_quantity":
      return "compare";
    case "fact_recall":
      return item.fact[1] === "+" ? "add_fact" : "take_fact";
    case "number_path":
      return item.step === 10 ? "path_tens" : "path_ones";
    case "bar_model":
      return `bar_${item.action}_${item.unknown}`;
    case "add_three":
      return "add_three";
    case "pattern_strip":
      return `pattern_${item.mode}`;
    case "sort_bins":
      return `sort_${item.mode}`;
    case "number_bond":
      return `bond_${item.missing}`;
    case "quick_look":
      return `look_${item.arrangement}`;
    default: {
      const _exhaustive: never = item;
      return _exhaustive;
    }
  }
}

/** Every number an item holds, at any depth (the id, audio key and tags are words, so they are skipped). */
function numbersIn(value: unknown, out: number[]): number[] {
  if (typeof value === "number") out.push(Math.abs(value));
  else if (Array.isArray(value)) for (const v of value) numbersIn(v, out);
  else if (value !== null && typeof value === "object") for (const v of Object.values(value)) numbersIn(v, out);
  return out;
}

/**
 * How big an item's numbers are: the largest number it holds, and for a board of pieces (patterns, sorts)
 * how many pieces it shows. Input: an item. Returns a size; bigger is harder. Pure.
 */
export function magnitude(item: Activity): number {
  const { id: _id, promptAudio: _audio, misconceptionTags: _tags, skills: _skills, ...shape } = item;
  if (item.type === "pattern_strip") return item.shown.length + item.answer.length;
  if (item.type === "sort_bins") return item.items.length + item.bins.length;
  return Math.max(0, ...numbersIn(shape, []));
}

/** The slots read off the served pool, in pool order of first appearance. Input: the items. */
export function slotsFrom(items: readonly Activity[]): EndlessSlot[] {
  const byKey = new Map<string, Activity[]>();
  for (const item of items) {
    const key = `${homeOf(item)}/${kindSlug(item)}`;
    const list = byKey.get(key);
    if (list) list.push(item);
    else byKey.set(key, [item]);
  }
  return [...byKey].map(([slotKey, list]) => {
    const slash = slotKey.indexOf("/");
    const templates = [...list].sort((a, b) => magnitude(a) - magnitude(b) || a.id.localeCompare(b.id));
    return { slotKey, placeId: slotKey.slice(0, slash), kind: slotKey.slice(slash + 1), templates };
  });
}

/** Every endless slot of the served pool. */
export const ENDLESS_SLOTS: readonly EndlessSlot[] = slotsFrom(CONTENT);

/** A place's endless slots (empty for a place with no served items). Input: a Jungle region or place id. */
export function slotsFor(placeId: string): readonly EndlessSlot[] {
  return ENDLESS_SLOTS.filter((slot) => slot.placeId === placeId);
}

/** The slot with this key, if any. */
export function slotByKey(slotKey: string): EndlessSlot | undefined {
  return ENDLESS_SLOTS.find((slot) => slot.slotKey === slotKey);
}

/**
 * The templates a tier draws from: the tier's share of the slot's items, easiest first, widened to at
 * least three when the slot has them so a tier always offers a choice. Inputs: the slot and a tier
 * (1..MAX_ENDLESS_TIER). Returns a non-empty run of templates. Pure.
 */
export function templatesAtTier(slot: EndlessSlot, tier: number): readonly Activity[] {
  const n = slot.templates.length;
  const t = Math.max(1, Math.min(MAX_ENDLESS_TIER, Math.round(tier)));
  let lo = Math.floor(((t - 1) * n) / MAX_ENDLESS_TIER);
  let hi = Math.max(lo + 1, Math.ceil((t * n) / MAX_ENDLESS_TIER));
  const want = Math.min(n, 3);
  while (hi - lo < want) {
    if (lo > 0) lo -= 1;
    if (hi - lo < want && hi < n) hi += 1;
  }
  return slot.templates.slice(lo, hi);
}
