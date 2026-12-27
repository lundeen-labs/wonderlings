import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { bktParamsFor, createSession, type Session } from "./session";
import { updateBkt, initBkt, isMastered } from "../mastery/bkt";
import { CONTENT } from "../content/index";
import { prerequisitesOf } from "../mastery/dag"; // a root skill has none
import { getOwnedRewards, getMastery, openWonderlingsDB } from "../persistence/db"; // read saved rewards back
import { importSnapshot } from "../persistence/transfer"; // restore an old backup
import { addChild, openChildDB } from "../persistence/children"; // a second child on the device
import type { Activity } from "../core/types";

const open: Session[] = [];
const track = (s: Session): Session => (open.push(s), s);

beforeEach(async () => {
  await deleteDB("mathlings");
});
afterEach(() => {
  // Close every connection opened during the test so the next deleteDB doesn't block.
  while (open.length) open.pop()!.close();
});

describe("session loop", () => {
  it("serves a playable item to a brand-new learner (cold start)", async () => {
    const s = track(await createSession());
    const first = s.current();
    expect(first).not.toBeNull();
    // A cold-start learner can only be served a root (no-prerequisite) skill.
    // Equal candidates are drawn at random (mastery/select.ts), so any root will do: counting or repeating patterns.
    for (const skill of first?.skills ?? []) expect(prerequisitesOf(skill), skill).toEqual([]);
  });

  it("opens a place on the same first board whatever the tie-break draws (ties are drawn only after it)", async () => {
    const opening = async (rand: () => number) => {
      const s = track(await createSession(undefined, "toucan_treetops", undefined, true, rand));
      const id = s.current()?.id;
      s.close();
      await deleteDB("mathlings");
      return id;
    };
    const low = await opening(() => 0);
    expect(low).toBe(await opening(() => 0.999));
    expect(low?.startsWith("tt:copy:"), low).toBe(true); // Palette's pattern strip, her place's first board
  });

  it("advances to a different item after a correct answer", async () => {
    const s = track(await createSession());
    const first = s.current();
    expect(first).not.toBeNull();
    await s.submit({ correct: true });
    const second = s.current();
    expect(second).not.toBeNull();
    expect(second?.id).not.toBe(first?.id);
  });

  it("logs a board's strategy tag with the attempt, and leaves it off when there is none", async () => {
    const s = track(await createSession());
    await s.submit({ correct: true, strategy: "made-ten-first" }); // a tagged answer (mastery/strategy.ts)
    await s.submit({ correct: true }); // an untagged answer
    s.close();
    const db = await openWonderlingsDB();
    const rows = await db.getAll("attempts");
    db.close();
    expect(rows.map((r) => r.strategy)).toEqual(["made-ten-first", undefined]);
    expect(Object.hasOwn(rows[1], "strategy")).toBe(false); // a tag, never an empty field
  });

  it("awards (and persists) a Wonderling once a skill is mastered", async () => {
    const s = track(await createSession());
    const earnedIds = new Set<string>();
    // Repeated correct answers drive the root counting skill past the mastery
    // threshold; the first skill mastered is number_sense.count -> "tally".
    for (let i = 0; i < 40; i += 1) {
      const fresh = await s.submit({ correct: true });
      for (const m of fresh) earnedIds.add(m.id);
      if (earnedIds.has("tally")) break;
    }
    expect(earnedIds.has("tally")).toBe(true);
    expect(s.owned().has("tally")).toBe(true);

    // The award persisted: a fresh session reads it back from the collection store.
    s.close();
    const s2 = track(await createSession());
    expect(s2.owned().has("tally")).toBe(true);
  });

  it("saves the rewards a mastered skill earns: its character and its sticker, once each", async () => {
    const s = track(await createSession()); // a new learner
    for (let i = 0; i < 40 && !s.owned().has("tally"); i += 1) await s.submit({ correct: true }); // master counting
    s.close(); // done playing
    const db = await openWonderlingsDB(); // read the store directly
    const owned = await getOwnedRewards(db); // every reward saved
    db.close(); // tidy up
    const ids = owned.map((r) => r.id); // their ids
    expect(ids).toContain("tally"); // the Wonderling, as an owned character
    expect(ids).toContain("sticker.skill.tally"); // the counting sticker
    expect(new Set(ids).size).toBe(ids.length); // nothing saved twice
  });

  it("scopes the pool to a region when a regionId is given", async () => {
    // Balance Bay's only skill (equality.relation) is locked at cold start, so a
    // region-scoped cold-start session has nothing playable there.
    const bay = track(await createSession(undefined, "balance_bay"));
    expect(bay.current()).toBeNull();
    // Number Meadow's root skill is unlocked, so it serves an item.
    const meadow = track(await createSession(undefined, "number_meadow"));
    expect(meadow.current()).not.toBeNull();
  });

  it("scopes the pool to a live place of another open land (the Coral Reef) by its story skills", async () => {
    const beach = track(await createSession(undefined, "shell_beach", undefined, true)); // the grown-up's open-everything unlock, as the app runs
    const item = beach.current();
    expect(item?.place).toBe("shell_beach"); // a Shell Beach item, played with Shelly
    expect(item?.skills.some((sk) => sk === "subtraction.take_away_10" || sk === "subtraction.part_whole")).toBe(true);
  });

  it("saves a Coral Reef skill's sticker when it is mastered at Shell Beach (no Wonderling: they are the Jungle's)", async () => {
    const s = track(await createSession(undefined, "shell_beach", undefined, true)); // play Shell Beach, as the app runs
    for (let i = 0; i < 60 && (s.mastery()["subtraction.take_away_10"]?.pKnown ?? 0) < 0.95; i += 1) await s.submit({ correct: true }); // master taking away
    expect(s.mastery()["subtraction.take_away_10"].pKnown).toBeGreaterThanOrEqual(0.95); // mastered
    s.close(); // done playing
    const db = await openWonderlingsDB(); // read the store directly
    const ids = (await getOwnedRewards(db)).map((r) => r.id); // every reward saved
    db.close(); // tidy up
    expect(ids).toContain("sticker.skill.subtraction.take_away_10"); // the taking-away sticker
    expect(ids.filter((id) => !id.startsWith("sticker.") && !id.startsWith("theme."))).toEqual([]); // no character or background: Wonderlings stay in the Jungle
  });

  it("scopes the pool to Coral Garden, whose story problems and three schools play on their own boards", async () => {
    const garden = track(await createSession(undefined, "coral_garden", undefined, true)); // the grown-up's open-everything unlock, as the app runs
    const item = garden.current();
    expect(item?.place).toBe("coral_garden"); // a Coral Garden item, played with Clementine
    expect(["bar_model", "add_three"]).toContain(item?.type);
  });

  it("resurfaces mastered skills for spaced review after time passes (no dead-end)", async () => {
    const DAY = 86_400_000;
    const T0 = 1_000_000_000_000;
    let clock = T0;
    const now = () => clock;

    // Master the whole Number Meadow region (count → cardinality → compare).
    const s1 = track(await createSession(undefined, "number_meadow", now));
    for (let i = 0; i < 60; i += 1) {
      await s1.submit({ correct: true });
    }
    const skills = ["number_sense.count", "number_sense.cardinality", "number_sense.compare"] as const;
    for (const skill of skills) expect(s1.mastery()[skill].pKnown).toBeGreaterThanOrEqual(0.95);
    // Nothing is due right now, but the finished region still serves stretch practice
    // from its mastered skills instead of a dead end.
    expect(s1.current()).not.toBeNull();
    s1.close();

    // Come back two months later. Retention has decayed below the review bar, so
    // a fresh session must resurface review instead of dead-ending forever.
    clock = T0 + 60 * DAY;
    const s2 = track(await createSession(undefined, "number_meadow", now));
    expect(s2.current()).not.toBeNull();
  });

  it("plays endless adaptive items across a finished place's kinds of board, with a level that never drops", async () => {
    let seed = 11;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const s = track(await createSession(undefined, "jaguar_rocks", undefined, true, rand));
    expect(s.ladder()).toBeNull(); // a place's own items first
    for (let i = 0; i < 150 && !s.current()?.id.startsWith("endless:"); i += 1) await s.submit({ correct: true });
    expect(s.current()?.id.startsWith("endless:jaguar_rocks/"), "endless play begins once the place is mastered").toBe(true);
    const kinds = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      const item = s.current();
      expect(item?.id.startsWith("endless:jaguar_rocks/"), item?.id).toBe(true);
      expect(item?.place).toBe("jaguar_rocks"); // still Sage's rock, with its own guide and board
      kinds.add(item!.id.split(":")[1]);
      await s.submit({ correct: true });
    }
    expect(kinds.size).toBeGreaterThanOrEqual(3); // its kinds of board take turns
    const level = s.ladder()?.level ?? 0;
    expect(level).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < 3; i += 1) await s.submit({ correct: false }); // misses lower the hidden tier only
    expect(s.ladder()?.level).toBe(level);
  });

  it("raises mastery on the answered skill and persists across reload", async () => {
    const s1 = track(await createSession());
    const skill = s1.current()!.skills[0];
    const before = s1.mastery()[skill]?.pKnown ?? 0;
    await s1.submit({ correct: true });
    const after = s1.mastery()[skill].pKnown;
    expect(after).toBeGreaterThan(before);
    s1.close();

    // A fresh session reads the persisted mastery back.
    const s2 = track(await createSession());
    expect(s2.mastery()[skill].pKnown).toBeCloseTo(after, 10);
  });

  it("does not master a skill from three right answers on one easy item; it climbs the skill first", async () => {
    const s1 = track(await createSession(undefined, "number_meadow", undefined, true));
    const seen: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      seen.push(s1.current()!.id);
      await s1.submit({ correct: true });
    }
    expect(new Set(seen).size).toBe(3);
    expect(s1.mastery()["number_sense.count"].pKnown).toBeLessThan(0.95);
  });

  it("treats a true-or-false seesaw as a coin flip: two lucky right answers do not master its skill", () => {
    const judge = CONTENT.find((c) => c.type === "balance_equation" && c.missing === "neither");
    if (!judge) throw new Error("no true-or-false item");
    expect(bktParamsFor(judge).pGuess).toBe(0.5);
    const twice = updateBkt(updateBkt(initBkt(), true, bktParamsFor(judge)), true, bktParamsFor(judge));
    expect(isMastered(twice)).toBe(false);
    expect(twice.pKnown).toBeLessThan(0.7); // not even past the concrete-to-pictorial step
    const box = CONTENT.find((c) => c.type === "balance_equation" && c.missing !== "neither");
    if (!box) throw new Error("no box item");
    expect(bktParamsFor(box).pGuess).toBe(0.1); // loading a pan is not a guess
  });

  it("predicts mastery with the same rule it records", async () => {
    const s1 = track(await createSession(undefined, "number_meadow", undefined, true));
    for (let i = 0; i < 30 && s1.current(); i += 1) {
      const predicted = s1.wouldMaster(true);
      const before = new Set(Object.keys(s1.mastery()).filter((k) => s1.mastery()[k as never].pKnown >= 0.95));
      await s1.submit({ correct: true });
      const after = Object.keys(s1.mastery()).filter((k) => s1.mastery()[k as never].pKnown >= 0.95 && !before.has(k));
      expect(predicted).toBe(after.length > 0);
    }
  });
});

// Each idea lives in exactly one place (docs/curriculum/land-alignment.md, 2026-12-10): what a
// region-scoped session actually serves, over many answers, right and wrong.
describe("each place serves only its own idea", () => {
  async function served(regionId: string, answers = 80): Promise<Activity[]> {
    const s = track(await createSession(undefined, regionId, () => 1_000_000, true)); // grown-up bypass: every lock open
    const out: Activity[] = [];
    for (let i = 0; i < answers; i += 1) {
      const item = s.current();
      if (item === null) break;
      out.push(item);
      await s.submit({ correct: i % 3 !== 2 }); // mostly right, sometimes not
    }
    s.close();
    await deleteDB("mathlings");
    return out;
  }

  it("Lily Pond serves no subtraction facts", async () => {
    const items = await served("fact_forest");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.skills, item.id).not.toContain("subtraction.within_20");
      if (item.type === "fact_recall") expect(item.fact[1], item.id).toBe("+");
    }
  });

  it("Seesaw River serves no plain a + b = ? sums", async () => {
    const items = await served("balance_bay");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      if (item.type !== "balance_equation") continue;
      expect(item.missing === "neither" || item.unknown !== undefined, item.id).toBe(true);
    }
  });

  it("Banana Grove serves only hops from 0 and hops of one", async () => {
    const items = await served("number_meadow", 120);
    for (const item of items) {
      if (item.type !== "number_line_jump") continue;
      expect(item.start === 0 || Math.abs(item.target - item.start) === 1, item.id).toBe(true);
    }
  });

  it("no session serves an item whose skill belongs to an unopened land", async () => {
    for (const region of ["number_meadow", "fact_forest", "place_valley", "balance_bay"]) {
      for (const item of await served(region, 40)) {
        for (const skill of item.skills) {
          expect(["subtraction.within_20", "operations.join_separate_10"], `${region} ${item.id}`).not.toContain(skill);
        }
      }
    }
  });

  it("loads a save made before the move: old skills, old item ids, old answers", async () => {
    const db = await openWonderlingsDB();
    await importSnapshot(db, {
      version: 2,
      mastery: [
        { skill: "fluency.add_within_20", pKnown: 0.7, lastSeenAt: 500 },
        { skill: "equality.relation", pKnown: 0.4, lastSeenAt: 500 },
        { skill: "number_sense.count", pKnown: 0.97, lastSeenAt: 500 },
      ],
      facts: [{ factId: "fact:7-3", stability: 3, difficulty: 5, lastReviewedAt: 100, dueAt: 200, reps: 2 }], // a subtraction fact, now waiting
      collection: [{ id: "tally", unlockedAt: 9 }],
      attempts: [
        { activityId: "fact:7-3", skills: ["fluency.add_within_20"], correct: true, predicted: 0.6, ts: 100 }, // old tag
        { activityId: "balance:2+3:r", skills: ["equality.relation"], correct: true, predicted: 0.5, ts: 200 }, // an item that is gone
        { activityId: "balance:2+3:l", skills: ["equality.relation"], correct: false, predicted: 0.5, ts: 300 }, // gone too: "? + 3 = 5" has a new id
        { activityId: "number_line_jump:2-5", skills: ["number_sense.count"], correct: true, predicted: 0.7, ts: 400 }, // a big hop, now waiting
      ],
    });
    expect(await getMastery(db, "equality.relation")).toMatchObject({ pKnown: 0.4 }); // the old skill ids keep their progress
    db.close();
    for (const region of ["number_meadow", "fact_forest", "balance_bay"]) {
      const s = track(await createSession(undefined, region, () => 1_000_000, true, () => 0.999)); // ties keep the first item, as before ties were drawn
      const item = s.current();
      expect(item, region).not.toBeNull();
      expect(s.mastery()["number_sense.one_more_less"], "a new skill starts at the prior").toBeUndefined();
      expect(s.owned().has("tally")).toBe(true);
      await s.submit({ correct: true });
      s.close();
    }
  });
  it("an old save's due subtraction fact comes back for review at Kelp Forest", async () => {
    const db = await openWonderlingsDB();
    await importSnapshot(db, {
      version: 2,
      mastery: [{ skill: "subtraction.within_20", pKnown: 0.97, lastSeenAt: 100 }],
      facts: [{ factId: "fact:7-3", stability: 3, difficulty: 5, lastReviewedAt: 100, dueAt: 200, reps: 2 }],
      collection: [],
      attempts: [{ activityId: "fact:7-3", skills: ["fluency.add_within_20"], correct: true, predicted: 0.6, ts: 100 }],
    });
    db.close();
    const s = track(await createSession(undefined, "kelp_forest", () => 30 * 86_400_000, true));
    const seen: string[] = [];
    for (let i = 0; i < 12 && s.current(); i++) {
      seen.push(s.current()?.id ?? "");
      await s.submit({ correct: true });
    }
    expect(seen).toContain("fact:7-3");
  });

  it("an old save's subtraction facts, logged under adding, are no evidence for adding's range", async () => {
    const db = await openWonderlingsDB();
    await importSnapshot(db, {
      version: 2,
      mastery: [
        { skill: "fluency.add_within_20", pKnown: 0.94, lastSeenAt: 500 },
        { skill: "fluency.make_ten", pKnown: 0.99, lastSeenAt: 500 },
      ],
      facts: [],
      collection: [],
      attempts: [
        // Four subtraction facts answered right while they were tagged fluency.add_within_20, and one hard adding fact.
        ...["fact:7-3", "fact:12-5", "fact:18-9", "fact:20-10", "fact:10+9"].map((activityId, i) => ({
          activityId,
          skills: ["fluency.add_within_20"],
          correct: true,
          predicted: 0.6,
          ts: 100 + i,
        })),
      ],
    });
    db.close();
    const s = track(await createSession(undefined, "fact_forest", () => 1_000_000, true));
    const item = s.current();
    expect(item?.skills).toEqual(["fluency.add_within_20"]); // making ten is mastered, so adding is the fringe
    // One more right adding fact would be two current items of adding, not the four the range needs.
    expect(s.wouldMaster(true)).toBe(false);
  });
});

describe("session loop with two children", () => {
  it("writes child 2's answers to child 2's database only, never child 1's mastery or attempts", async () => {
    await deleteDB("mathlings.child.child-2");
    const device = await openWonderlingsDB();
    await device.put("mastery", { skill: "number_sense.count", pKnown: 0.9 });
    const db2 = await openChildDB(await addChild(device));
    const s = await createSession(db2);
    const item = s.current();
    expect(item).not.toBeNull();
    await s.submit({ correct: true });
    expect(await db2.count("attempts")).toBe(1);
    expect(await device.count("attempts")).toBe(0);
    expect(await device.getAll("mastery")).toEqual([{ skill: "number_sense.count", pKnown: 0.9 }]);
    db2.close();
    device.close();
    await deleteDB("mathlings.child.child-2");
  });
});
