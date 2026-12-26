import { z } from "zod/mini";
import type { IDBPDatabase } from "idb";
import { getSetting, putSetting, type WonderlingsDB } from "../persistence/db";

/**
 * App-level settings. `calmMode` and `reducedMotion` are overrides that sit on
 * top of the OS `prefers-reduced-motion` signal — when either is on, the app
 * suppresses non-essential animation regardless of the OS setting. `audio`
 * gates narration / sound effects. `placementDone` records that the first-launch
 * warm-up (placement/) has run or been skipped, so it is offered exactly once.
 * `playMotion` lets a grown-up play the animations on a device whose system asks
 * for less motion (Windows with animation effects off, for one); the device's
 * request stays the default, and the in-app Reduce motion switch still wins.
 * `volume` (0 to 1) scales every sound the game makes: narration, the device-voice
 * fallback and the chimes. `audio: false` is mute; the volume is kept for when sound returns.
 */
export interface Settings {
  calmMode: boolean;
  reducedMotion: boolean;
  audio: boolean;
  bypassLocks: boolean;
  placementDone: boolean;
  playMotion: boolean;
  volume: number; // 0 (silent) to 1 (full); the on-screen quieter/louder buttons step it
}

/** The starting volume: 60% of full, so a child at normal phone volume is not blasted. */
export const DEFAULT_VOLUME = 0.6;

export const DEFAULT_SETTINGS: Settings = {
  calmMode: false,
  reducedMotion: false,
  audio: true,
  bypassLocks: false,
  placementDone: false,
  playMotion: false,
  volume: DEFAULT_VOLUME, // 60%: comfortable on a phone at normal media volume
};

/** The single settings key under the `settings` object store. */
export const SETTINGS_KEY = "appSettings";

export const settingsSchema = z.object({
  calmMode: z.boolean(),
  reducedMotion: z.boolean(),
  audio: z.boolean(),
  bypassLocks: z.catch(z.boolean(), false),
  // Backward-compatible: a record written before the warm-up existed reads as
  // "not done". The shell's first-launch rule (placement/placement.ts
  // `needsPlacement`) still treats any learner with mastery rows as placed.
  placementDone: z.catch(z.boolean(), false),
  playMotion: z.catch(z.boolean(), false),
  // A record from before the volume control reads as the default volume.
  volume: z.catch(z.number().check(z.minimum(0), z.maximum(1)), DEFAULT_VOLUME),
});

/**
 * Read persisted settings. Missing or invalid persisted data falls back to
 * `DEFAULT_SETTINGS`, with any valid persisted fields merged over the defaults
 * (so a partial/legacy record still yields a complete, valid `Settings`).
 */
export async function loadSettings(db: IDBPDatabase<WonderlingsDB>): Promise<Settings> {
  const raw = await getSetting(db, SETTINGS_KEY);
  const parsed = settingsSchema.safeParse(raw);
  if (parsed.success) {
    return { ...DEFAULT_SETTINGS, ...parsed.data };
  }
  // Salvage individually-valid boolean fields from a partial/legacy/dirty
  // object (e.g. a record written by an older schema, or with one bad field).
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    const result: Settings = { ...DEFAULT_SETTINGS };
    for (const key of ["calmMode", "reducedMotion", "audio", "bypassLocks", "placementDone", "playMotion"] as const) {
      if (typeof r[key] === "boolean") result[key] = r[key] as boolean;
    }
    // The volume is the one number: keep it only when it is a real 0..1 value.
    if (typeof r.volume === "number" && r.volume >= 0 && r.volume <= 1) result.volume = r.volume;
    return result;
  }
  return { ...DEFAULT_SETTINGS };
}

export async function saveSettings(db: IDBPDatabase<WonderlingsDB>, s: Settings): Promise<void> {
  await putSetting(db, SETTINGS_KEY, s);
}
