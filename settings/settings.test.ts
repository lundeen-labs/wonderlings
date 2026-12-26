import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putSetting } from "../persistence/db";
import {
  loadSettings,
  saveSettings,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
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

  it("round-trips a full settings object", async () => {
    const db = await openWonderlingsDB();
    const s: Settings = { calmMode: true, reducedMotion: true, audio: false, bypassLocks: true, placementDone: true, playMotion: true, volume: 0.4 };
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
});
