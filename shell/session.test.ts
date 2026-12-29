import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { bktParamsFor, createSession, ROUND_SIZE, type Session } from "./session";
import { getOwnedRewards, openWonderlingsDB } from "../persistence/db"; // read saved rewards back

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
    expect(first?.skills).toContain("number_sense.count");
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

  it("awards (and persists) a Wonderling once a skill is mastered", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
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
    const s2 = track(await createSession(undefined, "number_meadow"));
    expect(s2.owned().has("tally")).toBe(true);
  });

  it("saves the rewards a mastered skill earns: its character and its sticker, once each", async () => {
    const s = track(await createSession(undefined, "number_meadow")); // a new learner in Banana Grove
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

  it("tracks 5-item visit rounds and resets cleanly on startNextRound", async () => {
    const s = track(await createSession(undefined, "number_meadow", undefined, true));
    expect(s.roundSize()).toBe(ROUND_SIZE);
    expect(s.roundIndex()).toBe(0);
    expect(s.roundComplete()).toBe(false);
    for (let i = 0; i < ROUND_SIZE; i++) {
      expect(s.roundComplete()).toBe(false);
      await s.submit({ correct: true });
    }
    expect(s.roundComplete()).toBe(true);
    s.startNextRound();
    expect(s.roundComplete()).toBe(false);
    expect(s.roundIndex()).toBe(0);
  });

  it("aligns BKT guess rate by activity: 0.5 for balance judge, 1/3 for compare, 0.1 constructed", () => {
    expect(
      bktParamsFor({
        id: "j",
        type: "balance_equation",
        left: 3,
        right: 3,
        missing: "right",
        judge: true,
        skills: [],
        cpa: "concrete",
        promptAudio: "a",
      }).pGuess,
    ).toBe(0.5);
    expect(
      bktParamsFor({
        id: "c",
        type: "compare_quantity",
        a: 3,
        b: 5,
        skills: [],
        cpa: "concrete",
        promptAudio: "a",
      }).pGuess,
    ).toBeCloseTo(1 / 3, 10);
    expect(
      bktParamsFor({
        id: "t",
        type: "ten_frame_build",
        target: 4,
        frames: 1,
        skills: [],
        cpa: "concrete",
        promptAudio: "a",
      }).pGuess,
    ).toBe(0.1);
  });

  it("enforces exact-place single-activity filtering and intra-place prerequisites under bypassLocks", async () => {
    const s = track(await createSession(undefined, "number_meadow", undefined, true));
    const first = s.current();
    expect(first?.place).toBe("number_meadow");
    expect(first?.type).toBe("ten_frame_build");
    expect(first?.skills).toContain("number_sense.count");
  });
});
