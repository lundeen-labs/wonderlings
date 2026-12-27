import type { Activity, Attempt, CpaLevel, SkillId } from "../core/types";
import { prerequisitesOf } from "../mastery/dag";
import { closestActivity, type Closest } from "../rules/closest";
import { cpaStage } from "../rules/cpa";
import { feedsFor } from "../rules/feeds";
import { type Offer, offerOnMiss, underneathSkill } from "../rules/miss";
import type { LevelBook, PlaceRow } from "./sessionLevels";

/**
 * The place's rows as play reads them (step 3, design sections 3.4-3.6): which row an item belongs to, the row
 * closest to the child's level when the place has none at it, the skill underneath a row, the object, picture,
 * number stage inside a skill, and the offer a first-try miss would bring. Pure reads over the session's live
 * state; nothing here writes.
 */
export interface PlaceGuide {
  /** The place's row an item belongs to (its primary skill is the row's skill or one it covers), or null. */
  rowOf(item: Activity): PlaceRow | null;
  /** The playable row closest to the child's level, with how it plays; null with no start known or no rows. */
  closest(): (Closest & { row: PlaceRow }) | null;
  /** The skill underneath an item's row, when this place has questions for it (never another place's animal). */
  underneath(item: Activity): SkillId | null;
  /** The stage to draw an item at: objects, pictures, numbers by first-try rights in its skill since its level moved. */
  cpa(item: Activity, renderable: readonly CpaLevel[]): CpaLevel;
  /** The offer a first-try miss on this item would bring, given the stage on screen now. */
  offerOnMiss(item: Activity, cpaNow: CpaLevel): Offer;
}

/** What the guide reads: the place's pool and rows, the live attempt log and the level book. */
export interface PlaceGuideContext {
  basePool: readonly Activity[];
  placeRows: readonly PlaceRow[];
  attempts: readonly Attempt[];
  levels: LevelBook;
}

/** Whether a row teaches a skill: its own skill or one it covers. */
function rowTeaches(row: PlaceRow, skill: SkillId): boolean {
  return row.skill === skill || (row.covers?.includes(skill) ?? false);
}

/** Build the place guide over a session's live state. */
export function createPlaceGuide(ctx: PlaceGuideContext): PlaceGuide {
  const hasItems = (skill: SkillId) => ctx.basePool.some((c) => c.skills.includes(skill));
  // Rows with questions here: a row the place cannot play yet is never chosen.
  const playable = ctx.placeRows.filter((row) => [row.skill, ...(row.covers ?? [])].some(hasItems));

  function rowOf(item: Activity): PlaceRow | null {
    const skill = item.skills[0];
    return ctx.placeRows.find((row) => rowTeaches(row, skill)) ?? null;
  }

  /** First-try answers on a skill since its level last moved, oldest first (kinds that are range evidence). */
  function sinceLevel(skill: SkillId): { item: string; right: boolean }[] {
    const since = ctx.levels.row(skill)?.setAt ?? Number.NEGATIVE_INFINITY;
    return ctx.attempts
      .filter((a) => a.skills[0] === skill && a.ts > since && feedsFor(a.kind ?? "practice").range)
      .map((a) => ({ item: a.activityId, right: a.correct }));
  }

  function underneath(item: Activity): SkillId | null {
    const row = rowOf(item);
    if (!row) return null;
    const skill = underneathSkill(row, prerequisitesOf, ctx.placeRows);
    return skill !== null && skill !== item.skills[0] && hasItems(skill) ? skill : null;
  }

  return {
    rowOf,
    closest() {
      const target = ctx.levels.target();
      if (target === null) return null;
      const found = closestActivity(playable, target);
      const row = found ? playable.find((r) => r.id === found.rowId) : undefined;
      return found && row ? { ...found, row } : null;
    },
    underneath,
    cpa: (item, renderable) => cpaStage(sinceLevel(item.skills[0]).filter((c) => c.right).length, renderable),
    offerOnMiss: (item, cpaNow) => offerOnMiss(sinceLevel(item.skills[0]), item.id, cpaNow, underneath(item)),
  };
}

/** Whether an item belongs to a row (used to keep practice on the closest row). */
export function inRow(item: Activity, row: PlaceRow): boolean {
  return item.skills.some((s) => rowTeaches(row, s));
}
