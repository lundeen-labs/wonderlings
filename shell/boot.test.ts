import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putMastery, putProfile, putSetting } from "../persistence/db";
import { saveSettings, DEFAULT_SETTINGS } from "../settings/settings";
import { bootDevice, gradeQuestionFor, loadChildState, loadChildSummaries, NAME_ASKED_KEY } from "./boot";
import { addChild, listChildren, openChildDB, setActiveChild } from "../persistence/children";
import { putCheck, putLearner } from "../persistence/learner";

beforeEach(async () => {
  for (const name of ["mathlings", "mathlings.child.child-2"]) await deleteDB(name);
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

  it("keeps a skill that failed its check among the helped ones, and reads an old save's undated mastered skill as due", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.94 }); // just failed its check
    await putCheck(db, { skill: "number_sense.count", stage: "learning", dueAt: null, right: 0, wrong: 0, everHeld: true, failedAt: 5 });
    await putMastery(db, "fluency.make_ten", { pKnown: 0.99 }); // mastered in a save with no last-seen time
    const state = await loadChildState(db);
    expect([...state.everHeld].sort()).toEqual(["fluency.make_ten", "number_sense.count"]);
    expect([...state.dueReview]).toEqual(["fluency.make_ten"]); // the same row the first session writes: due now
    db.close();
  });
});

describe("shell/boot bootDevice", () => {
  it("puts child 1 on the list of an install from before child profiles and opens it on the device connection", async () => {
    const old = await openWonderlingsDB();
    await putMastery(old, "number_sense.count", { pKnown: 0.8 });
    old.close();
    const booted = await bootDevice();
    expect(booted.active.id).toBe("child-1");
    expect(booted.db).toBe(booted.device); // child 1 is the device database itself
    expect(booted.children.map((c) => c.id)).toEqual(["child-1"]);
    expect(booted.state.mastery["number_sense.count"]).toEqual({ pKnown: 0.8 });
    booted.device.close();
  });

  it("opens the saved active child, and child 1 when that id is gone", async () => {
    const device = await openWonderlingsDB();
    const two = await addChild(device);
    const db2 = await openChildDB(two);
    await putProfile(db2, { name: "Leo", updatedAt: 1 });
    await putLearner(db2, { gradePicked: "not_sure" });
    db2.close();
    await setActiveChild(device, "child-2");
    expect(await loadChildSummaries(device, await listChildren(device))).toMatchObject([
      { id: "child-1", name: null, grade: null },
      { id: "child-2", name: "Leo", grade: "not_sure" },
    ]);
    device.close();

    const booted = await bootDevice();
    expect(booted.active.id).toBe("child-2");
    expect(booted.state.childName).toBe("Leo");
    booted.db.close();
    await setActiveChild(booted.device, "child-7");
    booted.device.close();

    const again = await bootDevice();
    expect(again.active.id).toBe("child-1");
    again.device.close();
  });
});

describe("shell/boot gradeQuestionFor", () => {
  it("asks only for a child who plays, has no grade and was never asked", async () => {
    const db = await openWonderlingsDB();
    expect(await gradeQuestionFor(db), "a fresh child is asked on first launch instead").toBe(false);
    await putMastery(db, "number_sense.count", { pKnown: 0.4 });
    expect(await gradeQuestionFor(db)).toBe(true);
    await putLearner(db, { gradeAsked: true });
    expect(await gradeQuestionFor(db), "asked once").toBe(false);
    await putLearner(db, { gradeAsked: false, gradePicked: "K" });
    expect(await gradeQuestionFor(db), "a grade is picked").toBe(false);
    db.close();
  });
});
