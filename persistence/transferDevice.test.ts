import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB, type IDBPDatabase } from "idb";
import { openWonderlingsDB, getMastery, getProfile, putMastery, putProfile, type WonderlingsDB } from "./db";
import { addChild, ensureFirstChild, listChildren, openChildDB, setActiveChild } from "./children";
import { getLearner, getLevels, putLearner, putLevel } from "./learner";
import type { ChildRow } from "./learnerTypes";
import { backupKind, exportBackup, importBackup } from "./transferDevice";
import { dumpStores, FUTURE_SKILL } from "./fixtures/oldDatabases";
import snapshotV1 from "./fixtures/snapshot-v1.json";
import snapshotV2 from "./fixtures/snapshot-v2.json";
import snapshotV3 from "./fixtures/snapshot-v3.json";

const NAMES = ["mathlings", "mathlings.child.child-2", "mathlings.child.child-3", "mathlings.child.child-4"];

/** Every connection a test opens, closed after it even when it fails (an open one would block the next deleteDB). */
const opened: IDBPDatabase<WonderlingsDB>[] = [];
const track = <T extends IDBPDatabase<WonderlingsDB>>(db: T): T => {
  opened.push(db);
  return db;
};

beforeEach(async () => {
  for (const name of NAMES) await deleteDB(name);
});

afterEach(() => {
  for (const db of opened.splice(0)) db.close();
});

/** A device with two children: child 1 ("Mia", one skill) and child 2 ("Leo", grade 3, a level, the unknown skill). */
async function twoChildren(): Promise<{ device: IDBPDatabase<WonderlingsDB>; two: ChildRow; db2: IDBPDatabase<WonderlingsDB> }> {
  const device = track(await openWonderlingsDB());
  await ensureFirstChild(device, 1);
  await putProfile(device, { name: "Mia", updatedAt: 1 });
  await putMastery(device, "number_sense.count", { pKnown: 0.9 });
  const two = await addChild(device, 2);
  const db2 = track(await openChildDB(two));
  await putProfile(db2, { name: "Leo", updatedAt: 2 });
  await putMastery(db2, FUTURE_SKILL, { pKnown: 0.3 });
  await putLearner(db2, { gradePicked: "3", heldLands: ["reef"] }, 5);
  await putLevel(db2, FUTURE_SKILL, "3.1", 6);
  return { device, two, db2 };
}

describe("persistence/transferDevice: an older file goes to the child the grown-up picks", () => {
  it("tells a one-child file from an every-child file before anything is written, and refuses a broken one", async () => {
    expect(backupKind(snapshotV1)).toBe("one");
    expect(backupKind(snapshotV3)).toBe("one");
    const { device } = await twoChildren();
    expect(backupKind(await exportBackup(device))).toBe("all");
    expect(() => backupKind({ version: 3 })).toThrow();
    device.close();
  });

  it("restores into a child who is not playing, through that child's own database, and leaves the playing child alone", async () => {
    const { device, two, db2 } = await twoChildren();
    const one = (await listChildren(device))[0];
    const before = await dumpStores(db2 as never);
    expect(await importBackup(device, { row: two, db: db2 }, snapshotV2, 9, { kind: "child", id: one.id })).toEqual({ kind: "one", childId: "child-1" });
    expect(await getMastery(device, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 }); // child 1 has the file's value
    expect(await dumpStores(db2 as never)).toEqual(before); // child 2, who is playing: byte for byte
    db2.close();
    device.close();
  });

  it("adds a new child with the file's progress and name, listed only after its database is written", async () => {
    const { device, two, db2 } = await twoChildren();
    const before1 = await dumpStores(device as never);
    const before2 = await dumpStores(db2 as never);
    expect(await importBackup(device, { row: two, db: db2 }, snapshotV3, 9, { kind: "new" })).toEqual({ kind: "one", childId: "child-3" });
    const rows = await listChildren(device);
    expect(rows.map((r) => r.id)).toEqual(["child-1", "child-2", "child-3"]);
    expect(rows[2].uid).toBeTruthy();
    const db3 = track(await openChildDB(rows[2]));
    expect(await getMastery(db3, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 });
    expect((await getProfile(db3))?.name).toBe("Mia"); // the name the v3 file carries
    expect(await dumpStores(db2 as never)).toEqual(before2); // the other children are untouched
    const after1 = await dumpStores(device as never);
    expect({ ...after1, children: undefined }).toEqual({ ...before1, children: undefined }); // only the list gained a row
    db2.close();
    device.close();
  });

  it("writes nothing when the chosen child is no longer on the device", async () => {
    const { device, two, db2 } = await twoChildren();
    const before = await dumpStores(device as never);
    await expect(importBackup(device, { row: two, db: db2 }, snapshotV1, 9, { kind: "child", id: "child-9" })).rejects.toThrow();
    expect(await dumpStores(device as never)).toEqual(before);
    db2.close();
    device.close();
  });
});

describe("persistence/transferDevice: older files restore into the playing child only", () => {
  for (const [label, file] of [["v1", snapshotV1], ["v2", snapshotV2], ["v3", snapshotV3]] as const) {
    it(`restores a ${label} file into child 2 and leaves child 1 untouched`, async () => {
      const { device, two, db2 } = await twoChildren();
      const before = await dumpStores(device as never);
      expect(await importBackup(device, { row: two, db: db2 }, file)).toEqual({ kind: "one", childId: "child-2" });
      expect(await getMastery(db2, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 }); // the file's value
      expect((await db2.getAllKeys("mastery")).sort()).toEqual(file.mastery.map((m) => m.skill).sort()); // replaced, not merged
      expect(await dumpStores(device as never)).toEqual(before); // child 1 and the device: byte for byte
      expect((await getLearner(db2)).gradePicked).toBe("3"); // an older file does not touch the learner row
      db2.close();
      device.close();
    });
  }
});

describe("persistence/transferDevice: v4 holds every child", () => {
  it("round-trips two children through a file and a wiped device", async () => {
    const { device, db2 } = await twoChildren();
    await setActiveChild(device, "child-2");
    const file = JSON.parse(JSON.stringify(await exportBackup(device)));
    expect(file.version).toBe(5);
    expect(file.activeChild).toBe("child-2");
    expect(file.children.map((c: { id: string }) => c.id)).toEqual(["child-1", "child-2"]);
    db2.close();
    device.close();
    for (const name of NAMES) await deleteDB(name);

    const fresh = track(await openWonderlingsDB());
    const [one] = await ensureFirstChild(fresh);
    expect(await importBackup(fresh, { row: one, db: fresh }, file)).toEqual({ kind: "all", childIds: ["child-1", "child-2"] });
    expect((await listChildren(fresh)).map((c) => c.id)).toEqual(["child-1", "child-2"]);
    expect(await getProfile(fresh)).toEqual({ name: "Mia", updatedAt: 1 });
    const back2 = track(await openChildDB((await listChildren(fresh))[1]));
    expect(await getProfile(back2)).toEqual({ name: "Leo", updatedAt: 2 });
    expect(await getMastery(back2, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.3 }); // unknown skill kept
    expect(await getLearner(back2)).toEqual({ gradePicked: "3", readAloud: "auto", heldLands: ["reef"], updatedAt: 5 });
    expect(await getLevels(back2)).toEqual([{ skill: FUTURE_SKILL, level: "3.1", setAt: 6 }]);
    back2.close();
    fresh.close();
  });

  it("never deletes a child the file lacks", async () => {
    const { device, two, db2 } = await twoChildren();
    const file = JSON.parse(JSON.stringify(await exportBackup(device)));
    const three = await addChild(device);
    const db3 = track(await openChildDB(three));
    await putMastery(db3, "number_sense.count", { pKnown: 0.5 });
    await importBackup(device, { row: two, db: db2 }, file);
    expect((await listChildren(device)).map((c) => c.id)).toEqual(["child-1", "child-2", "child-3"]);
    expect(await getMastery(db3, "number_sense.count")).toMatchObject({ pKnown: 0.5 });
    db3.close();
    db2.close();
    device.close();
  });

  it("adds another device's child-2 as a new child, never over this device's child-2", async () => {
    const { device, db2 } = await twoChildren(); // device A: Mia and Leo
    const fileA = JSON.parse(JSON.stringify(await exportBackup(device, { includeName: false })));
    db2.close();
    device.close();
    for (const name of NAMES) await deleteDB(name);

    const b = track(await openWonderlingsDB()); // device B: its own child 1 and child 2 (Alex)
    const [oneB] = await ensureFirstChild(b, 1);
    await putProfile(b, { name: "Sam", updatedAt: 1 });
    const alex = await addChild(b, 2);
    const alexDb = track(await openChildDB(alex));
    await putProfile(alexDb, { name: "Alex", updatedAt: 2 });
    await putMastery(alexDb, "number_sense.count", { pKnown: 0.99 });

    const result = await importBackup(b, { row: oneB, db: b }, fileA);
    expect(result).toEqual({ kind: "all", childIds: ["child-3", "child-4"] });
    expect((await listChildren(b)).map((c) => c.id)).toEqual(["child-1", "child-2", "child-3", "child-4"]);
    expect(await getProfile(b)).toEqual({ name: "Sam", updatedAt: 1 }); // B's child 1 untouched
    expect(await getProfile(alexDb)).toEqual({ name: "Alex", updatedAt: 2 }); // B's child 2 untouched
    expect(await getMastery(alexDb, "number_sense.count")).toMatchObject({ pKnown: 0.99 });
    const four = track(await openChildDB((await listChildren(b))[3]));
    expect(await getMastery(four, FUTURE_SKILL)).toMatchObject({ pKnown: 0.3 }); // A's child 2 arrived as child 4
    expect(await getLearner(four)).toMatchObject({ gradePicked: "3" });

    const again = await importBackup(b, { row: oneB, db: b }, fileA); // the same file again: matched by uid
    expect(again).toEqual({ kind: "all", childIds: ["child-3", "child-4"] });
    expect(await listChildren(b)).toHaveLength(4);
    four.close();
    alexDb.close();
    b.close();
  });

  it("adds a file child that has no uid as a new child", async () => {
    const { device, two, db2 } = await twoChildren();
    const file = JSON.parse(JSON.stringify(await exportBackup(device)));
    for (const child of file.children) delete child.uid;
    expect(await importBackup(device, { row: two, db: db2 }, file)).toEqual({ kind: "all", childIds: ["child-3", "child-4"] });
    expect(await getProfile(db2)).toEqual({ name: "Leo", updatedAt: 2 });
    db2.close();
    device.close();
  });

  it("keeps names only inside each child's profile", async () => {
    const { device, db2 } = await twoChildren();
    const file = await exportBackup(device);
    const withoutProfiles = file.children.map(({ profile: _p, ...rest }) => rest);
    const text = JSON.stringify({ ...file, children: withoutProfiles });
    expect(text).not.toContain("Mia");
    expect(text).not.toContain("Leo");
    expect(file.children.map((c) => c.profile?.name)).toEqual(["Mia", "Leo"]);
    db2.close();
    device.close();
  });

  it("rejects a file of a later version, writing nothing", async () => {
    const { device, two, db2 } = await twoChildren();
    const before = await dumpStores(db2 as never);
    await expect(importBackup(device, { row: two, db: db2 }, { version: 6, children: [] })).rejects.toThrow();
    expect(await dumpStores(db2 as never)).toEqual(before);
    db2.close();
    device.close();
  });
});
