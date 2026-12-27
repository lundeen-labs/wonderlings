import type { IDBPDatabase } from "idb";
import type { Grade } from "../core/grade";
import type { CheckRow } from "../core/types";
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

/** The per-subject and per-skill maps a patch adds to rather than replaces (one subject never wipes another). */
const MERGED_MAPS = ["subjectStart", "warmupDone", "lastRoundCount"] as const;

/**
 * Change part of a child's learner row. Inputs: the child's database, the fields to change, the time. Keeps every
 * other field already saved, including ones this build does not know; the per-subject maps (`MERGED_MAPS`) gain
 * the patch's keys and keep the rest. Returns the saved row.
 */
export async function putLearner(db: IDBPDatabase<WonderlingsDB>, patch: Partial<LearnerRow>, now: number = Date.now()): Promise<LearnerRow> {
  const tx = db.transaction("learner", "readwrite");
  const saved: Partial<LearnerRow> = (await tx.store.get(LEARNER_KEY)) ?? {};
  const maps = Object.fromEntries(MERGED_MAPS.filter((k) => patch[k] !== undefined).map((k) => [k, { ...saved[k], ...patch[k] }]));
  const row = { ...DEFAULT_LEARNER, ...saved, ...patch, ...maps, updatedAt: now };
  await tx.store.put(row, LEARNER_KEY);
  await tx.done;
  return row;
}

/** Every level saved for a child (empty by default). */
export function getLevels(db: IDBPDatabase<WonderlingsDB>): Promise<LevelRow[]> {
  return db.getAll("levels");
}

/** Save a child's level for one skill, with its peak when known. Any skill id is accepted. */
export async function putLevel(db: IDBPDatabase<WonderlingsDB>, skill: string, level: string, now: number = Date.now(), peak?: string): Promise<void> {
  await db.put("levels", { skill, level, setAt: now, ...(peak === undefined ? {} : { peak }) });
}

/** Save a whole level row as it is (any field a later build added to it stays). */
export async function putLevelRow(db: IDBPDatabase<WonderlingsDB>, row: LevelRow): Promise<void> {
  await db.put("levels", row);
}

/** Every check row saved for a child (v5; empty before the first session of step 3). */
export function getChecks(db: IDBPDatabase<WonderlingsDB>): Promise<CheckRow[]> {
  return db.getAll("checks");
}

/** Save one skill's check row. */
export async function putCheck(db: IDBPDatabase<WonderlingsDB>, row: CheckRow): Promise<void> {
  await db.put("checks", row);
}
