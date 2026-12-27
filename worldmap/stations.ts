/**
 * The Jungle map's stations and the rules about them, apart from the map's drawing: which places
 * stand on the map (its four regions and the newer live places), whether a place is playable, what
 * a locked place waits on, and where the map starts. Pure, no React.
 */

import type { SkillId } from "../core/types";
import { JUNGLE_IDS, type JungleId } from "../game/characters/types"; // a place's guide is a jungle companion
import { type BktState, isMastered } from "../mastery/bkt";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { type MasteryState, masteredSet } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { landById, livePlaces } from "../story/lands"; // the Jungle's places beyond its four regions (Jaguar Rocks, Toucan Treetops, Hammock Hollow)

/**
 * Is a region playable? Mirrors the item selector exactly: an item is offered only
 * when ALL its skills are unlocked, so a region is open when at least one of its
 * skills is unlocked (or the grown-up bypass is on). A locked region used to look
 * tappable and open a dead-end "nothing to practice" page.
 */
export function regionUnlocked(skills: SkillId[], mastery: MasteryState, bypassLocks = false): boolean {
  if (bypassLocks) return true;
  const mastered = masteredSet(mastery);
  return skills.some((s) => isUnlocked(s, mastered));
}

/** The region a locked region is waiting on (the home of its first unmet prerequisite). */
export function blockingRegion(skills: SkillId[], mastery: MasteryState): string | null {
  const mastered = masteredSet(mastery);
  for (const s of skills) {
    for (const pre of prerequisitesOf(s)) {
      if (mastered.has(pre)) continue;
      const home = REGIONS.find((r) => r.skills.includes(pre));
      if (home) return home.name;
    }
  }
  return null;
}

/** Count region skills the learner has mastered. */
function regionProgress(mastery: MasteryState, skills: SkillId[]): number {
  return skills.reduce((count, skill) => {
    const state: BktState | undefined = mastery[skill];
    return state && isMastered(state) ? count + 1 : count;
  }, 0);
}

/**
 * The Jungle's live places that are not one of its four regions (Jaguar Rocks, Toucan Treetops, Hammock Hollow),
 * as stations: each stands on the map once its layouts give it a stage (`journey.ts`), with its story guide hosting.
 */
export const EXTRA_STATIONS: Region[] = (() => {
  const jungle = landById("jungle");
  if (!jungle) return [];
  const regionIds = new Set(REGIONS.map((r) => r.id));
  const isJungleGuide = (id: string): id is JungleId => (JUNGLE_IDS as readonly string[]).includes(id);
  return livePlaces(jungle).flatMap((p) => {
    const guide = p.guide.cast;
    return regionIds.has(p.id) || !isJungleGuide(guide) ? [] : [{ id: p.id, name: p.name, skills: p.skills, guide }];
  });
})();

/**
 * The station the map starts on (the one a keyboard player lands on first): the first open station that is
 * not finished yet, where the child will most likely play, or the first station.
 */
export function startStation(mastery: MasteryState, bypassLocks = false): string {
  const next = REGIONS.find(
    (r) => regionUnlocked(r.skills, mastery, bypassLocks) && regionProgress(mastery, r.skills) < r.skills.length,
  );
  return (next ?? REGIONS[0]).id;
}

/** Every station the Jungle map can show, in path order: its four regions, then its newer live places. */
export const JUNGLE_STATIONS: readonly Region[] = [...REGIONS, ...EXTRA_STATIONS];
