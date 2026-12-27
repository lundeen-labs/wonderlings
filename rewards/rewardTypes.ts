/**
 * The shapes of the rewards engine (expansion plan §4 "Rewards and records"): what kinds of reward
 * exist, how one is earned, and how its picture is found. Types and constant lists only; no logic
 * and no state.
 *
 * Every earning rule is deterministic: it reads skill mastery and nothing else, so the same
 * progress always gives the same rewards on every device. There is deliberately no rule type for
 * chance, time, streaks, currency or a shop (`noVariableRatio.test.ts` holds this line).
 */

import type { SkillId } from "../core/types"; // skill ids are the keys of the mastery DAG

/** The four sorts of reward, the same strings the `rewardsOwned` store saves in its `kind` field. */
export type RewardKind = "sticker" | "character" | "background" | "theme"; // sticker book, corner buddy, scenery, colour set

/** Every reward kind, in the order the "My Jungle" tabs show them. */
export const REWARD_KINDS: readonly RewardKind[] = ["sticker", "character", "background", "theme"]; // one tab per kind

/**
 * How an item is earned. Each variant is a pure test on the set of mastered skills:
 * - `alwaysOwned`: given from the start and never locked (the default, calm and high-contrast themes,
 *   the default background), because accessibility and a starting choice are never rewards;
 * - `skillMastered`: that one skill is mastered;
 * - `placeHelped`: every skill of that place (`story/lands.ts`) is mastered;
 * - `landHelped`: every skill of every live place in that land is mastered;
 * - `skillsMasteredCount`: at least `count` skills are mastered in total (cumulative, never resets).
 */
export type EarnRule =
  | { type: "alwaysOwned" } // owned from the first launch
  | { type: "skillMastered"; skill: SkillId } // one skill mastered
  | { type: "placeHelped"; place: string } // every skill of one place mastered
  | { type: "landHelped"; land: string } // every skill of every live place of one land mastered
  | { type: "skillsMasteredCount"; count: number }; // this many skills mastered in total

/** The name of each earning rule variant. */
export type EarnRuleType = EarnRule["type"]; // the discriminant strings of the union above

/**
 * Every earning rule type there is, listed once. The `satisfies` check fails the build if a rule
 * variant is added to `EarnRule` without being listed here, so tests that walk this list see them all.
 */
export const EARN_RULE_TYPES = ["alwaysOwned", "skillMastered", "placeHelped", "landHelped", "skillsMasteredCount"] as const satisfies readonly EarnRuleType[]; // the full list of rule types

/** Compile-time proof that `EARN_RULE_TYPES` names every variant: this type is `never` only when none is missing. */
type MissingRuleType = Exclude<EarnRuleType, (typeof EARN_RULE_TYPES)[number]>; // rule types not in the list
/** Fails to compile if `MissingRuleType` is anything but `never`. */
export const EARN_RULE_TYPES_COMPLETE: [MissingRuleType] extends [never] ? true : never = true; // true only when the list is complete

/** Where an item's picture comes from: an animal's sprite frame, a painted jungle scene or a land's painted map, all already shipped. */
export type ArtSource = "character-sprite" | "jungle-scene" | "land-painting"; // `public/sprites/<animal>/`, `public/sprites/jungle/` or `public/sprites/lands/<land>/`

/**
 * An item's picture: a file the app already ships under `public/`, so no reward points at art that
 * does not exist (`rewardCatalog.test.ts` checks every file on disk).
 */
export interface ArtRef {
  source: ArtSource; // which family of shipped art the file belongs to
  file: string; // the path inside `public/`, e.g. "sprites/jungle/grove_01.webp"
}

/** One thing a child can own. */
export interface RewardItem {
  id: string; // stable catalogue id, saved as the key of the `rewardsOwned` store
  kind: RewardKind; // which tab it lives in
  name: string; // what the child reads and hears ("Making ten sticker")
  rule: EarnRule; // how it is earned, as data the engine evaluates
  ruleText: string; // the same rule in plain words for a grown-up ("Earned by mastering making ten")
  art: ArtRef; // the picture shown on its card
}
