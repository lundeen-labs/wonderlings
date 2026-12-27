import type { IDBPDatabase } from "idb";
import type { CheckRow } from "../core/types";
import type { FactState } from "../mastery/facts";
import { DSR_DEFAULTS } from "../core/constants";
import { PROFILE_KEY, type WonderlingsDB } from "./db";
import { type ChildSnapshotV4, type ChildSnapshotV5, type OlderSnapshot, olderSnapshotSchema, type Sm2Fact } from "./transferSchemas";
import { LEARNER_KEY } from "./learner";
import type { LearnerRow } from "./learnerTypes";

/**
 * Versioned local backup, written to a file only by a grown-up.
 * v2 added the continuous-learning state: the `attempts` log, `lastSeenAt` on mastery rows and the
 * DSR fact-scheduler shape. v3 adds the child's profile and rewards: the name (included by default),
 * the name recording (only when the grown-up ticks the box), owned rewards and the child's choices.
 * v1 and v2 snapshots still import: v1 facts migrate to DSR, missing arrays default empty, and owned
 * characters are rebuilt from the collection. This file handles one child; the device's v4 file (every child) is
 * built from these bodies in transferDevice.ts.
 */
export interface Snapshot {
  version: 3; // the format written today
  mastery: WonderlingsDB["mastery"]["value"][]; // BKT state per skill
  facts: WonderlingsDB["facts"]["value"][]; // DSR fact schedule
  collection: WonderlingsDB["collection"]["value"][]; // Wonderlings collected
  attempts: WonderlingsDB["attempts"]["value"][]; // the response log
  /** Keyless `settings` store, captured as key/value pairs. */
  settings?: { key: string; value: unknown }[];
  /** The child's name, present unless the grown-up left it out. */
  profile?: WonderlingsDB["profile"]["value"];
  /** The name recording as base64, present only when the grown-up opted in. */
  nameAudio?: { base64: string; mime: string; durationMs: number; recordedAt: number };
  rewardsOwned: WonderlingsDB["rewardsOwned"]["value"][]; // every owned reward
  choices: { key: string; value: unknown }[]; // background, theme, companion picks
}

/** What the grown-up chose to put in the backup file. */
export interface ExportOptions {
  /** Put the child's name in the file (default yes, expansion-plan §3). */
  includeName?: boolean;
  /** Put the name recording in the file (default no: only when the grown-up ticks the box). */
  includeRecording?: boolean;
}

/** Migrate a retired SM-2 fact row to the DSR model. Interval becomes the initial
 *  stability (clamped to the floor); difficulty resets to the baseline. */
function sm2ToDsr(f: Sm2Fact): FactState {
  return {
    factId: f.factId, // same fact
    stability: Math.max(DSR_DEFAULTS.minStability, f.intervalDays || DSR_DEFAULTS.initStability), // interval as stability, floored
    difficulty: DSR_DEFAULTS.defaultDifficulty, // baseline difficulty
    lastReviewedAt: 0, // unknown in SM-2 rows
    dueAt: f.dueAt, // keep the due date
    reps: f.repetitions, // keep the review count
  };
}

/** Encode bytes as base64 for the JSON file. Input: the recording's bytes. Returns base64 text. */
function toBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes); // read the bytes
  let binary = ""; // one char per byte
  for (let i = 0; i < view.length; i += 0x8000) binary += String.fromCharCode(...view.subarray(i, i + 0x8000)); // in chunks, so a long clip does not overflow the call stack
  return btoa(binary); // standard base64
}

/** Decode base64 text back into bytes. Input: base64 text. Returns a fresh ArrayBuffer. */
function fromBase64(text: string): ArrayBuffer {
  const binary = atob(text); // one char per byte
  const out = new Uint8Array(binary.length); // the bytes
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i); // copy each byte
  return out.buffer; // as an ArrayBuffer
}

/**
 * Read the whole on-device state into a v3 snapshot.
 * Inputs: the database and what the grown-up chose to include (name yes by default, recording no
 * by default). Returns the snapshot; reads only, writes nothing.
 */
export async function exportSnapshot(db: IDBPDatabase<WonderlingsDB>, options: ExportOptions = {}): Promise<Snapshot> {
  const includeName = options.includeName ?? true; // name in by default
  const includeRecording = options.includeRecording ?? false; // recording out by default
  const zip = async (store: "settings" | "choices") => { // keyless stores: pair keys with values
    const keys = await db.getAllKeys(store); // the keys in order
    const values = await db.getAll(store); // the values in the same order
    return keys.map((key, i) => ({ key: String(key), value: values[i] })); // key/value pairs
  };
  const profile = includeName ? await db.get("profile", PROFILE_KEY) : undefined; // the name, if wanted and set
  const audio = includeRecording ? await db.get("nameAudio", PROFILE_KEY) : undefined; // the clip, if wanted and recorded
  return {
    version: 3, // today's format
    mastery: await db.getAll("mastery"), // learning state
    facts: await db.getAll("facts"), // fact schedule
    collection: await db.getAll("collection"), // Wonderlings
    attempts: await db.getAll("attempts"), // response log
    settings: await zip("settings"), // settings pairs
    ...(profile ? { profile } : {}), // the name only when present and included
    ...(audio ? { nameAudio: { base64: toBase64(audio.bytes), mime: audio.mime, durationMs: audio.durationMs, recordedAt: audio.recordedAt } } : {}), // the clip only when opted in
    rewardsOwned: await db.getAll("rewardsOwned"), // owned rewards
    choices: await zip("choices"), // the child's picks
  };
}

/**
 * Replace one child's learning state with a one-child backup (v1, v2 or v3).
 * Input: the child's database and the parsed file. Validates first (a malformed file never writes), then writes
 * through `writeChild`. A v4 file (every child) is restored by `importBackup` in transferDevice.ts.
 */
export async function importSnapshot(db: IDBPDatabase<WonderlingsDB>, raw: unknown): Promise<void> {
  await writeChild(db, olderSnapshotSchema.parse(raw)); // throws on any invalid field or unsupported version, before any write
}

/**
 * Write one child's backup into that child's database, in one transaction: mastery, facts, collection, settings,
 * attempts and rewards are replaced. The name and recording are replaced only when the file carries them, so a
 * backup made without the name does not erase the name already on this device. Choices are replaced by a v3 or v4
 * body and kept for older ones; a v4 body also replaces the learner row and the levels when it carries them. The check
 * schedule is always cleared: a v5 body writes its own, and an older body leaves it empty so the next session derives
 * every check from the restored mastery and review dates (`checkFromLegacy`), never from this device's old rows.
 * Unknown skill ids are kept as they are. Input: the database and an already-validated body.
 */
export async function writeChild(db: IDBPDatabase<WonderlingsDB>, snap: OlderSnapshot | ChildSnapshotV4 | ChildSnapshotV5): Promise<void> {
  const v1 = "version" in snap && snap.version === 1 ? snap : null; // SM-2 facts, no log
  const full = "version" in snap ? (snap.version === 3 ? snap : null) : snap; // the formats with rewards, choices and the name
  const child = "version" in snap ? null : snap; // a v4 or v5 child body
  const checks: CheckRow[] | undefined = child && "checks" in child ? (child.checks as CheckRow[] | undefined) : undefined; // v5: the check schedule, when the file carries it
  const facts: FactState[] = v1 ? v1.facts.map(sm2ToDsr) : (snap as { facts: FactState[] }).facts; // facts in today's shape
  const attempts = v1 ? [] : ((snap as { attempts?: WonderlingsDB["attempts"]["value"][] }).attempts ?? []); // v1 had no log
  const owned = full ? full.rewardsOwned : snap.collection.map((c) => ({ id: c.id, kind: "character" as const, earnedAt: c.unlockedAt })); // older files: Wonderlings become owned characters

  const names = ["mastery", "facts", "collection", "settings", "attempts", "rewardsOwned", "choices", "profile", "nameAudio", "learner", "levels", "checks"] as const;
  const tx = db.transaction([...names], "readwrite"); // one all-or-nothing write
  const store = <N extends (typeof names)[number]>(n: N) => tx.objectStore(n); // shorthand

  const replaced = ["mastery", "facts", "collection", "settings", "attempts", "rewardsOwned"] as const; // stores a restore always replaces
  await Promise.all([...replaced.map((n) => store(n).clear()), ...(full ? [store("choices").clear()] : []), ...(child?.levels ? [store("levels").clear()] : []), store("checks").clear()]); // true REPLACE: clear first
  await Promise.all([
    ...snap.mastery.map((m) => store("mastery").put(m)), // mastery rows
    ...facts.map((f) => store("facts").put(f)), // facts
    ...snap.collection.map((c) => store("collection").put(c)), // Wonderlings
    ...(snap.settings ?? []).map((s) => store("settings").put(s.value, s.key)), // settings, keyless: explicit key
    ...attempts.map((a) => store("attempts").put(a)), // log rows get fresh auto-increment keys
    ...owned.map((r) => store("rewardsOwned").put(r)), // owned rewards
    ...(full ? full.choices.map((c) => store("choices").put(c.value, c.key)) : []), // picks
    ...(full?.profile ? [store("profile").put(full.profile, PROFILE_KEY)] : []), // the name, when the file has it
    ...(full?.nameAudio // the recording, when the file has it
      ? [store("nameAudio").put({ bytes: fromBase64(full.nameAudio.base64), mime: full.nameAudio.mime, durationMs: full.nameAudio.durationMs, recordedAt: full.nameAudio.recordedAt }, PROFILE_KEY)] // decoded back to bytes
      : []),
    ...(child?.learner ? [store("learner").put(child.learner as LearnerRow, LEARNER_KEY)] : []), // grade, read-aloud, held lands (and any later field)
    ...(child?.levels ?? []).map((l) => store("levels").put(l)), // level per skill
    ...(checks ?? []).map((c) => store("checks").put(c)), // check schedule per skill
  ]);
  await tx.done; // commit
}
