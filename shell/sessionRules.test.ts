import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { createSession, type Session } from "./session";
import { getAllAttempts, openWonderlingsDB, putMastery } from "../persistence/db";
import { getChecks, getLevels, putCheck, putLearner, putLevelRow } from "../persistence/learner";
import { legacyReviewDueAt } from "../rules/checks";
import { R } from "../rules/constants";
import { initBkt } from "../mastery/bkt";
import type { AttemptKind } from "../core/types";
import { openLevelBook } from "./sessionLevels";

const DAY = 86_400_000;
const T0 = 1_000_000_000_000;
const open: Session[] = [];
const track = (s: Session): Session => (open.push(s), s);

beforeEach(async () => {
  await deleteDB("mathlings");
});
afterEach(() => {
  while (open.length) open.pop()!.close();
});

/** Answer until the current question is of `kind` (or give up), answering right. */
async function until(s: Session, kind: AttemptKind, limit = 80): Promise<boolean> {
  for (let i = 0; i < limit && s.current(); i += 1) {
    if (s.served()?.kind === kind) return true;
    await s.submit({ correct: true });
  }
  return s.served()?.kind === kind;
}

describe("the session plays by the step 3 rules", () => {
  it("opens a new skill with a worked example and its near twin, twice, then plays the skill itself", async () => {
    const s = track(await createSession(undefined, "number_meadow", () => T0, true, Math.random, { workedRounds: true }));
    const kinds: AttemptKind[] = [];
    for (let i = 0; i < 3; i += 1) {
      const info = s.served();
      kinds.push(info!.kind);
      if (info!.kind === "twin") {
        expect(info!.workedExample?.id).not.toBe(s.current()!.id); // the example is worked, the child plays its twin
        expect(info!.workedExample?.skills).toEqual(s.current()!.skills);
      }
      await s.submit({ correct: true });
    }
    expect(kinds.slice(0, R.NEW_SKILL_WORKED_ROUNDS)).toEqual(["twin", "twin"]);
    expect(kinds[R.NEW_SKILL_WORKED_ROUNDS]).not.toBe("twin");
  });

  it("serves no worked rounds unless asked (off in the app until the teacher step)", async () => {
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    expect(s.served()?.kind).toBe("practice");
    expect(s.served()?.workedExample).toBeUndefined();
  });

  it("opens on the place's own board even when a check is due, then serves the check", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.99 }); // no last-seen time: its check is due now
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    expect(s.served()?.kind).toBe("practice");
    await s.submit({ correct: true });
    expect(s.served()?.kind).toBe("check");
  });

  it("logs every attempt with its kind", async () => {
    const s = track(await createSession(undefined, "number_meadow", () => T0, true, Math.random, { workedRounds: true }));
    for (let i = 0; i < 4; i += 1) await s.submit({ correct: true });
    const db = await openWonderlingsDB();
    const kinds = (await getAllAttempts(db)).map((a) => a.kind);
    db.close();
    expect(kinds.slice(0, 2)).toEqual(["twin", "twin"]);
    expect(kinds.every((k) => k !== undefined)).toBe(true);
  });

  it("a thinking answer never moves the level, and its board answer still counts as practice", async () => {
    const db = await openWonderlingsDB();
    await putLearner(db, { gradePicked: "K" });
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    expect(await until(s, "thinking")).toBe(true);
    expect(s.served()?.thinking?.line).toMatch(/^(Guess first|Show why|Compare two|Change one thing|Find the mistake): ./);
    const peek = await openWonderlingsDB();
    const skill = s.current()!.skills[0];
    const levels = await getLevels(peek);
    const pBefore = s.mastery()[skill]?.pKnown ?? initBkt().pKnown;
    await s.submit({ correct: false });
    expect(await getLevels(peek)).toEqual(levels); // the level never moves
    peek.close();
    expect(s.mastery()[skill]?.pKnown).toBeLessThan(pBefore); // the miss still teaches the engine
  });

  it("a skill that reaches step one gets its 3-question check in 7 days, and the check comes back then", async () => {
    let clock = T0;
    const s1 = track(await createSession(undefined, "number_meadow", () => clock, true));
    for (let i = 0; i < 80 && (s1.mastery()["number_sense.count"]?.pKnown ?? 0) < 0.95; i += 1) await s1.submit({ correct: true });
    const db = await openWonderlingsDB();
    const row = (await getChecks(db)).find((r) => r.skill === "number_sense.count");
    db.close();
    expect(row?.stage).toBe("check3");
    expect(row?.dueAt).toBe(T0 + R.CHECK_FIRST_DAYS * DAY);
    s1.close();

    clock = T0 + R.CHECK_FIRST_DAYS * DAY;
    const s2 = track(await createSession(undefined, "number_meadow", () => clock, true));
    expect(await until(s2, "check", 10)).toBe(true);
    expect(s2.current()!.skills).toContain(s2.current()!.skills.find((k) => k.startsWith("number_sense")));
  });

  it("a failed 3-question check makes it a normal skill again: one right answer after it never re-holds it", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.99 }, T0 - 8 * DAY);
    await putCheck(db, { skill: "number_sense.count", stage: "check3", dueAt: T0 - DAY, right: 0, wrong: 1, heldAt: T0 - 8 * DAY, everHeld: true });
    for (const skill of ["number_sense.one_more_less", "number_sense.cardinality"]) {
      await putMastery(db, skill, { pKnown: 0.99 }, T0 - DAY);
      await putCheck(db, { skill, stage: "kept", dueAt: null, right: 0, wrong: 0, everHeld: true });
    }
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    expect(await until(s, "check", 10)).toBe(true);
    expect(s.current()!.skills).toContain("number_sense.count");
    await s.submit({ correct: false }); // the second miss: the check fails
    expect(s.mastery()["number_sense.count"].pKnown).toBeLessThan(0.95);
    for (let i = 0; i < 3 && s.current(); i += 1) await s.submit({ correct: true }); // three fresh rights: not yet four
    const peek = await openWonderlingsDB();
    const row = (await getChecks(peek)).find((r) => r.skill === "number_sense.count");
    peek.close();
    expect(s.mastery()["number_sense.count"].pKnown).toBeLessThan(0.95);
    expect(row).toMatchObject({ stage: "learning", failedAt: T0, everHeld: true });
  });

  it("an old save's mastered skill keeps its review date: a check row no later than the 14-day half-life's, mastery untouched", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.97 }, T0 - 3 * DAY);
    await putMastery(db, "future.skill", { pKnown: 0.99 }, T0 - 30 * DAY); // a skill this build does not know
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    const peek = await openWonderlingsDB();
    const rows = await getChecks(peek);
    const kept = await peek.get("mastery", "future.skill");
    peek.close();
    const count = rows.find((r) => r.skill === "number_sense.count");
    expect(count).toMatchObject({ stage: "check3", from: "legacy", everHeld: true });
    expect(count!.dueAt).toBe(Math.min(T0 - 3 * DAY + 7 * DAY, legacyReviewDueAt(0.97, T0 - 3 * DAY)));
    expect(rows.find((r) => r.skill === "future.skill")).toBeDefined();
    expect(kept).toMatchObject({ pKnown: 0.99, lastSeenAt: T0 - 30 * DAY });
    expect(s.mastery()["number_sense.count"].pKnown).toBe(0.97);
  });

  it("serves at most one due check in any five questions when there is new work", async () => {
    const db = await openWonderlingsDB();
    for (const skill of ["number_sense.count", "number_sense.cardinality"]) await putMastery(db, skill, { pKnown: 0.97 }, T0 - 60 * DAY);
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    const kinds: AttemptKind[] = [];
    for (let i = 0; i < 20 && s.current(); i += 1) {
      kinds.push(s.served()!.kind);
      await s.submit({ correct: i % 2 === 0 });
    }
    expect(kinds).toContain("check");
    for (let i = 0; i + 5 <= kinds.length; i += 1) {
      expect(kinds.slice(i, i + 5).filter((k) => k === "check" || k === "review").length).toBeLessThanOrEqual(1);
    }
  });

  it("keeps due checks to one in five at a finished place too, filling the gaps with stretch practice", async () => {
    const db = await openWonderlingsDB();
    for (const skill of ["number_sense.count", "number_sense.one_more_less", "number_sense.cardinality"]) {
      await putMastery(db, skill, { pKnown: 0.99 }, T0 - 30 * DAY);
      await putCheck(db, { skill, stage: "check3", dueAt: T0 - DAY, right: 0, wrong: 0, heldAt: T0 - 30 * DAY, everHeld: true });
    }
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    const kinds: AttemptKind[] = [];
    for (let i = 0; i < 15 && s.current(); i += 1) {
      kinds.push(s.served()!.kind);
      await s.submit({ correct: true });
    }
    expect(kinds).toContain("check");
    for (let i = 0; i + 5 <= kinds.length; i += 1) {
      expect(kinds.slice(i, i + 5).filter((k) => k === "check" || k === "review").length).toBeLessThanOrEqual(1);
    }
  });

  it("a drop lowers the saved level but keeps the peak shown, and is never reported", async () => {
    const db = await openWonderlingsDB();
    await putLearner(db, { gradePicked: "1" }); // plays from K.5 (one notch under 1st grade)
    db.close();
    const s = track(await createSession(undefined, "number_meadow", () => T0, true));
    expect(await until(s, "practice")).toBe(true);
    let reported = false;
    for (let i = 0; i < 6; i += 1) {
      await s.submit({ correct: false });
      reported ||= s.served()?.levelUp === true;
    }
    const peek = await openWonderlingsDB();
    const rows = await getLevels(peek);
    peek.close();
    expect(reported).toBe(false);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.peak).toBe("K.5");
    for (const r of rows) expect(r.level < "K.5").toBe(true);
  });
});

describe("shell/sessionLevels", () => {
  it("moves a skill up after 8 right at 85% or more, saving the new level as its peak", async () => {
    const db = await openWonderlingsDB();
    await putLearner(db, { gradePicked: "K" }); // plays from K.0
    const book = await openLevelBook(db, ["a"], [{ id: "p.gK", grade: "K", skill: "a", childThinks: "x" }]);
    const item = (n: number) => ({ id: `i${n}`, skills: ["a"] }) as never;
    const moves = [];
    for (let i = 0; i < 8; i += 1) moves.push(await book.record(item(i), true, T0 + i));
    expect(moves).toEqual([null, null, null, null, null, null, null, "up"]);
    expect(await getLevels(db)).toEqual([{ skill: "a", level: "K.5", setAt: T0 + 7, peak: "K.5" }]);
    expect(book.target()).toBe(1);
    expect(book.cost({ id: "z", skills: ["a"] } as never)).toBe(0);
    db.close();
  });
  it("carries the window over between visits: 5 right in one session and 3 in the next move the level up", async () => {
    const db = await openWonderlingsDB();
    await putLearner(db, { gradePicked: "K" }); // plays from K.0
    const rows = [{ id: "p.gK", grade: "K" as const, skill: "a", childThinks: "x" }];
    const item = (n: number) => ({ id: `i${n}`, skills: ["a"] }) as never;
    const first = await openLevelBook(db, ["a"], rows);
    for (let i = 0; i < 5; i += 1) expect(await first.record(item(i), true, T0 + i)).toBeNull();
    const log = Array.from({ length: 5 }, (_, i) => ({ activityId: `i${i}`, skills: ["a"], correct: true, ts: T0 + i, kind: "practice" }));
    const older = [{ activityId: "i9", skills: ["a"], correct: false, ts: T0 - 9 }]; // no kind: before the levels, never counted
    const second = await openLevelBook(db, ["a"], rows, [...older, ...log]);
    const moves = [];
    for (let i = 5; i < 8; i += 1) moves.push(await second.record(item(i), true, T0 + DAY + i));
    expect(moves).toEqual([null, null, "up"]);
    db.close();
  });

  it("leaves a level this build cannot read exactly as it is", async () => {
    const db = await openWonderlingsDB();
    await putLevelRow(db, { skill: "a", level: "9.9", setAt: 11, peak: "9.9", note: "later build" } as never);
    const book = await openLevelBook(db, ["a"], [{ id: "p.gK", grade: "K", skill: "a", childThinks: "x" }]);
    expect(await book.record({ id: "i1", skills: ["a"] } as never, false, T0)).toBeNull();
    expect(await book.record({ id: "i2", skills: ["a"] } as never, false, T0 + 1)).toBeNull();
    expect(await getLevels(db)).toEqual([{ skill: "a", level: "9.9", setAt: 11, peak: "9.9", note: "later build" }]);
    db.close();
  });

  it("reports climbing back to a level already reached as regained, never as up", async () => {
    const db = await openWonderlingsDB();
    await putLevelRow(db, { skill: "a", level: "K.0", setAt: 1, peak: "K.5", extra: 1 } as never); // dropped once from K.5
    const book = await openLevelBook(db, ["a"], [{ id: "p.gK", grade: "K", skill: "a", childThinks: "x" }]);
    const moves = [];
    for (let i = 0; i < 8; i += 1) moves.push(await book.record({ id: `i${i}`, skills: ["a"] } as never, true, T0 + i));
    expect(moves.at(-1)).toBe("regained");
    expect(await getLevels(db)).toEqual([{ skill: "a", level: "K.5", setAt: T0 + 7, peak: "K.5", extra: 1 }]); // other fields kept
    db.close();
  });
});
