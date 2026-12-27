import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putCollected, putMastery } from "../persistence/db";
import { getLearner, putCheck, putLearner } from "../persistence/learner";
import { WONDERLINGS } from "../rewards/catalog";
import { LANDS, livePlaces } from "../story/lands";
import type { Land } from "../story/types";
import { syncHeldLands } from "./heldLands";

const jungle = LANDS.find((l) => l.id === "jungle") as Land;
const jungleSkills = [...new Set(livePlaces(jungle).flatMap((p) => p.skills))];

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("shell/heldLands syncHeldLands", () => {
  it("fills an old save's held lands from the progress it already has", async () => {
    const db = await openWonderlingsDB();
    for (const s of jungleSkills) await putMastery(db, s, { pKnown: 0.99 });
    expect((await getLearner(db)).heldLands).toEqual([]);
    expect(await syncHeldLands(db, 5)).toEqual(["jungle"]);
    const learner = await getLearner(db);
    expect(learner.heldLands).toEqual(["jungle"]);
    expect(learner.updatedAt).toBe(5);
    db.close();
  });

  it("counts Wonderlings earned and checks ever held, and never takes a held land away", async () => {
    const db = await openWonderlingsDB();
    const [first, ...rest] = jungleSkills;
    for (const s of rest) await putMastery(db, s, { pKnown: 0.99 });
    await putMastery(db, first, { pKnown: 0.3 }); // slipped after a review
    expect(await syncHeldLands(db)).toEqual([]);
    await putCheck(db, { skill: first, stage: "check3", dueAt: null, right: 0, wrong: 0, everHeld: true }); // held once
    expect(await syncHeldLands(db)).toEqual(["jungle"]);
    for (const s of jungleSkills) await putMastery(db, s, { pKnown: 0.1 });
    expect(await syncHeldLands(db), "a held land stays held").toEqual(["jungle"]);
    db.close();
  });

  it("counts a Wonderling earned as its skill held", async () => {
    const db = await openWonderlingsDB();
    const friend = WONDERLINGS.find((w) => jungleSkills.includes(w.skill));
    if (!friend) throw new Error("no Jungle Wonderling");
    for (const s of jungleSkills) await putMastery(db, s, { pKnown: s === friend.skill ? 0.2 : 0.99 });
    expect(await syncHeldLands(db)).toEqual([]);
    await putCollected(db, friend.id, 1);
    expect(await syncHeldLands(db)).toEqual(["jungle"]);
    db.close();
  });

  it("keeps ids a later build saved and writes nothing when no land is new", async () => {
    const db = await openWonderlingsDB();
    await putLearner(db, { heldLands: ["future_land"] }, 7);
    expect(await syncHeldLands(db, 9)).toEqual(["future_land"]);
    expect((await getLearner(db)).updatedAt).toBe(7);
    db.close();
  });
});
