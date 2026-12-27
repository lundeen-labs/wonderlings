import type { IDBPDatabase } from "idb";
import type { Grade } from "../core/grade";
import type { WonderlingsDB } from "./db";
import type { GradePick, LearnerRow, LevelRow } from "./learnerTypes";

/**
 * A child's learner row and levels, in that child's own database. The learner row keeps any field a later build
 * adds (it is merged, never cut down); levels accept any skill id, so ids from later builds survive.
 */

/** The single key of the learner row. */
export const LEARNER_KEY = "learner";

/** A child no grown-up has set up yet: grade not asked, read-aloud by grade, no held lands. */
export const DEFAULT_LEARNER: LearnerRow = { gradePicked: null, readAloud: "auto", heldLands: [], updatedAt: 0 };

/** "Not sure" plays as 1st grade (the plan's rule); null stays null (never asked). */
export function playedGrade(pick: GradePick): Grade | null {
  return pick === "not_sure" ? "1" : pick;
}

/** Read a child's learner row, with the defaults for anything missing. Input: the child's database. */
export async function getLearner(db: IDBPDatabase<WonderlingsDB>): Promise<LearnerRow> {
  const row = await db.get("learner", LEARNER_KEY);
  return { ...DEFAULT_LEARNER, ...(row ?? {}) };
}

/**
 * Change part of a child's learner row. Inputs: the child's database, the fields to change, the time. Keeps every
 * other field already saved, including ones this build does not know. Returns the saved row.
 */
export async function putLearner(db: IDBPDatabase<WonderlingsDB>, patch: Partial<LearnerRow>, now: number = Date.now()): Promise<LearnerRow> {
  const tx = db.transaction("learner", "readwrite");
  const saved = (await tx.store.get(LEARNER_KEY)) ?? {};
  const row = { ...DEFAULT_LEARNER, ...saved, ...patch, updatedAt: now };
  await tx.store.put(row, LEARNER_KEY);
  await tx.done;
  return row;
}

/** Every level saved for a child (empty by default). */
export function getLevels(db: IDBPDatabase<WonderlingsDB>): Promise<LevelRow[]> {
  return db.getAll("levels");
}

/** Save a child's level for one skill. Any skill id is accepted. */
export async function putLevel(db: IDBPDatabase<WonderlingsDB>, skill: string, level: string, now: number = Date.now()): Promise<void> {
  await db.put("levels", { skill, level, setAt: now });
}
