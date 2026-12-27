import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { createSession, type Session } from "./session";
import { getAllAttempts, openWonderlingsDB, putMastery } from "../persistence/db";
import { getLearner, putCheck, putLearner } from "../persistence/learner";
import { R } from "../rules/constants";
import type { CpaLevel } from "../core/types";

const T0 = 1_000_000_000_000;
const ALL: readonly CpaLevel[] = ["concrete", "pictorial", "abstract"];
const open: Session[] = [];
const track = (s: Session): Session => (open.push(s), s);

beforeEach(async () => {
  await deleteDB("mathlings");
});
afterEach(() => {
  while (open.length) open.pop()!.close();
});

async function withLearner(patch: Parameters<typeof putLearner>[1]): Promise<void> {
  const db = await openWonderlingsDB();
  await putLearner(db, patch);
  db.close();
}

describe("the closest row when a place has nothing at the child's level", () => {
  it("plays a place's highest row as review for a child above it (easier first)", async () => {
    await withLearner({ gradePicked: "3" });
    const s = track(await createSession(undefined, "place_valley", () => T0, true));
    for (let i = 0; i < 4; i += 1) {
      expect(s.served()?.kind).toBe("review");
      expect(s.current()?.skills).toContain("place_value.two_digit"); // the 1st-grade row, the closest to 3rd grade
      await s.submit({ correct: true });
    }
  });

  it("plays a place's lowest row as new practice for a child below it", async () => {
    await withLearner({ gradePicked: "K" });
    const s = track(await createSession(undefined, "balance_bay", () => T0, true));
    expect(s.served()?.kind).toBe("practice");
    expect(s.current()?.skills).toContain("equality.relation");
  });

  it("plays as before when the place has the child's level", async () => {
    await withLearner({ gradePicked: "K" });
    const s = track(await createSession(undefined, "place_valley", () => T0, true));
    expect(s.served()?.kind).toBe("practice");
  });
});

describe("offers after misses and the skill underneath", () => {
  it("offers nothing on a first miss, then the picture version, then (on objects) the skill underneath", async () => {
    await withLearner({ gradePicked: "1" });
    const s = track(await createSession(undefined, "place_valley", () => T0, true));
    while (!s.current()?.skills.includes("place_value.two_digit")) await s.submit({ correct: true });
    expect(s.offerOnMiss("abstract")).toBeNull(); // no earlier miss on this skill
    await s.submit({ correct: false });
    expect(s.current()?.skills).toContain("place_value.two_digit");
    expect(s.offerOnMiss("abstract")).toEqual({ kind: "picture", level: "pictorial" });
    expect(s.offerOnMiss("concrete")).toEqual({ kind: "underneath", skill: "place_value.teen" });
  });

  it("taking the skill underneath records the miss, then plays up to 3 of its questions as review", async () => {
    await withLearner({ gradePicked: "1" });
    const s = track(await createSession(undefined, "place_valley", () => T0, true));
    while (!s.current()?.skills.includes("place_value.two_digit")) await s.submit({ correct: true });
    const missed = s.current()!.id;
    await s.takeUnderneath();
    for (let i = 0; i < R.UNDERNEATH_QUESTIONS; i += 1) {
      expect(s.served()?.kind).toBe("review");
      expect(s.current()?.skills).toContain("place_value.teen");
      await s.submit({ correct: true });
    }
    expect(s.current()?.skills).not.toContain("place_value.teen");
    const db = await openWonderlingsDB();
    const log = await getAllAttempts(db);
    db.close();
    expect(log.find((a) => a.activityId === missed)?.correct).toBe(false);
  });
});

describe("objects, pictures, numbers inside a skill", () => {
  it("starts on objects and moves a stage every 3 first-try rights, when the board draws them", async () => {
    await withLearner({ gradePicked: "K" });
    const s = track(await createSession(undefined, "place_valley", () => T0, true, Math.random, { renderable: () => ALL }));
    const skill = s.current()!.skills[0];
    expect(s.served()?.cpa).toBe("concrete");
    let rights = 0;
    for (let i = 0; i < 40 && rights < R.CPA_STEP_AFTER_RIGHT; i += 1) {
      if (s.current()!.skills[0] === skill && s.served()?.kind === "practice") rights += 1;
      await s.submit({ correct: true });
    }
    while (s.current()!.skills[0] !== skill) await s.submit({ correct: true });
    expect(s.served()?.cpa).not.toBe("concrete");
  });

  it("keeps a board that draws one stage on that stage", async () => {
    const s = track(await createSession(undefined, "place_valley", () => T0, true));
    expect(s.served()?.cpa).toBe(s.current()!.cpa);
  });
});

describe("practice rounds", () => {
  it("offers a held facts skill once after 4 questions, serves fact questions inside, then shows only the count", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "fluency.add_within_20", { pKnown: 0.99 }, T0);
    await putCheck(db, { skill: "fluency.add_within_20", stage: "kept", dueAt: null, right: 0, wrong: 0, everHeld: true });
    db.close();
    let t = T0;
    const s = track(await createSession(undefined, "fact_forest", () => t, true));
    for (let i = 0; i < 30 && !s.round().offer; i += 1) await s.submit({ correct: true });
    expect(s.round().offer).toEqual({ skill: "fluency.add_within_20", lastCount: null });
    s.answerRound(true);
    expect(s.round().active).toBe(true);
    let n = 0;
    while (s.round().active) {
      expect(s.served()?.kind).toBe("round");
      expect(s.current()?.type).toBe("fact_recall");
      t += 5_000;
      n += 1;
      await s.submit({ correct: true });
    }
    expect(n).toBeLessThanOrEqual(R.ROUND_MAX_QUESTIONS);
    expect(s.round().done).toEqual({ count: n });
    s.seenRoundCount();
    expect(s.round().done).toBeNull();
    const db2 = await openWonderlingsDB();
    expect((await getLearner(db2)).lastRoundCount?.["fluency.add_within_20"]).toBe(n);
    db2.close();
  });

  it("never offers a round for a skill not held, or twice in a visit", async () => {
    const s = track(await createSession(undefined, "fact_forest", () => T0, true));
    for (let i = 0; i < 12; i += 1) await s.submit({ correct: false }); // nothing held
    expect(s.round().offer).toBeNull();
    const db = await openWonderlingsDB();
    await putMastery(db, "fluency.add_within_20", { pKnown: 0.99 }, T0);
    db.close();
    const t = track(await createSession(undefined, "fact_forest", () => T0, true));
    for (let i = 0; i < 30 && !t.round().offer; i += 1) await t.submit({ correct: true });
    t.answerRound(false); // "not now"
    for (let i = 0; i < 20; i += 1) {
      expect(t.round().offer).toBeNull();
      await t.submit({ correct: true });
    }
  });
});
