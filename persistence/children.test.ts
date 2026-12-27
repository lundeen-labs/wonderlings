import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putMastery, getMastery } from "./db";
import * as children from "./children";
import { addChild, childDbName, ensureFirstChild, FIRST_CHILD_ID, getActiveChild, listChildren, openChildDB, setActiveChild } from "./children";

beforeEach(async () => {
  for (const name of ["mathlings", "mathlings.child.child-2", "mathlings.child.child-3"]) await deleteDB(name);
});

describe("persistence/children", () => {
  it("makes child 1 the existing mathlings database, once", async () => {
    const device = await openWonderlingsDB();
    const first = await ensureFirstChild(device, 7);
    expect(first).toEqual([{ id: FIRST_CHILD_ID, order: 0, dbName: "mathlings", createdAt: 7, uid: expect.any(String) }]);
    expect(await ensureFirstChild(device, 9)).toEqual(first); // idempotent
    device.close();
  });

  it("gives a uid to a listed child written before uids, once", async () => {
    const device = await openWonderlingsDB();
    await device.put("children", { id: FIRST_CHILD_ID, order: 0, dbName: "mathlings", createdAt: 1 });
    const [row] = await ensureFirstChild(device);
    expect(row.uid).toMatch(/.{16,}/);
    expect((await ensureFirstChild(device))[0].uid).toBe(row.uid); // kept on the next call
    device.close();
  });

  it("adds children in order, each with a database of its own and the full schema", async () => {
    const device = await openWonderlingsDB();
    const two = await addChild(device, 10);
    const three = await addChild(device, 11);
    expect(two).toEqual({ id: "child-2", order: 1, dbName: "mathlings.child.child-2", createdAt: 10, uid: expect.any(String) });
    expect(two.uid).not.toBe(three.uid);
    expect(three.id).toBe("child-3");
    expect((await listChildren(device)).map((c) => c.id)).toEqual(["child-1", "child-2", "child-3"]);
    const db2 = await openChildDB(two);
    expect([...db2.objectStoreNames].sort()).toEqual([...device.objectStoreNames].sort());
    db2.close();
    device.close();
  });

  it("keeps each child's progress in that child's own database", async () => {
    const device = await openWonderlingsDB();
    await putMastery(device, "number_sense.count", { pKnown: 0.9 }); // child 1
    const db2 = await openChildDB(await addChild(device));
    await putMastery(db2, "number_sense.count", { pKnown: 0.2 });
    expect(await getMastery(device, "number_sense.count")).toMatchObject({ pKnown: 0.9 });
    expect(await getMastery(db2, "number_sense.count")).toMatchObject({ pKnown: 0.2 });
    db2.close();
    device.close();
  });

  it("remembers the active child and falls back to child 1 for an id not on the list", async () => {
    const device = await openWonderlingsDB();
    await addChild(device);
    const list = await listChildren(device);
    expect((await getActiveChild(device, list)).id).toBe("child-1");
    await setActiveChild(device, "child-2");
    expect((await getActiveChild(device, list)).id).toBe("child-2");
    await setActiveChild(device, "child-99");
    expect((await getActiveChild(device, list)).id).toBe("child-1");
    device.close();
  });

  it("names databases without the child's name, and offers no way to delete a child", () => {
    expect(childDbName("child-1")).toBe("mathlings");
    expect(childDbName("child-4")).toBe("mathlings.child.child-4");
    expect(Object.keys(children).filter((k) => /delete|remove/i.test(k))).toEqual([]);
  });
});
