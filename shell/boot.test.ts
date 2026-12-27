import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putMastery, putProfile, putSetting } from "../persistence/db";
import { saveSettings, DEFAULT_SETTINGS } from "../settings/settings";
import { loadChildState, NAME_ASKED_KEY } from "./boot";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("shell/boot loadChildState", () => {
  it("opens a fresh install on the name screen, then the warm-up", async () => {
    const db = await openWonderlingsDB();
    const state = await loadChildState(db);
    expect(state.firstView).toBe("name");
    expect(state.afterName).toBe("placement");
    expect(state.childName).toBeNull();
    expect(state.mastery).toEqual({});
    db.close();
  });

  it("goes to the warm-up once the name was asked, and to the map once placed", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, NAME_ASKED_KEY, true);
    expect((await loadChildState(db)).firstView).toBe("placement");
    await saveSettings(db, { ...DEFAULT_SETTINGS, placementDone: true });
    expect((await loadChildState(db)).firstView).toBe("home");
    db.close();
  });

  it("reads the name and mastery the child already has", async () => {
    const db = await openWonderlingsDB();
    await putProfile(db, { name: "Mia", updatedAt: 1 });
    await putMastery(db, "number_sense.count", { pKnown: 0.9 });
    const state = await loadChildState(db);
    expect(state.childName).toBe("Mia");
    expect(state.mastery["number_sense.count"]).toEqual({ pKnown: 0.9 });
    expect(state.firstView).toBe("home"); // a learner with mastery rows counts as placed
    db.close();
  });
});
