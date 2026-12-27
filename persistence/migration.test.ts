import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, getAllFacts, getMastery, getProfile, getNameAudio, DB_NAME } from "./db";
import { importSnapshot } from "./transfer";
import { buildDbV1, buildDbV2, buildDbV3, buildDbV4, dumpStores, FUTURE_SKILL, openAsIs } from "./fixtures/oldDatabases";
import { importBackup } from "./transferDevice";
import { ensureFirstChild } from "./children";
import snapshotV1 from "./fixtures/snapshot-v1.json";
import snapshotV2 from "./fixtures/snapshot-v2.json";
import snapshotV3 from "./fixtures/snapshot-v3.json";
import snapshotV4 from "./fixtures/snapshot-v4.json";
import snapshotV5 from "./fixtures/snapshot-v5.json";

/** The stores a database had before the upgrade, with every row: none may change. */
async function before(build: (name: string) => Promise<void>) {
  await build("mathlings");
  const old = await openAsIs("mathlings");
  const rows = await dumpStores(old);
  old.close();
  return rows;
}

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence migration from real old databases", () => {
  for (const [label, build] of [["v1", buildDbV1], ["v2", buildDbV2], ["v3", buildDbV3], ["v4", buildDbV4]] as const) {
    it(`opens a ${label} database at today's version keeping every old row`, async () => {
      const old = await before(build);
      const db = await openWonderlingsDB();
      const now = await dumpStores(db as never);
      for (const [store, rows] of Object.entries(old)) expect(now[store]).toEqual(rows); // byte for byte
      expect(await getMastery(db, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 }); // the unknown skill stays
      if (label !== "v4") for (const store of ["learner", "levels", "children", "device"]) expect(now[store]).toEqual([]); // the v4 stores exist, empty
      expect(now.checks).toEqual([]); // the v5 store exists, empty: check rows are derived lazily at the first session
      expect(db.version).toBe(5);
      db.close();
    });
  }

  it("keeps the database name mathlings, so every shipped save is found", () => {
    expect(DB_NAME).toBe("mathlings");
  });

  it("copies a v1 or v2 install's Wonderlings into owned characters on the v3 step", async () => {
    await buildDbV2("mathlings");
    const db = await openWonderlingsDB();
    expect(await db.getAll("rewardsOwned")).toEqual([{ id: "tally", kind: "character", earnedAt: 1000 }]);
    db.close();
  });
});

describe("persistence restore from real old snapshot files", () => {
  it("imports the v1 file, turning SM-2 facts into DSR and keeping the unknown skill", async () => {
    const db = await openWonderlingsDB();
    await importSnapshot(db, snapshotV1);
    expect((await getAllFacts(db))[0]).toMatchObject({ factId: "fact:3+4", stability: 15, reps: 3, dueAt: 999 });
    expect(await getMastery(db, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 });
    db.close();
  });

  it("imports the v2 file with its attempt log", async () => {
    const db = await openWonderlingsDB();
    await importSnapshot(db, snapshotV2);
    expect((await db.getAll("attempts")).map((a) => a.ts)).toEqual([111, 222]);
    expect(await getMastery(db, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 });
    db.close();
  });

  it("imports the v3 file with the name, its recording, rewards and choices", async () => {
    const db = await openWonderlingsDB();
    await importSnapshot(db, snapshotV3);
    expect(await getProfile(db)).toEqual({ name: "Mia", updatedAt: 42 });
    expect([...new Uint8Array((await getNameAudio(db))?.bytes ?? new ArrayBuffer(0))]).toEqual([1, 2, 3, 4]);
    expect(await db.getAll("rewardsOwned")).toEqual([{ id: "sticker.first_steps", kind: "sticker", earnedAt: 44 }]);
    expect(await db.get("choices", "theme")).toBe("theme.ocean");
    expect(await getMastery(db, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 });
    db.close();
  });
});

describe("persistence restore from the device-wide snapshot files", () => {
  it("imports a v4 file: levels and the learner row, no checks", async () => {
    const device = await openWonderlingsDB();
    const [row] = await ensureFirstChild(device);
    await importBackup(device, { row, db: device }, snapshotV4);
    expect(await device.getAll("levels")).toEqual([{ skill: FUTURE_SKILL, level: "2.0", setAt: 51 }]);
    expect(await device.getAll("checks")).toEqual([]);
    device.close();
  });

  it("imports a v5 file: checks, attempt kinds and level peaks", async () => {
    const device = await openWonderlingsDB();
    const [row] = await ensureFirstChild(device);
    await importBackup(device, { row, db: device }, snapshotV5);
    expect(await device.getAll("levels")).toEqual([{ skill: FUTURE_SKILL, level: "1.5", setAt: 61, peak: "2.0" }]);
    expect(await device.getAll("checks")).toEqual([{ skill: FUTURE_SKILL, stage: "spot21", dueAt: 900, right: 0, wrong: 0, heldAt: 100, everHeld: true }]);
    expect((await device.getAll("attempts")).map((a) => a.kind)).toEqual(["check"]);
    device.close();
  });
});
