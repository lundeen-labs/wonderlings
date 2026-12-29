/**
 * Non-revocable Little Star progress tracking across every live skill in `SKILL_DAG`
 * (Math, Reading, Science; Pre-K through Grade 5).
 *
 * A Little Star is earned deterministically when its skill crosses the mastery threshold
 * and is kept permanently as a high-water mark: later review slips never revoke a star,
 * Wonderling, or sticker.
 */

import type { GradeLevel, SkillId } from "../core/types";
import { SKILL_DAG, type SkillSubject } from "../mastery/dag";
import { masteredSet, type MasteryState } from "../mastery/select";
import { LANDS, livePlaces } from "../story/lands";
import { WONDERLINGS, wonderlingForSkill } from "./catalog";

export interface LittleStar {
  /** Stable star id matching the skill id. */
  id: SkillId;
  skill: SkillId;
  label: string;
  grade: GradeLevel;
  subject: SkillSubject;
  landId: string;
  placeId: string;
  /** Corresponding persistent sticker id inside `rewardsOwned` (`rewardCatalog.ts`). */
  rewardId: string;
}

/** Build the ordered index mapping each skill to its home land and live place. */
function buildStarIndex(): LittleStar[] {
  const seen = new Set<SkillId>();
  const stars: LittleStar[] = [];
  for (const land of LANDS) {
    for (const place of livePlaces(land)) {
      for (const skill of place.skills) {
        if (seen.has(skill)) continue;
        const node = SKILL_DAG[skill];
        if (!node) continue;
        seen.add(skill);
        const wonderling = wonderlingForSkill(skill);
        stars.push({
          id: skill,
          skill,
          label: node.label,
          grade: node.grade ?? place.grade,
          subject: node.subject ?? "math",
          landId: land.id,
          placeId: place.id,
          rewardId: `sticker.skill.${wonderling?.id ?? skill}`,
        });
      }
    }
  }
  // Ensure every remaining node in SKILL_DAG is represented even if detached from a place.
  for (const [skill, node] of Object.entries(SKILL_DAG)) {
    if (seen.has(skill)) continue;
    seen.add(skill);
    const wonderling = wonderlingForSkill(skill);
    stars.push({
      id: skill,
      skill,
      label: node.label,
      grade: node.grade ?? "K",
      subject: node.subject ?? "math",
      landId: "jungle",
      placeId: wonderling?.region ?? "number_meadow",
      rewardId: `sticker.skill.${wonderling?.id ?? skill}`,
    });
  }
  return stars;
}

/** Every Little Star across all 14 lands and all nodes in `SKILL_DAG`. */
export const LITTLE_STARS: readonly LittleStar[] = buildStarIndex();

const STAR_BY_SKILL: ReadonlyMap<SkillId, LittleStar> = new Map(LITTLE_STARS.map((s) => [s.skill, s]));
const SKILL_BY_REWARD_ID: ReadonlyMap<string, SkillId> = new Map(LITTLE_STARS.map((s) => [s.rewardId, s.skill]));

/** Whether a skill has a home Little Star record inside `SKILL_DAG`. */
export function isStarHome(skill: SkillId): boolean {
  return STAR_BY_SKILL.has(skill);
}

/** Plain-language label for a skill's Little Star. */
export function starLabel(skill: SkillId): string {
  return STAR_BY_SKILL.get(skill)?.label ?? SKILL_DAG[skill]?.label ?? skill;
}

/** Persistent `rewardsOwned` sticker id matching a skill's Little Star. */
export function starRewardId(skill: SkillId): string {
  const star = STAR_BY_SKILL.get(skill);
  if (star) return star.rewardId;
  const wonderling = wonderlingForSkill(skill);
  return `sticker.skill.${wonderling?.id ?? skill}`;
}

/**
 * Reconstruct the permanent high-water set of earned skills from both the legacy
 * Jungle `collection` store (8 Wonderlings) and `rewardsOwned` (all 117+ skill stickers).
 */
export function earnedSkillsFromOwnership(
  ownedCollectionIds: ReadonlySet<string>,
  ownedRewardIds: ReadonlySet<string>,
): Set<SkillId> {
  const earned = new Set<SkillId>();
  for (const w of WONDERLINGS) {
    if (ownedCollectionIds.has(w.id) || ownedRewardIds.has(w.id)) {
      earned.add(w.skill);
    }
  }
  for (const rewardId of ownedRewardIds) {
    const skill = SKILL_BY_REWARD_ID.get(rewardId);
    if (skill) earned.add(skill);
  }
  return earned;
}

/**
 * Non-revocable Little Star high-water set: union of skills currently at or above the
 * mastery bar and skills already earned earlier (a review slip never removes a star).
 */
export function earnedLittleStars(
  mastery: MasteryState,
  persistedSkills: ReadonlySet<SkillId>,
): Set<SkillId> {
  const out = new Set<SkillId>(persistedSkills);
  for (const skill of masteredSet(mastery)) {
    if (isStarHome(skill)) out.add(skill);
  }
  return out;
}
