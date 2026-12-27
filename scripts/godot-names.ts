/**
 * The child's-name rules for the Godot build: the longest name, the blocked words, and shared cases (a typed name
 * and what the web's `checkName` makes of it). `npm run godot:data` writes it to `godot/data/names.json`;
 * `godot/scripts/core/child_name.gd` reads the rules and `godot/test/test_child_names.gd` runs every case through
 * Godot's check, so both engines accept and refuse the same names. `scripts/godot-names.test.ts` fails when the
 * committed file goes stale.
 *
 * Pure: no filesystem access, so the export script and the drift guard share one builder.
 */

import { BLOCKED_WORDS, checkName, NAME_MAX_LENGTH, NAME_PROBLEM_TEXT } from "../profile/profile";

/** Typed names covering every rule: cleaned, too long, other characters, no letters, blocked, other alphabets. */
const CASE_INPUTS: readonly string[] = [
  "Mia",
  "  Mia   Rose  ",
  "",
  "   ",
  "Abcdefghijklmnopqrst",
  "Abcdefghijklmnopqrstu",
  "José",
  "Zoë-Lee",
  "O'Neil",
  "D’Arcy",
  "Mia2",
  "Mia!",
  "--",
  "' '",
  "Shit",
  "Ma-shit",
  "Mishit",
  "Ольга",
  "美玲",
];

export interface NamesExport {
  version: 1;
  max_length: number;
  blocked_words: readonly string[];
  /** The sentence shown for each refusal, by problem. */
  problem_text: Record<string, string>;
  /** Each typed name with the web's verdict: the cleaned name, or the problem. */
  cases: { raw: string; ok: boolean; name?: string; problem?: string }[];
}

/** The rules and cases described above. */
export function buildNamesExport(): NamesExport {
  return {
    version: 1,
    max_length: NAME_MAX_LENGTH,
    blocked_words: BLOCKED_WORDS,
    problem_text: { ...NAME_PROBLEM_TEXT },
    cases: CASE_INPUTS.map((raw) => {
      const check = checkName(raw);
      return check.ok ? { raw, ok: true, name: check.name } : { raw, ok: false, problem: check.problem };
    }),
  };
}
