/**
 * The level and practice rules for Godot: `godot/data/rules.json` (every constant of `rules/constants.ts` with
 * its tag and reason) and `godot/data/rule_cases.json` (the shared rule cases, `rules/cases.json`, copied as
 * they are). Godot reads them through `godot/scripts/rules/`. Written by `npm run godot:data`; the drift guard
 * is `godot-rules.test.ts`.
 */

import cases from "../rules/cases.json";
import { RULES } from "../rules/constants";

/** Bump when the shape of rules.json changes. */
export const RULES_EXPORT_VERSION = 1;

export function buildRulesExport(): unknown {
  return { version: RULES_EXPORT_VERSION, rules: RULES };
}

export function buildRuleCasesExport(): unknown {
  return cases;
}
