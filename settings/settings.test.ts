import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putSetting } from "../persistence/db";
import {
  loadSettings,
  saveSettings,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  soundLevels,
  type Settings,
} from "./settings";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("settings persistence", () => {
  it("returns DEFAULT_SETTINGS when nothing is persisted", async () => {
    const db = await openWonderlingsDB();
    expect(await loadSettings(db)).toEqual(DEFAULT_SETTINGS);
    db.close();
  });

  it("defaults playMotion to false so OS prefers-reduced-motion is respected out of the box", async () => {
    const db = await openWonderlingsDB();
    const loaded = await loadSettings(db);
    expect(loaded.playMotion).toBe(false);
    db.close();
  });

  it("round-trips a full settings object", async () => {
    const db = await openWonderlingsDB();
    const s: Settings = { calmMode: true, reducedMotion: true, audio: false, bypassLocks: true, placementDone: true, playMotion: true, volume: 0.4, music: false, musicVolume: 0.2, effects: true, effectsVolume: 1 };
    await saveSettings(db, s);
    expect(await loadSettings(db)).toEqual(s);
    db.close();
  });

  it("falls back to defaults when persisted value is invalid", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, SETTINGS_KEY, "not-an-object");
    expect(await loadSettings(db)).toEqual(DEFAULT_SETTINGS);
    db.close();
  });

  it("merges a partial/legacy record over defaults", async () => {
    const db = await openWonderlingsDB();
    // Legacy record missing `audio` and `reducedMotion`.
    await putSetting(db, SETTINGS_KEY, { calmMode: true });
    expect(await loadSettings(db)).toEqual({
      ...DEFAULT_SETTINGS,
      calmMode: true,
    });
    db.close();
  });

  it("ignores fields of the wrong type while keeping valid ones", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, SETTINGS_KEY, { calmMode: "yes", audio: false });
    expect(await loadSettings(db)).toEqual({
      ...DEFAULT_SETTINGS,
      audio: false,
    });
    db.close();
  });

  it("a record written before the warm-up existed loads with placementDone false", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, SETTINGS_KEY, { calmMode: false, reducedMotion: true, audio: true, bypassLocks: false });
    expect(await loadSettings(db)).toEqual({ ...DEFAULT_SETTINGS, reducedMotion: true, placementDone: false });
    db.close();
  });

  it("a record from before music and effects loads with both on at their default levels", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, SETTINGS_KEY, { calmMode: true, reducedMotion: false, audio: true, bypassLocks: false, placementDone: true, playMotion: false, volume: 0.5 });
    expect(await loadSettings(db)).toEqual({ ...DEFAULT_SETTINGS, calmMode: true, placementDone: true, playMotion: false, volume: 0.5, music: true, musicVolume: 0.6, effects: true, effectsVolume: 0.8 });
    db.close();
  });

  it("salvages the music and effects fields one by one from a dirty record", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, SETTINGS_KEY, { calmMode: "no", music: false, musicVolume: 3, effects: "on", effectsVolume: 0.25 });
    expect(await loadSettings(db)).toEqual({ ...DEFAULT_SETTINGS, music: false, effectsVolume: 0.25 });
    db.close();
  });
});

describe("soundLevels", () => {
  it("gives each bus its level while it is on, and 0 when it or the master Sound is off", () => {
    expect(soundLevels(DEFAULT_SETTINGS)).toEqual({ music: 0.6, effects: 0.8, calm: false });
    expect(soundLevels({ ...DEFAULT_SETTINGS, music: false })).toEqual({ music: 0, effects: 0.8, calm: false });
    expect(soundLevels({ ...DEFAULT_SETTINGS, effects: false, calmMode: true })).toEqual({ music: 0.6, effects: 0, calm: true });
    expect(soundLevels({ ...DEFAULT_SETTINGS, audio: false })).toEqual({ music: 0, effects: 0, calm: false });
  });
});
