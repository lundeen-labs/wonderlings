import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from "idb";
import type { SkillId, Attempt, CheckRow } from "../core/types";
import type { BktState } from "../mastery/bkt";
import type { FactState } from "../mastery/facts";
import type { ChildRow, LearnerRow, LevelRow } from "./learnerTypes";

/** A persisted mastery row: the BKT state plus when the skill was last practised
 *  (drives time-decay of retention). `lastSeenAt` is optional for back-compat
 *  with rows written before the continuous-learning engine existed. */
export type MasteryRow = { skill: SkillId } & BktState & { lastSeenAt?: number };

export interface WonderlingsDB extends DBSchema {
  mastery: { key: SkillId; value: MasteryRow };
  facts: { key: string; value: FactState; indexes: { byDue: number } };
  settings: { key: string; value: unknown };
  collection: { key: string; value: { id: string; unlockedAt: number } };
  /** Append-only response log (auto-increment key). The trace the engine learns
   *  from — see core/types.ts `Attempt`. */
  attempts: { key: number; value: Attempt; indexes: { byTs: number; bySkill: SkillId } };
  /** The child's profile (v3): child data, on this device only, never in `settings` and never synced. */
  profile: { key: string; value: ProfileRow };
  /** The grown-up's recording of the child's name (v3), as raw bytes plus their media type. */
  nameAudio: { key: string; value: NameAudioRow };
  /** Every reward the child owns (v3): stickers, characters, backgrounds, themes. */
  rewardsOwned: { key: string; value: OwnedReward };
  /** The child's picks (v3): which background, theme and companion are in use. */
  choices: { key: string; value: unknown };
  /** The child's learner row (v4): grade picked, read-aloud preference and held lands, under LEARNER_KEY. */
  learner: { key: string; value: LearnerRow };
  /** The child's level per skill (v4): stored only, empty until a later step sets the rules. Any skill id is kept. */
  levels: { key: string; value: LevelRow };
  /** The device's list of children (v4), used only in the device database "mathlings". Holds no name. */
  children: { key: string; value: ChildRow };
  /** Device-wide values (v4), used only in the device database: "activeChild" and "deviceSettings". */
  device: { key: string; value: unknown };
  /** The check schedule per skill (v5, step 3): learned step two at 7, 21 and 56 days. Any skill id is kept. */
  checks: { key: string; value: CheckRow };
}

/** The one profile row: the child's name and when a grown-up last set it. */
export interface ProfileRow {
  name: string; // the cleaned name (profile/profile.ts checkName)
  updatedAt: number; // epoch ms of the last change
}

/** The one recording row: the clip's bytes, its media type and length. */
export interface NameAudioRow {
  bytes: ArrayBuffer; // the encoded clip (ArrayBuffer clones in every IndexedDB, unlike Blob in some engines)
  mime: string; // its media type, e.g. "audio/webm"
  durationMs: number; // how long it plays
  recordedAt: number; // epoch ms it was recorded
}

/** A reward the child owns, earned deterministically (never random). */
export interface OwnedReward {
  id: string; // the reward's catalogue id
  kind: "sticker" | "character" | "background" | "theme"; // what sort of reward it is
  earnedAt: number; // epoch ms it was earned
}

type StoreName = "mastery" | "facts" | "settings" | "collection" | "attempts" | "profile" | "nameAudio" | "rewardsOwned" | "choices" | "learner" | "levels" | "children" | "device" | "checks";

/** The device database, which is also child 1's database. Kept from before the Wonderlings rename (2026-12-26):
 *  renaming it would leave every saved game behind. */
export const DB_NAME = "mathlings";
const DB_VERSION = 5; // v3 adds profile, nameAudio, rewardsOwned and choices; v4 adds learner, levels, children and device; v5 adds checks

/** The single key the profile and name-recording stores use (one child per device). */
export const PROFILE_KEY = "child";

/**
 * Migration ladder. Each schema version gets its own `if (oldVersion < N)`
 * block so re-opening at a higher DB version never re-runs an earlier block's
 * `createObjectStore` (which would throw ConstraintError). New stores/indexes
 * are appended as new guarded blocks as the schema evolves.
 */
export function upgradeWonderlingsDB(
  db: IDBPDatabase<WonderlingsDB>,
  oldVersion: number,
  newVersion: number | null,
  tx: IDBPTransaction<WonderlingsDB, ArrayLike<StoreName>, "versionchange">,
): void {
  const target = newVersion ?? DB_VERSION; // the version being opened (null only when deleting)
  const step = (n: number) => oldVersion < n && target >= n; // run version n's block only when this open crosses it
  if (step(1)) {
    db.createObjectStore("mastery", { keyPath: "skill" });
    const facts = db.createObjectStore("facts", { keyPath: "factId" });
    facts.createIndex("byDue", "dueAt");
    db.createObjectStore("settings");
    db.createObjectStore("collection", { keyPath: "id" });
  }
  if (step(2)) {
    // Response log for the continuous-learning engine. Auto-increment key so
    // every answer is an immutable append; byTs orders the trace, bySkill
    // (multiEntry over the skills array) powers per-skill recalibration.
    // The `mastery` row gains an optional `lastSeenAt` field — that needs no
    // store migration (IndexedDB values are schemaless; new field defaults on read).
    const attempts = db.createObjectStore("attempts", { autoIncrement: true });
    attempts.createIndex("byTs", "ts");
    attempts.createIndex("bySkill", "skills", { multiEntry: true });
  }
  if (step(3)) {
    db.createObjectStore("profile"); // out-of-line key: one row under PROFILE_KEY
    db.createObjectStore("nameAudio"); // out-of-line key: one recording under PROFILE_KEY
    db.createObjectStore("rewardsOwned", { keyPath: "id" }); // one row per owned reward, keyed by its id
    db.createObjectStore("choices"); // out-of-line keys: "background", "theme", "companion"
    if (oldVersion >= 1) void copyCollectionToRewards(tx); // an existing install keeps its Wonderlings as owned characters
  }
  if (step(4)) {
    // Child profiles. Every database (the device's "mathlings" and each later child's own) gets all four stores, so
    // there is one schema; children and device are used only in "mathlings". No row is written or moved here:
    // child 1's progress stays where every shipped build put it, and the first children row is made at boot.
    db.createObjectStore("learner"); // out-of-line key: one row under LEARNER_KEY
    db.createObjectStore("levels", { keyPath: "skill" }); // one row per skill, any skill id
    db.createObjectStore("children", { keyPath: "id" }); // one row per child, no names
    db.createObjectStore("device"); // out-of-line keys: "activeChild", "deviceSettings"
  }
  if (step(5)) {
    // The level and practice rules (step 3). Only a new store: attempts gain an optional `kind` and level rows an
    // optional `peak`, which need no migration (values are schemaless). No row is written or moved: an old save's
    // mastered skills get their check rows lazily, at the first session (rules/checks.ts checkFromLegacy).
    db.createObjectStore("checks", { keyPath: "skill" }); // one row per skill, any skill id
  }
}

/**
 * Copy every collected Wonderling into `rewardsOwned` as a character, during the v3 upgrade.
 * Input: the upgrade transaction. Writes one row per Wonderling; a row that already exists is kept,
 * so running it again adds no duplicates.
 */
async function copyCollectionToRewards(tx: IDBPTransaction<WonderlingsDB, ArrayLike<StoreName>, "versionchange">): Promise<void> {
  const owned = tx.objectStore("rewardsOwned"); // the new store
  for (const row of await tx.objectStore("collection").getAll()) { // every Wonderling the child has
    if ((await owned.get(row.id)) === undefined) await owned.put({ id: row.id, kind: "character", earnedAt: row.unlockedAt }); // add it once
  }
}

/** Open a database by name (the device's "mathlings" by default, or a later child's own), upgrading it to today's schema. */
export function openWonderlingsDB(name: string = DB_NAME): Promise<IDBPDatabase<WonderlingsDB>> {
  return openDB<WonderlingsDB>(name, DB_VERSION, {
    upgrade: upgradeWonderlingsDB,
  });
}

export async function putMastery(
  db: IDBPDatabase<WonderlingsDB>,
  skill: SkillId,
  state: BktState,
  lastSeenAt?: number,
): Promise<void> {
  const row: MasteryRow = { skill, ...state };
  if (lastSeenAt !== undefined) row.lastSeenAt = lastSeenAt;
  try {
    await db.put("mastery", row);
  } catch (err) {
    console.warn("Failed to putMastery in IndexedDB (operating in-memory):", err);
  }
}

export function getMastery(db: IDBPDatabase<WonderlingsDB>, skill: SkillId) {
  try {
    return db.get("mastery", skill);
  } catch (err) {
    console.warn("Failed to getMastery from IndexedDB:", err);
    return undefined;
  }
}

export async function putFact(db: IDBPDatabase<WonderlingsDB>, fact: FactState): Promise<void> {
  try {
    await db.put("facts", fact);
  } catch (err) {
    console.warn("Failed to putFact in IndexedDB (operating in-memory):", err);
  }
}

export function getAllFacts(db: IDBPDatabase<WonderlingsDB>): Promise<FactState[]> {
  try {
    return db.getAll("facts");
  } catch (err) {
    console.warn("Failed to getAllFacts from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

export async function putSetting(db: IDBPDatabase<WonderlingsDB>, key: string, value: unknown): Promise<void> {
  try {
    await db.put("settings", value, key);
  } catch (err) {
    console.warn("Failed to putSetting in IndexedDB (operating in-memory):", err);
  }
}

export function getSetting(db: IDBPDatabase<WonderlingsDB>, key: string) {
  try {
    return db.get("settings", key);
  } catch (err) {
    console.warn("Failed to getSetting from IndexedDB:", err);
    return undefined;
  }
}

export async function putCollected(
  db: IDBPDatabase<WonderlingsDB>,
  id: string,
  unlockedAt: number,
): Promise<void> {
  try {
    await db.put("collection", { id, unlockedAt });
  } catch (err) {
    console.warn("Failed to putCollected in IndexedDB (operating in-memory):", err);
  }
}

export function getCollection(db: IDBPDatabase<WonderlingsDB>) {
  try {
    return db.getAll("collection");
  } catch (err) {
    console.warn("Failed to getCollection from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

export async function putAttempt(db: IDBPDatabase<WonderlingsDB>, attempt: Attempt): Promise<void> {
  try {
    await db.add("attempts", attempt); // append-only — auto-increment key
  } catch (err) {
    console.warn("Failed to putAttempt in IndexedDB (operating in-memory):", err);
  }
}

export function getAllAttempts(db: IDBPDatabase<WonderlingsDB>): Promise<Attempt[]> {
  try {
    return db.getAll("attempts");
  } catch (err) {
    console.warn("Failed to getAllAttempts from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

export function getAttemptsBySkill(db: IDBPDatabase<WonderlingsDB>, skill: SkillId): Promise<Attempt[]> {
  try {
    return db.getAllFromIndex("attempts", "bySkill", skill);
  } catch (err) {
    console.warn("Failed to getAttemptsBySkill from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

/** Read the child's profile. Returns undefined when no name has been set (or storage fails). */
export async function getProfile(db: IDBPDatabase<WonderlingsDB>): Promise<ProfileRow | undefined> {
  try {
    return await db.get("profile", PROFILE_KEY); // the one profile row
  } catch (err) {
    console.warn("Failed to getProfile from IndexedDB:", err); // never logs the name itself
    return undefined; // treat as "no name"
  }
}

/** Save the child's name (already checked by checkName). Writes the profile row. */
export async function putProfile(db: IDBPDatabase<WonderlingsDB>, row: ProfileRow): Promise<void> {
  try {
    await db.put("profile", row, PROFILE_KEY); // replace the one row
  } catch (err) {
    console.warn("Failed to putProfile in IndexedDB:", err); // the name stays out of the log
  }
}

/** Delete the child's name and its recording together (the grown-up's "delete" button). */
export async function deleteProfile(db: IDBPDatabase<WonderlingsDB>): Promise<void> {
  try {
    const tx = db.transaction(["profile", "nameAudio"], "readwrite"); // both go, or neither
    await Promise.all([tx.objectStore("profile").delete(PROFILE_KEY), tx.objectStore("nameAudio").delete(PROFILE_KEY), tx.done]); // remove both rows
  } catch (err) {
    console.warn("Failed to deleteProfile in IndexedDB:", err); // report the failure without data
  }
}

/** Read the name recording. Returns undefined when there is none. */
export async function getNameAudio(db: IDBPDatabase<WonderlingsDB>): Promise<NameAudioRow | undefined> {
  try {
    return await db.get("nameAudio", PROFILE_KEY); // the one recording
  } catch (err) {
    console.warn("Failed to getNameAudio from IndexedDB:", err); // no audio in the log
    return undefined; // treat as "no recording"
  }
}

/** Save (or replace) the name recording. */
export async function putNameAudio(db: IDBPDatabase<WonderlingsDB>, row: NameAudioRow): Promise<void> {
  try {
    await db.put("nameAudio", row, PROFILE_KEY); // replace the one recording
  } catch (err) {
    console.warn("Failed to putNameAudio in IndexedDB:", err); // no audio in the log
  }
}

/** Delete only the name recording (re-record or "use the device voice"). */
export async function deleteNameAudio(db: IDBPDatabase<WonderlingsDB>): Promise<void> {
  try {
    await db.delete("nameAudio", PROFILE_KEY); // remove the recording
  } catch (err) {
    console.warn("Failed to deleteNameAudio in IndexedDB:", err); // report without data
  }
}

/** Every reward the child owns (empty when storage fails). */
export async function getOwnedRewards(db: IDBPDatabase<WonderlingsDB>): Promise<OwnedReward[]> {
  try {
    return await db.getAll("rewardsOwned"); // all owned rows
  } catch (err) {
    console.warn("Failed to getOwnedRewards from IndexedDB:", err); // report and carry on
    return []; // treat as "nothing owned yet"
  }
}

/** Record one earned reward. Writing the same id again keeps one row (keyPath id). */
export async function putOwnedReward(db: IDBPDatabase<WonderlingsDB>, row: OwnedReward): Promise<void> {
  try {
    await db.put("rewardsOwned", row); // one row per reward id
  } catch (err) {
    console.warn("Failed to putOwnedReward in IndexedDB:", err); // report and carry on in memory
  }
}

/** The child's picks (background, theme, companion), as an object; empty when none are saved. */
export async function getChoices(db: IDBPDatabase<WonderlingsDB>): Promise<Record<string, string>> {
  try {
    const keys = await db.getAllKeys("choices"); // which picks exist
    const values = await db.getAll("choices"); // their values, in the same order
    return Object.fromEntries(keys.map((k, i) => [String(k), String(values[i])])); // key -> chosen item id
  } catch (err) {
    console.warn("Failed to getChoices from IndexedDB:", err); // report and carry on
    return {}; // nothing picked yet
  }
}

/** Save one pick: key is "background", "theme" or "companion"; id is the chosen reward's id. */
export async function putChoice(db: IDBPDatabase<WonderlingsDB>, key: string, id: string): Promise<void> {
  try {
    await db.put("choices", id, key); // replace that pick
  } catch (err) {
    console.warn("Failed to putChoice in IndexedDB:", err); // report and carry on in memory
  }
}
