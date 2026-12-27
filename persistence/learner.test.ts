import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { GRADES } from "../core/grade";
import { openWonderlingsDB } from "./db";
import { DEFAULT_LEARNER, getChecks, getLearner, getLevels, LEARNER_KEY, playedGrade, putCheck, putLearner, putLevel } from "./learner";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/learner", () => {
  it("starts with grade not asked, read-aloud by grade, no held lands and no levels", async () => {
    const db = await openWonderlingsDB();
    expect(await getLearner(db)).toEqual({ gradePicked: null, readAloud: "auto", heldLands: [], updatedAt: 0 });
    expect(await getLevels(db)).toEqual([]);
    db.close();
  });

  it("accepts every grade and not sure, which plays as 1st grade", async () => {
    const db = await openWonderlingsDB();
    for (const g of [...GRADES, "not_sure"] as const) expect((await putLearner(db, { gradePicked: g })).gradePicked).toBe(g);
    expect(playedGrade("not_sure")).toBe("1");
    expect(playedGrade("3")).toBe("3");
    expect(playedGrade(null)).toBeNull();
    db.close();
  });

  it("changes one field and keeps the rest, including a field this build does not know", async () => {
    const db = await openWonderlingsDB();
    await db.put("learner", { ...DEFAULT_LEARNER, heldLands: ["reef"], futureField: 5 } as never, LEARNER_KEY);
    const row = await putLearner(db, { readAloud: "tap" }, 99);
    expect(row).toMatchObject({ readAloud: "tap", heldLands: ["reef"], futureField: 5, updatedAt: 99 });
    db.close();
  });

  it("adds a subject's start and warm-up to the ones already saved, never wiping another subject's", async () => {
    const db = await openWonderlingsDB();
    await putLearner(db, { subjectStart: { reading: "K.5" }, warmupDone: { reading: true } });
    const row = await putLearner(db, { subjectStart: { math: "1.0" }, warmupDone: { math: true } });
    expect(row.subjectStart).toEqual({ reading: "K.5", math: "1.0" });
    expect(row.warmupDone).toEqual({ reading: true, math: true });
    db.close();
  });

  it("keeps a level for a skill id this build does not know", async () => {
    const db = await openWonderlingsDB();
    await putLevel(db, "future.skill", "4.2", 3);
    expect(await getLevels(db)).toEqual([{ skill: "future.skill", level: "4.2", setAt: 3 }]);
    db.close();
  });

  it("keeps a level's peak and a skill's check row (v5)", async () => {
    const db = await openWonderlingsDB();
    await putLevel(db, "any.skill", "1.5", 10, "2.0");
    expect(await getLevels(db)).toEqual([{ skill: "any.skill", level: "1.5", setAt: 10, peak: "2.0" }]);
    const row = { skill: "any.skill", stage: "check3" as const, dueAt: 99, right: 1, wrong: 0, everHeld: true };
    await putCheck(db, row);
    expect(await getChecks(db)).toEqual([row]);
    db.close();
  });
});
