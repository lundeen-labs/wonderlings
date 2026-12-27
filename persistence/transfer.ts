import type { IDBPDatabase } from "idb";
import type { FactState } from "../mastery/facts";
import { DSR_DEFAULTS } from "../core/constants";
import { PROFILE_KEY, type WonderlingsDB } from "./db";
import { snapshotSchema, type Sm2Fact } from "./transferSchemas";

/**
 * Versioned local backup, written to a file only by a grown-up.
 * v2 added the continuous-learning state: the `attempts` log, `lastSeenAt` on mastery rows and the
 * DSR fact-scheduler shape. v3 adds the child's profile and rewards: the name (included by default),
 * the name recording (only when the grown-up ticks the box), owned rewards and the child's choices.
 * v1 and v2 snapshots still import: v1 facts migrate to DSR, missing arrays default empty, and owned
 * characters are rebuilt from the collection.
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
 * Replace the on-device learning state with a backup.
 * Input: the database and the parsed file. Validates first (a malformed file never writes), then in
 * one transaction replaces mastery, facts, collection, settings, attempts and rewards. The name and
 * recording are replaced only when the file carries them, so a backup made without the name does not
 * erase the name already on this device. Choices are replaced by a v3 file and kept for older ones.
 */
export async function importSnapshot(db: IDBPDatabase<WonderlingsDB>, raw: unknown): Promise<void> {
  const snap = snapshotSchema.parse(raw); // throws on any invalid field or unsupported version, before any write

  const facts: FactState[] = snap.version === 1 ? snap.facts.map(sm2ToDsr) : snap.facts; // facts in today's shape
  const attempts = snap.version === 1 ? [] : (snap.attempts ?? []); // v1 had no log
  const owned = snap.version === 3 ? snap.rewardsOwned : snap.collection.map((c) => ({ id: c.id, kind: "character" as const, earnedAt: c.unlockedAt })); // older files: Wonderlings become owned characters

  const tx = db.transaction(["mastery", "facts", "collection", "settings", "attempts", "rewardsOwned", "choices", "profile", "nameAudio"], "readwrite"); // one all-or-nothing write
  const store = <N extends "mastery" | "facts" | "collection" | "settings" | "attempts" | "rewardsOwned" | "choices" | "profile" | "nameAudio">(n: N) => tx.objectStore(n); // shorthand

  const replaced = ["mastery", "facts", "collection", "settings", "attempts", "rewardsOwned"] as const; // stores a restore always replaces
  await Promise.all([...replaced.map((n) => store(n).clear()), ...(snap.version === 3 ? [store("choices").clear()] : [])]); // true REPLACE: clear first
  await Promise.all([
    ...snap.mastery.map((m) => store("mastery").put(m)), // mastery rows
    ...facts.map((f) => store("facts").put(f)), // facts
    ...snap.collection.map((c) => store("collection").put(c)), // Wonderlings
    ...(snap.settings ?? []).map((s) => store("settings").put(s.value, s.key)), // settings, keyless: explicit key
    ...attempts.map((a) => store("attempts").put(a)), // log rows get fresh auto-increment keys
    ...owned.map((r) => store("rewardsOwned").put(r)), // owned rewards
    ...(snap.version === 3 ? snap.choices.map((c) => store("choices").put(c.value, c.key)) : []), // picks from a v3 file
    ...(snap.version === 3 && snap.profile ? [store("profile").put(snap.profile, PROFILE_KEY)] : []), // the name, when the file has it
    ...(snap.version === 3 && snap.nameAudio // the recording, when the file has it
      ? [store("nameAudio").put({ bytes: fromBase64(snap.nameAudio.base64), mime: snap.nameAudio.mime, durationMs: snap.nameAudio.durationMs, recordedAt: snap.nameAudio.recordedAt }, PROFILE_KEY)] // decoded back to bytes
      : []),
  ]);
  await tx.done; // commit
}
