import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { PLACEMENT_SEED_PKNOWN, WARMUP_ACKS, WARMUP_ITEMS, answerWarmup, finishWarmup, jungleSkills, placementSeeds, startWarmup, warmupItem } from "./placement";
import { needsPlacement } from "./firstLaunch";
import { initBkt, updateBkt } from "../mastery/bkt";
import { CPA_PROGRESS_MASTERY, MASTERY_THRESHOLD } from "../core/constants";
import { CONTENT } from "../content/index";
import { REGIONS } from "../rewards/catalog";
import { getAllAttempts, openWonderlingsDB, putMastery } from "../persistence/db";
import { getChecks, getLearner } from "../persistence/learner";
import { gradeOfLevel, levelText } from "../rules/level";
import { R } from "../rules/constants";
import { type GradePick, playStart, type WarmupState } from "../rules/warmup";

beforeEach(async () => {
  await deleteDB("mathlings");
});

/** Run the warm-up with scripted first-try outcomes; returns the items shown and the final state. */
function run(pick: GradePick, outcomes: boolean[]): { shown: string[]; state: WarmupState } {
  let state = startWarmup(pick);
  const shown: string[] = [];
  for (const ok of outcomes) {
    const item = warmupItem(state, shown);
    if (!item) break;
    shown.push(item.id);
    state = answerWarmup(state, ok);
  }
  return { shown, state };
}

describe("the math warm-up", () => {
  it("every question exists, is a Jungle item, and sits at its skill's grade", () => {
    const jungle = new Set(REGIONS.flatMap((r) => r.skills));
    const grade = new Map(jungleSkills().map((s) => [s.skill, s.grade]));
    for (const [level, ids] of Object.entries(WARMUP_ITEMS)) {
      for (const id of ids) {
        const item = CONTENT.find((c) => c.id === id);
        expect(item, id).toBeDefined();
        expect(item!.skills.every((s) => jungle.has(s)), id).toBe(true);
        expect(grade.get(item!.skills[0]), id).toBe(gradeOfLevel(Number(level)));
      }
    }
  });

  it("asks six questions, never the same one twice, whatever the answers", () => {
    for (const outcomes of [[true, true, true, true, true, true], [false, false, false, false, false, false], [true, false, true, false, true, false]]) {
      const { shown, state } = run("K", [...outcomes, true]);
      expect(shown).toHaveLength(R.WARMUP_QUESTIONS);
      expect(new Set(shown).size).toBe(shown.length);
      expect(state.done).toBe(true);
      expect(warmupItem(state, shown)).toBeNull();
    }
  });

  it("starts half a grade below the grade picked, with the gentle counting boards for a kindergartner", () => {
    expect(run("K", [true]).shown).toEqual(["ten_frame_build:3"]);
    expect(startWarmup("1").level).toBe(1); // K.5
    expect(startWarmup("not_sure").level).toBe(1); // not sure plays as 1st
    expect(startWarmup(null).level).toBe(1);
  });

  it("climbs a grade per right answer until the first turn, then half a grade", () => {
    const { state } = run("K", [true, true, false, true, false, true]);
    expect(state.level).toBe(4); // 0 -> 2 -> 4 -> (turn) 3 -> 4 -> 3 -> 4
  });

  it("never climbs past half a grade above its hardest questions: all right from K, 1st, 3rd or 5th starts no higher than the pick allows", () => {
    for (const pick of ["K", "1", "not_sure"] as const) expect(playStart(run(pick, Array(6).fill(true)).state.level), pick).toBeLessThanOrEqual(3); // ends at 2.0, plays from 1.5
    expect(run("3", Array(6).fill(true)).state.level).toBe(5); // a 3rd-grade pick keeps its own start, 2.5
    expect(run("5", Array(6).fill(true)).state.level).toBe(9); // a 5th-grade pick keeps 4.5: right answers on easier questions cannot raise it
  });

  it("simulates the same levels it has questions at (rules/constants.ts SIM.warmupLevels)", () => {
    expect([...R.SIM.warmupLevels]).toEqual(Object.keys(WARMUP_ITEMS).map(Number));
  });
});

describe("needsPlacement — the first-launch decision table", () => {
  const rows: [boolean, number, number, boolean][] = [
    // placementDone, masteryRows, attempts → show warm-up?
    [false, 0, 0, true],
    [false, 0, 3, false],
    [false, 2, 0, false],
    [false, 2, 3, false],
    [true, 0, 0, false],
    [true, 0, 3, false],
    [true, 2, 0, false],
    [true, 2, 3, false],
  ];
  it.each(rows)("placementDone=%s, mastery=%i, attempts=%i → %s", (placementDone, masteryRows, attempts, want) => {
    expect(needsPlacement({ placementDone, masteryRows, attempts })).toBe(want);
  });

  it("a finished math warm-up counts as placed", () => {
    expect(needsPlacement({ placementDone: false, warmupDone: true, masteryRows: 0, attempts: 0 })).toBe(false);
  });
});

describe("saving a finished warm-up", () => {
  it("the seed is exactly one correct BKT observation from the prior, below the CPA and mastery bars", () => {
    expect(PLACEMENT_SEED_PKNOWN).toBe(0.6);
    expect(updateBkt(initBkt(), true).pKnown).toBeCloseTo(PLACEMENT_SEED_PKNOWN, 10);
    expect(PLACEMENT_SEED_PKNOWN).toBeLessThan(CPA_PROGRESS_MASTERY);
    expect(PLACEMENT_SEED_PKNOWN).toBeLessThan(MASTERY_THRESHOLD - 0.3);
  });

  it("seeds exactly the Jungle skills wholly below the start", () => {
    const s = { pKnown: 0.6 };
    expect(placementSeeds(0)).toEqual({});
    expect(placementSeeds(1)).toEqual({});
    const k = Object.fromEntries(jungleSkills().filter((j) => j.grade === "K").map((j) => [j.skill, s]));
    expect(Object.keys(k)).toContain("number_sense.count");
    expect(placementSeeds(2)).toEqual(k);
  });

  it("saves math's start, the answers as warm-up attempts, the seeds with spot questions, and never lowers P(known)", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.9 });
    const { state } = run("1", [true, true, true, true, true, true]);
    const item = CONTENT.find((c) => c.id === "fact:5+3")!;
    const written = await finishWarmup(db, state, [{ item, correct: true }], 5_000);
    const learner = await getLearner(db);
    expect(learner.subjectStart?.math).toBe(levelText(state.level - 1));
    expect(learner.warmupDone?.math).toBe(true);
    expect((await getAllAttempts(db)).map((a) => [a.activityId, a.kind])).toEqual([["fact:5+3", "warmup"]]);
    expect(written["number_sense.count"]).toBeUndefined(); // 0.9 already: never lowered
    expect((await db.get("mastery", "number_sense.count"))?.pKnown).toBe(0.9);
    expect(Object.keys(written).length).toBeGreaterThan(0);
    for (const skill of Object.keys(written)) expect((await db.get("mastery", skill))?.lastSeenAt).toBeUndefined();
    const checks = await getChecks(db);
    expect(checks.length).toBe(Object.keys(placementSeeds(state.level - 1)).length);
    for (const c of checks) expect(c).toMatchObject({ stage: "probably", dueAt: 5_000, from: "warmup", everHeld: false });
    db.close();
  });
});

describe("acknowledgements", () => {
  it("never judge the answer and use no ability praise", () => {
    for (const ack of WARMUP_ACKS) {
      expect(ack).not.toMatch(/\b(wrong|right|correct|incorrect|oops|no|yes|smart|clever|genius|star|score|points?)\b/i);
    }
  });
});
