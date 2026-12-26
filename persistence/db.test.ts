import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { openDB, deleteDB, type IDBPDatabase } from "idb";
import {
  openWonderlingsDB,
  upgradeWonderlingsDB,
  putMastery,
  getMastery,
  putFact,
  getAllFacts,
  putSetting,
  getSetting,
  putCollected,
  getCollection,
  putAttempt,
  getAllAttempts,
  getAttemptsBySkill,
  getProfile,
  putProfile,
  deleteProfile,
  getNameAudio,
  putNameAudio,
  deleteNameAudio,
  getChoices,
  putChoice,
  type WonderlingsDB,
} from "./db";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/db", () => {
  it("round-trips a mastery record", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "fluency.make_ten", { pKnown: 0.42 });
    const got = await getMastery(db, "fluency.make_ten");
    expect(got).toEqual({ skill: "fluency.make_ten", pKnown: 0.42 });
    db.close();
  });

  it("stores and lists facts", async () => {
    const db = await openWonderlingsDB();
    await putFact(db, { factId: "fact:7+6", stability: 1, difficulty: 5, lastReviewedAt: 0, dueAt: 0, reps: 1 });
    const all = await getAllFacts(db);
    expect(all).toHaveLength(1);
    expect(all[0].factId).toBe("fact:7+6");
    db.close();
  });

  it("stores settings under an explicit key", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, "calmMode", true);
    expect(await getSetting(db, "calmMode")).toBe(true);
    db.close();
  });

  it("collects Wonderlings and lists them", async () => {
    const db = await openWonderlingsDB();
    await putCollected(db, "tally", 1000);
    await putCollected(db, "sumo", 2000);
    // Re-collecting the same id is idempotent (keyPath id), not a duplicate.
    await putCollected(db, "tally", 3000);
    const all = await getCollection(db);
    expect(all).toHaveLength(2);
    expect(all.map((c) => c.id).sort()).toEqual(["sumo", "tally"]);
    expect(all.find((c) => c.id === "tally")?.unlockedAt).toBe(3000);
    db.close();
  });

  it("appends attempts and queries them by skill (multiEntry index)", async () => {
    const db = await openWonderlingsDB();
    await putAttempt(db, {
      activityId: "ten_frame_build:7",
      skills: ["number_sense.cardinality"],
      correct: true,
      predicted: 0.8,
      ts: 1000,
    });
    await putAttempt(db, {
      activityId: "fact:7+6",
      skills: ["fluency.add_within_20"],
      correct: false,
      predicted: 0.5,
      ts: 2000,
    });
    // Append-only: same activity again is a distinct row (auto-increment key).
    await putAttempt(db, {
      activityId: "fact:7+6",
      skills: ["fluency.add_within_20"],
      correct: true,
      predicted: 0.6,
      ts: 3000,
    });

    expect(await getAllAttempts(db)).toHaveLength(3);
    const addAttempts = await getAttemptsBySkill(db, "fluency.add_within_20");
    expect(addAttempts).toHaveLength(2);
    expect(addAttempts.map((a) => a.correct)).toEqual([false, true]);
    expect(await getAttemptsBySkill(db, "number_sense.cardinality")).toHaveLength(1);
    db.close();
  });

  it("opens at a higher version without ConstraintError and preserves data", async () => {
    const db1 = await openWonderlingsDB();
    await putMastery(db1, "number.count", { pKnown: 0.5 });
    await putFact(db1, { factId: "fact:1+1", stability: 15, difficulty: 4, lastReviewedAt: 0, dueAt: 99, reps: 3 });
    db1.close();

    // Re-open at a higher version via the same upgrade ladder. The
    // createObjectStore calls must be guarded so they do not re-run and throw
    // a ConstraintError ("object store already exists").
    const db2: IDBPDatabase<WonderlingsDB> = await openDB<WonderlingsDB>("mathlings", 4, { // one past the current version: no block may re-run
      upgrade: upgradeWonderlingsDB,
    });

    expect(await getMastery(db2, "number.count")).toEqual({ skill: "number.count", pKnown: 0.5 });
    const facts = await getAllFacts(db2);
    expect(facts).toHaveLength(1);
    expect(facts[0].factId).toBe("fact:1+1");
    db2.close();
  });

  it("upgrades a v2 database to v3: keeps mastery, attempts and settings, copies Wonderlings into rewards once", async () => {
    const v2 = await openDB<WonderlingsDB>("mathlings", 2, { upgrade: upgradeWonderlingsDB }); // an install from before v3
    await putMastery(v2, "number_sense.count", { pKnown: 0.7 }); // learning state
    await putAttempt(v2, { activityId: "a", skills: ["number_sense.count"], correct: true, predicted: 0.5, ts: 5 }); // one answer
    await putSetting(v2, "calmMode", true); // a setting
    await putCollected(v2, "tally", 1234); // a Wonderling the child earned
    v2.close(); // done writing at v2
    const v3 = await openWonderlingsDB(); // the upgrade runs here
    expect(await getMastery(v3, "number_sense.count")).toMatchObject({ pKnown: 0.7 }); // mastery kept
    expect(await getAllAttempts(v3)).toHaveLength(1); // attempts kept
    expect(await getSetting(v3, "calmMode")).toBe(true); // settings kept
    expect(await v3.getAll("rewardsOwned")).toEqual([{ id: "tally", kind: "character", earnedAt: 1234 }]); // the Wonderling is now an owned character
    v3.close(); // reopen one version higher to prove nothing re-runs
    const again = await openDB<WonderlingsDB>("mathlings", 4, { upgrade: upgradeWonderlingsDB }); // ladder runs with oldVersion 3
    expect(await again.getAll("rewardsOwned")).toHaveLength(1); // no duplicate
    again.close(); // tidy up
  });

  it("stores the child's name and recording only in their own stores, and deletes both together", async () => {
    const db = await openWonderlingsDB(); // a fresh v3 database
    await putProfile(db, { name: "Mia", updatedAt: 1 }); // a grown-up sets the name
    await putNameAudio(db, { bytes: new Uint8Array([1, 2, 3]).buffer, mime: "audio/webm", durationMs: 900, recordedAt: 2 }); // and records it
    expect(await getProfile(db)).toEqual({ name: "Mia", updatedAt: 1 }); // the name reads back
    expect((await getNameAudio(db))?.durationMs).toBe(900); // the recording reads back
    const settingsValues = JSON.stringify(await db.getAll("settings")); // everything in settings
    expect(settingsValues).not.toContain("Mia"); // the name never lands in settings
    await deleteNameAudio(db); // re-record path: only the clip goes
    expect(await getNameAudio(db)).toBeUndefined(); // clip gone
    expect(await getProfile(db)).toBeDefined(); // name kept
    await putNameAudio(db, { bytes: new Uint8Array([4]).buffer, mime: "audio/webm", durationMs: 500, recordedAt: 3 }); // a new clip
    await deleteProfile(db); // the grown-up's delete button
    expect(await getProfile(db)).toBeUndefined(); // name gone
    expect(await getNameAudio(db)).toBeUndefined(); // clip gone with it
    db.close(); // tidy up
  });

  it("saves and reads the child's picks", async () => {
    const db = await openWonderlingsDB(); // fresh v3 database
    expect(await getChoices(db)).toEqual({}); // nothing picked yet
    await putChoice(db, "theme", "theme.autumn"); // pick a theme
    await putChoice(db, "theme", "theme.calm"); // change it
    await putChoice(db, "background", "background.journey"); // pick a background
    expect(await getChoices(db)).toEqual({ theme: "theme.calm", background: "background.journey" }); // latest picks only
    db.close(); // tidy up
  });
});
