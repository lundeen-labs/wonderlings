import { z } from "zod/mini";
import type { IDBPDatabase } from "idb";
import { getSetting, putSetting, type WonderlingsDB } from "../persistence/db";

/**
 * App-level settings. `calmMode` and `reducedMotion` are overrides that sit on
 * top of the OS `prefers-reduced-motion` signal — when either is on, the app
 * suppresses non-essential animation regardless of the OS setting. `audio`
 * gates narration / sound effects. `placementDone` records that the first-launch
 * warm-up (placement/) has run or been skipped, so it is offered exactly once.
 * `playMotion` defaults to `true` so desktop systems with OS reduced-motion enabled still
 * render animated habitats out of the box, while in-app `reducedMotion` and `calmMode`
 * switches always hold animations still (and grown-ups can toggle `playMotion` off anytime).
 * `volume` (0 to 1) scales every sound the game makes: narration, the device-voice
 * fallback, the music and the effects. `audio: false` is mute; the volume is kept for when sound returns.
 * `music` and `effects` turn the music and nature sounds and the sound effects on or off separately from the
 * narration, each with its own level (`musicVolume`, `effectsVolume`, 0 to 1) under the master volume
 * (docs/plans/specs/audio-music-sfx.md section 2.4). The master `audio` switch still silences everything.
 */
export interface Settings {
  calmMode: boolean;
  reducedMotion: boolean;
  audio: boolean;
  bypassLocks: boolean;
  placementDone: boolean;
  playMotion: boolean;
  volume: number; // 0 (silent) to 1 (full); the on-screen quieter/louder buttons step it
  music: boolean; // music and nature sounds on
  musicVolume: number; // 0..1 under the master volume
  effects: boolean; // sound effects on
  effectsVolume: number; // 0..1 under the master volume
}

/** The starting volume: 60% of full, so a child at normal phone volume is not blasted. */
export const DEFAULT_VOLUME = 0.6;
/** The music's starting level: 60% (-4.4 dB), well under the narration. */
export const DEFAULT_MUSIC_VOLUME = 0.6;
/** The effects' starting level: 80% (-1.9 dB). */
export const DEFAULT_EFFECTS_VOLUME = 0.8;

export const DEFAULT_SETTINGS: Settings = {
  calmMode: false,
  reducedMotion: false,
  audio: true,
  bypassLocks: false,
  placementDone: false,
  playMotion: true,
  volume: DEFAULT_VOLUME, // 60%: comfortable on a phone at normal media volume
  music: true,
  musicVolume: DEFAULT_MUSIC_VOLUME,
  effects: true,
  effectsVolume: DEFAULT_EFFECTS_VOLUME,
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
  playMotion: z.catch(z.boolean(), true),
  // A record from before the volume control reads as the default volume.
  volume: z.catch(z.number().check(z.minimum(0), z.maximum(1)), DEFAULT_VOLUME),
  // Records from before music and effects read as on, at the default levels (no database version change).
  music: z.catch(z.boolean(), true),
  musicVolume: z.catch(z.number().check(z.minimum(0), z.maximum(1)), DEFAULT_MUSIC_VOLUME),
  effects: z.catch(z.boolean(), true),
  effectsVolume: z.catch(z.number().check(z.minimum(0), z.maximum(1)), DEFAULT_EFFECTS_VOLUME),
});

/**
 * Read persisted settings. Missing or invalid persisted data falls back to
 * `DEFAULT_SETTINGS`, with any valid persisted fields merged over the defaults
 * (so a partial/legacy record still yields a complete, valid `Settings`).
 */
export async function loadSettings(db: IDBPDatabase<WonderlingsDB>): Promise<Settings> {
  return parseSettings(await getSetting(db, SETTINGS_KEY));
}

/** The settings in a saved record: valid fields over the defaults (see loadSettings). Input: the raw record. */
export function parseSettings(raw: unknown): Settings {
  const parsed = settingsSchema.safeParse(raw);
  if (parsed.success) {
    return { ...DEFAULT_SETTINGS, ...parsed.data };
  }
  // Salvage individually-valid boolean fields from a partial/legacy/dirty
  // object (e.g. a record written by an older schema, or with one bad field).
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    const result: Settings = { ...DEFAULT_SETTINGS };
    for (const key of ["calmMode", "reducedMotion", "audio", "bypassLocks", "placementDone", "playMotion", "music", "effects"] as const) {
      if (typeof r[key] === "boolean") result[key] = r[key] as boolean;
    }
    // The levels are the numbers: keep each only when it is a real 0..1 value.
    for (const key of ["volume", "musicVolume", "effectsVolume"] as const) {
      const value = r[key];
      if (typeof value === "number" && value >= 0 && value <= 1) result[key] = value;
    }
    return result;
  }
  return { ...DEFAULT_SETTINGS };
}

/** Save the settings record. Keys already in the record that this build does not know are kept. */
export async function saveSettings(db: IDBPDatabase<WonderlingsDB>, s: Settings): Promise<void> {
  const raw: unknown = await Promise.resolve(getSetting(db, SETTINGS_KEY)).catch(() => undefined); // a failed read keeps nothing extra, and the save still runs
  const kept = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  await putSetting(db, SETTINGS_KEY, { ...kept, ...s });
}

/**
 * The music and effects bus levels the sound engine plays at (audio/sound.ts SoundPrefs), from the settings:
 * 0 while the master Sound is off or the row is switched off, else the row's level. Ambience follows the music.
 * Input: the settings. Returns the two levels and calm mode.
 */
export function soundLevels(s: Settings): { music: number; effects: number; calm: boolean } {
  return {
    music: s.audio && s.music ? s.musicVolume : 0,
    effects: s.audio && s.effects ? s.effectsVolume : 0,
    calm: s.calmMode,
  };
}
