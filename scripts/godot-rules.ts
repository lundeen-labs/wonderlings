/**
 * The level and practice rules for Godot: `godot/data/rules.json` (every constant of `rules/constants.ts` with
 * its tag and reason) and `godot/data/rule_cases.json` (the shared rule cases, `rules/cases.json`, copied as
 * they are). Godot reads them through `godot/scripts/rules/`. Written by `npm run godot:data`; the drift guard
 * is `godot-rules.test.ts`. The same script writes `story/activities/placeRows.json`, the slim per-place rows the
 * web session reads for levels and thinking lines (grade, skill, covered skills, "child thinks" line), so the
 * full curriculum table never has to be fetched to play. `godot/data/warmup.json` holds the math warm-up's
 * questions by level and its score-free thank-yous (`placement/placement.ts`), so Godot's warm-up asks the same.
 */

import cases from "../rules/cases.json";
import { RULES } from "../rules/constants";
import { WARMUP_ACKS, WARMUP_ITEMS } from "../placement/placement";
import { levelText } from "../rules/level";
import { ACTIVITIES } from "../story/activities/index";

/** Bump when the shape of rules.json changes. */
export const RULES_EXPORT_VERSION = 1;

export function buildRulesExport(): unknown {
  return { version: RULES_EXPORT_VERSION, rules: RULES };
}

export function buildRuleCasesExport(): unknown {
  return cases;
}

/** Bump when the shape of warmup.json changes. */
export const WARMUP_EXPORT_VERSION = 1;

/** The warm-up's questions by level text ("K.0": [item ids]) and its thank-yous, the same words after a right or wrong answer. */
export function buildWarmupExport(): unknown {
  const items = Object.fromEntries(Object.entries(WARMUP_ITEMS).map(([level, ids]) => [levelText(Number(level)), [...ids]]));
  return { version: WARMUP_EXPORT_VERSION, items, acks: [...WARMUP_ACKS] };
}

/** One place's rows as the web session reads them (`shell/sessionLevels.ts` PlaceRow), in table order. */
export function buildPlaceRowsExport(): Record<string, { grade: string; skill: string; covers?: string[]; childThinks: string }[]> {
  const out: Record<string, { grade: string; skill: string; covers?: string[]; childThinks: string }[]> = {};
  for (const r of ACTIVITIES) {
    out[r.place] ??= [];
    out[r.place].push({ grade: r.grade, skill: r.skill, ...(r.covers?.length ? { covers: [...r.covers] } : {}), childThinks: r.childThinks });
  }
  return out;
}
