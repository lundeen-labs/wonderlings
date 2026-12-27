/**
 * An animal with nothing at the child's level (step 3, design section 3.4): play the place's row closest to the
 * target grade, the easier row on a tie. A row below the target plays as review (its harder half), a row above
 * as new (worked rounds first, its easier half). Extras are offered like any row and never required.
 */

import { GRADE_RANK, type ActivityGrade } from "../core/grade";
import { gradeOfLevel, type LevelIndex } from "./level";

/** The row chosen and how it plays. */
export interface Closest {
  rowId: string;
  mode: "level" | "review" | "new";
}

/** The row closest to `target` among a place's rows, or null when the place has none. */
export function closestActivity(rows: readonly { id: string; grade: ActivityGrade }[], target: LevelIndex): Closest | null {
  const want = GRADE_RANK[gradeOfLevel(target)];
  let best: { id: string; rank: number } | null = null;
  for (const row of rows) {
    const rank = GRADE_RANK[row.grade];
    const d = Math.abs(rank - want);
    const bestD = best === null ? Infinity : Math.abs(best.rank - want);
    if (d < bestD || (d === bestD && best !== null && rank < best.rank)) best = { id: row.id, rank };
  }
  if (best === null) return null;
  const mode = best.rank === want ? "level" : best.rank < want ? "review" : "new";
  return { rowId: best.id, mode };
}
