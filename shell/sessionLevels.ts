import type { IDBPDatabase } from "idb";
import type { ActivityGrade } from "../core/grade";
import type { Activity, SkillId } from "../core/types";
import type { WonderlingsDB } from "../persistence/db";
import { getLearner, getLevels, putLevelRow } from "../persistence/learner";
import type { LevelRow } from "../persistence/learnerTypes";
import { isEndlessId } from "../mastery/ladder";
import { type Counted, type LevelIndex, levelCost, levelIndex, placeTarget } from "../rules/level";
import { type LoggedAnswer, levelRecord, windowFromAttempts } from "../rules/levelRecord";
import { playStart, startLevelForPick } from "../rules/warmup";

/** The levels of one child at one place, live in a session (rules in `rules/level.ts`, design section 3.2). */
export interface LevelBook {
  /** The level the place plays at now, or null before any start is known. */
  target(): LevelIndex | null;
  /** The saved level row of a skill, if any (read-only). */
  row(skill: SkillId): LevelRow | undefined;
  /** The extra choice cost of an item at this place's level (`levelCost`). */
  cost(item: Activity): number;
  /** The grade of the place's activity row an item belongs to, or null when the place has no row for it. */
  gradeOf(item: Activity): ActivityGrade | null;
  /**
   * Count one practice answer on the item's primary skill: the level moves up or down by the rules and is
   * saved with its peak (the shown level, so a drop is never seen). Returns "up" only for a new peak,
   * "regained" for climbing back to a level already reached, "down", or null.
   */
  record(item: Activity, correct: boolean, now: number): Promise<"up" | "regained" | "down" | null>;
}

/** One place's activity rows, as `story/activities` holds them (only the fields the levels read). */
export interface PlaceRow {
  id: string;
  grade: ActivityGrade;
  skill: SkillId;
  covers?: readonly SkillId[];
  buildsOn?: SkillId; // a NEW row's skill underneath
  childThinks: string; // the thinking question's line
  reasons?: readonly string[]; // 2nd-3rd thinking: reasons to pick from (step 5)
  reasonParts?: readonly string[]; // 4th-5th thinking: parts to build the reason from (step 5)
}

/**
 * The subject start of a child: the warm-up's saved start for math, else play from the grade the grown-up
 * picked (one notch easier, as after a warm-up), else null.
 */
function subjectStartOf(learner: { gradePicked: unknown; subjectStart?: Partial<Record<string, string>> }): LevelIndex | null {
  const saved = learner.subjectStart?.math;
  const fromWarmup = saved === undefined ? null : levelIndex(saved);
  if (fromWarmup !== null) return fromWarmup;
  const picked = learner.gradePicked as Parameters<typeof startLevelForPick>[0];
  const start = startLevelForPick(picked ?? null);
  return start === null ? null : playStart(start);
}

/**
 * Open the level book of one place: its rows, the child's saved levels, the subject start and the attempt log
 * as it was at the start of the session (each skill's window since its level last moved is rebuilt from it, so
 * it carries over between visits).
 */
export async function openLevelBook(
  db: IDBPDatabase<WonderlingsDB>,
  placeSkills: readonly SkillId[],
  placeRows: readonly PlaceRow[],
  attempts: readonly LoggedAnswer[] = [],
): Promise<LevelBook> {
  const rows = new Map<string, LevelRow>((await getLevels(db)).map((r) => [r.skill, r]));
  const start = subjectStartOf(await getLearner(db));
  const history = [...attempts]; // the log before this session; this session's answers live in `windows`
  const windows = new Map<SkillId, Counted[]>(); // answers since each skill's level last moved

  const target = () => placeTarget(placeSkills, [...rows.values()], start);

  function gradeOf(item: Activity): ActivityGrade | null {
    const skill = item.skills[0];
    const row = placeRows.find((r) => r.skill === skill || r.covers?.includes(skill));
    return row?.grade ?? null;
  }

  return {
    target,
    gradeOf,
    row: (skill) => rows.get(skill),
    cost: (item) => levelCost(gradeOf(item), target()),
    async record(item, correct, now) {
      const skill = item.skills[0];
      const saved = rows.get(skill);
      const window = windows.get(skill) ?? windowFromAttempts(skill, saved, history, (a) => !isEndlessId(a.activityId));
      const result = levelRecord(skill, saved, target(), window, { item: item.id, right: correct }, now);
      windows.set(skill, result.window);
      if (result.row === null) return null; // no move, no start known yet, or a level this build cannot read (kept as it is)
      rows.set(skill, result.row);
      await putLevelRow(db, result.row);
      if (result.moved === "up") return result.newPeak ? "up" : "regained";
      return result.moved;
    },
  };
}
