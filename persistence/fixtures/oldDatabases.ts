import { openDB, type IDBPDatabase } from "idb";
import { upgradeWonderlingsDB, type WonderlingsDB } from "../db";

/**
 * Builders for real old databases, written the way each shipped build wrote them, for the migration tests.
 * The v1 and v2 upgrade bodies are copied from git history (v1: `9a5d928:persistence/db.ts`, v2:
 * `1ca5eea9:persistence/db.ts`), so they keep building the old shapes after the live ladder moves on.
 * v3 is the live ladder stopped at version 3, v4 at version 4. Every database holds an unknown skill id (`future.skill`)
 * that this build does not know, and the v3 one holds a child's name.
 */

/** The skill id no build knows yet: every migration must keep it. */
export const FUTURE_SKILL = "future.skill";

/** v1's upgrade, as shipped in 9a5d928. */
function upgradeV1(db: IDBPDatabase<unknown>, oldVersion: number): void {
  if (oldVersion < 1) {
    db.createObjectStore("mastery", { keyPath: "skill" });
    const facts = db.createObjectStore("facts", { keyPath: "factId" });
    facts.createIndex("byDue", "dueAt");
    db.createObjectStore("settings");
    db.createObjectStore("collection", { keyPath: "id" });
  }
}

/** v2's upgrade, as shipped in 1ca5eea9: v1 plus the attempts log. */
function upgradeV2(db: IDBPDatabase<unknown>, oldVersion: number): void {
  upgradeV1(db, oldVersion);
  if (oldVersion < 2) {
    const attempts = db.createObjectStore("attempts", { autoIncrement: true });
    attempts.createIndex("byTs", "ts");
    attempts.createIndex("bySkill", "skills", { multiEntry: true });
  }
}

/** Rows every version had: mastery (with the unknown skill), facts, a Wonderling and settings. */
async function seedV1Rows(db: IDBPDatabase<unknown>, facts: "sm2" | "dsr"): Promise<void> {
  const tx = db.transaction(["mastery", "facts", "settings", "collection"], "readwrite");
  await tx.objectStore("mastery").put({ skill: "number_sense.count", pKnown: 0.97 });
  await tx.objectStore("mastery").put({ skill: FUTURE_SKILL, pKnown: 0.4 });
  await tx.objectStore("facts").put(
    facts === "sm2"
      ? { factId: "fact:3+4", repetitions: 3, intervalDays: 15, ease: 2.6, dueAt: 999 }
      : { factId: "fact:3+4", stability: 6, difficulty: 4, lastReviewedAt: 100, dueAt: 999, reps: 3 },
  );
  await tx.objectStore("settings").put({ calmMode: true, reducedMotion: false, audio: true }, "appSettings");
  await tx.objectStore("collection").put({ id: "tally", unlockedAt: 1000 });
  await tx.done;
}

/** Build a v1 database (SM-2 facts, no log). Input: the database name. Closes it when done. */
export async function buildDbV1(name: string): Promise<void> {
  const db = await openDB(name, 1, { upgrade: (d, old) => upgradeV1(d, old) });
  await seedV1Rows(db, "sm2");
  db.close();
}

/** Build a v2 database: DSR facts, mastery with lastSeenAt, an attempts log. Closes it when done. */
export async function buildDbV2(name: string): Promise<void> {
  const db = await openDB(name, 2, { upgrade: (d, old) => upgradeV2(d, old) });
  await seedV1Rows(db, "dsr");
  await db.put("mastery", { skill: "fluency.make_ten", pKnown: 0.6, lastSeenAt: 5000 });
  await db.add("attempts", { activityId: "fact:7+6", skills: ["fluency.add_within_20"], correct: false, predicted: 0.5, ts: 111 });
  await db.add("attempts", { activityId: "x:9", skills: [FUTURE_SKILL], correct: true, predicted: 0.8, ts: 222 });
  await db.put("settings", { calmMode: false, reducedMotion: true, audio: false, volume: 0.3, placementDone: true }, "appSettings");
  db.close();
}

/** Build a v3 database: v2 plus the name, its recording, owned rewards and choices. Closes it when done. */
export async function buildDbV3(name: string): Promise<void> {
  const db = await openDB<WonderlingsDB>(name, 3, { upgrade: upgradeWonderlingsDB });
  const raw = db as unknown as IDBPDatabase<unknown>;
  await seedV1Rows(raw, "dsr");
  await db.put("mastery", { skill: "fluency.make_ten", pKnown: 0.6, lastSeenAt: 5000 });
  await db.add("attempts", { activityId: "x:9", skills: [FUTURE_SKILL], correct: true, predicted: 0.8, ts: 222, strategy: "count_on" });
  await db.put("settings", { calmMode: false, reducedMotion: false, audio: true, volume: 0.25, music: false, musicVolume: 0.5, effects: true, effectsVolume: 0.7, placementDone: true, playMotion: true, bypassLocks: false }, "appSettings");
  await db.put("settings", ["prologue"], "storySeen");
  await db.put("settings", true, "nameAsked");
  await db.put("profile", { name: "Mia", updatedAt: 42 }, "child");
  await db.put("nameAudio", { bytes: new Uint8Array([1, 2, 3, 4]).buffer, mime: "audio/webm", durationMs: 900, recordedAt: 43 }, "child");
  await db.put("rewardsOwned", { id: "sticker.first_steps", kind: "sticker", earnedAt: 44 });
  await db.put("choices", "theme.ocean", "theme");
  db.close();
}

/** Build a v4 database: v3 plus a learner row, a level row (with an unknown skill) and the child list. Closes it. */
export async function buildDbV4(name: string): Promise<void> {
  await buildDbV3(name);
  const db = await openDB<WonderlingsDB>(name, 4, { upgrade: upgradeWonderlingsDB });
  await db.put("learner", { gradePicked: "2", readAloud: "auto", heldLands: [], updatedAt: 50 }, "learner");
  await db.put("levels", { skill: FUTURE_SKILL, level: "2.0", setAt: 51 });
  await db.put("children", { id: "child-1", order: 0, dbName: name, createdAt: 52, uid: "u-1" });
  db.close();
}

/** Every store of a database as key/value pairs, to compare before and after an upgrade. */
export async function dumpStores(db: IDBPDatabase<unknown>): Promise<Record<string, { key: unknown; value: unknown }[]>> {
  const out: Record<string, { key: unknown; value: unknown }[]> = {};
  for (const store of [...db.objectStoreNames].sort()) {
    const keys = await db.getAllKeys(store);
    const values = await db.getAll(store);
    out[store] = keys.map((key, i) => ({ key, value: values[i] }));
  }
  return out;
}

/** Open a database at the version it already has, without upgrading it. */
export function openAsIs(name: string): Promise<IDBPDatabase<unknown>> {
  return openDB(name);
}
