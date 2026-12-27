/**
 * Strategy evidence (docs/curriculum/architecture.md §1.2 move 4 and §5.1 item 3): score the strategy, not
 * only the answer. A renderer may derive a strategy tag from the child's moves ("started on the bigger
 * number", "counted every piece"); the session then feeds mastery like this:
 *
 *   - A content skill (count, add within 20) always gains evidence from correctness alone.
 *   - A strategy skill (count on, make ten, doubles) gains a right answer's evidence ONLY when the strategy
 *     used is one of its efficient strategies. A right answer by an inefficient route updates nothing for it
 *     (it is not evidence either way); a wrong answer still counts as a miss.
 *   - With no tag at all (every kind that does not derive one), every skill is updated exactly as before.
 *
 * The rule is written here, in one table, so the grown-up area can show it. COPPA: the record holds a tag,
 * never a recording of the child's moves.
 *
 * Restored from curriculum wave 0 (eaaadd12). No board derives a tag yet, so every answer still updates
 * every skill as before; the table lists only live skills (counting on and doubles join it with their
 * own skills, which are charted, not live).
 */

import type { SkillId } from "../core/types"; // the skill id type

/** The efficient strategy tags of each strategy skill. A skill not listed is a content skill. */
export const EFFICIENT: Readonly<Record<SkillId, readonly string[]>> = {
  "fluency.make_ten": ["made-ten-first"], // #37: fill the ten first, then add the rest
};

/** How one answer updates one skill: with a right or a wrong observation, or not at all. */
export type Evidence = { skill: SkillId; correct: boolean } | { skill: SkillId; skip: true };

/**
 * The evidence one answer gives each of an item's skills. Input: the item's skills, whether the answer was
 * right on the first try, and the strategy tag when the renderer derived one. Returns one entry per skill,
 * in the item's order. Pure.
 */
export function evidenceFor(skills: readonly SkillId[], correct: boolean, strategy?: string): Evidence[] {
  return skills.map((skill): Evidence => { // turn each skill into one evidence entry
    const efficient = EFFICIENT[skill]; // the skill's efficient strategies, if it is a strategy skill
    if (efficient === undefined || strategy === undefined || !correct) return { skill, correct }; // content skill, untagged, or a miss: as before
    return efficient.includes(strategy) ? { skill, correct: true } : { skill, skip: true }; // right by the efficient route counts; otherwise no evidence
  });
}
