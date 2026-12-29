import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import {
  INITIAL_PLACEMENT,
  PLACEMENT_SEED_PKNOWN,
  WARMUP_ACKS,
  advancePlacement,
  currentPlacementItem,
  gatewayOrder,
  needsPlacement,
  placementPlan,
  placementSeeds,
  prerequisiteClosure,
  seedPlacement,
  type PlacementState,
} from "./placement";
import { initBkt, updateBkt } from "../mastery/bkt";
import { CPA_PROGRESS_MASTERY, MASTERY_THRESHOLD } from "../core/constants";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { openWonderlingsDB, putMastery } from "../persistence/db";
import { exportSnapshot } from "../persistence/transfer";

beforeEach(async () => {
  await deleteDB("mathlings");
});

/** Run the warm-up with a scripted list of first-try outcomes; returns items shown + final state. */
function run(outcomes: boolean[]): { shown: string[]; state: PlacementState } {
  const plan = placementPlan();
  let state = INITIAL_PLACEMENT;
  const shown: string[] = [];
  for (const ok of outcomes) {
    const item = currentPlacementItem(state, plan);
    if (!item) break;
    shown.push(item.id);
    state = advancePlacement(state, ok, plan);
  }
  return { shown, state };
}

describe("placement plan", () => {
  it("visits the gateway checkpoints in DAG order", () => {
    expect(gatewayOrder()).toEqual([
      "number_sense.count",
      "fluency.add_within_20",
      "place_value.two_digit",
      "equality.relation",
    ]);
    // every Jungle gateway in the DAG is a placement gate (later lands' gateways are not probed on first launch)
    const jungleSkills = new Set(REGIONS.flatMap((r) => r.skills));
    const gateways = Object.values(SKILL_DAG).filter((n) => n.gateway && jungleSkills.has(n.id)).map((n) => n.id);
    expect([...gatewayOrder()].sort()).toEqual([...gateways].sort());
  });

  it("every probe item exists in CONTENT and exercises its gate's skill", () => {
    for (const gate of placementPlan()) {
      expect(gate.items.length).toBeGreaterThan(0);
      for (const item of gate.items) expect(item.skills).toContain(gate.skill);
    }
  });

  it("is 3 items at the shortest and 6 at the longest", () => {
    const sizes = placementPlan().map((g) => g.items.length);
    expect(sizes[0]).toBe(3);
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(6);
  });
});

describe("advancePlacement — the adaptive rule", () => {
  it("all right on the first try: 6 items, every gate passed", () => {
    const { shown, state } = run([true, true, true, true, true, true]);
    expect(shown).toEqual([
      "ten_frame_build:3",
      "ten_frame_build:4",
      "ten_frame_build:5",
      "fact:5+3",
      "base_ten:23",
      "balance:3+4:r",
    ]);
    expect(state.done).toBe(true);
    expect(state.passed).toEqual(gatewayOrder());
  });

  it("a miss on the very first item still finishes gate 1 (3 items), then stops with nothing passed", () => {
    const { shown, state } = run([false, true, true, true, true, true]);
    expect(shown).toHaveLength(3);
    expect(state).toMatchObject({ done: true, passed: [] });
  });

  it("stops at the first gate missed: counting passed, adding missed → 4 items", () => {
    const { shown, state } = run([true, true, true, false, true, true]);
    expect(shown).toHaveLength(4);
    expect(state).toMatchObject({ done: true, passed: ["number_sense.count"] });
  });

  it("missing only the last gate passes the first three", () => {
    const { shown, state } = run([true, true, true, true, true, false]);
    expect(shown).toHaveLength(6);
    expect(state.passed).toEqual(["number_sense.count", "fluency.add_within_20", "place_value.two_digit"]);
  });

  it("a finished warm-up ignores further outcomes and shows no item", () => {
    const { state } = run([false, false, false]);
    expect(advancePlacement(state, true)).toBe(state);
    expect(currentPlacementItem(state)).toBeNull();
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
});

describe("seeding", () => {
  it("the seed is exactly one correct BKT observation from the prior, below the CPA and mastery bars", () => {
    expect(PLACEMENT_SEED_PKNOWN).toBe(0.6);
    expect(updateBkt(initBkt(), true).pKnown).toBeCloseTo(PLACEMENT_SEED_PKNOWN, 10);
    expect(PLACEMENT_SEED_PKNOWN).toBeLessThan(CPA_PROGRESS_MASTERY);
    expect(PLACEMENT_SEED_PKNOWN).toBeLessThan(MASTERY_THRESHOLD - 0.3);
  });

  it("prerequisiteClosure walks the whole DAG below a skill", () => {
    expect(prerequisiteClosure("number_sense.count")).toEqual([]);
    expect(prerequisiteClosure("equality.relation")).toEqual([
      "number_sense.count",
      "number_sense.cardinality",
      "fluency.make_ten",
      "fluency.add_within_20",
    ]);
  });

  it("exact seeds for each possible outcome of the warm-up", () => {
    const s = { pKnown: 0.6 };
    expect(placementSeeds([])).toEqual({});
    // counting is a root: passing it alone seeds nothing
    expect(placementSeeds(["number_sense.count"])).toEqual({});
    expect(placementSeeds(["number_sense.count", "fluency.add_within_20"])).toEqual({
      "number_sense.count": s,
      "number_sense.cardinality": s,
      "fluency.make_ten": s,
    });
    expect(placementSeeds(["number_sense.count", "fluency.add_within_20", "place_value.two_digit"])).toEqual({
      "number_sense.count": s,
      "number_sense.cardinality": s,
      "fluency.make_ten": s,
      "place_value.teen": s,
    });
    expect(placementSeeds(gatewayOrder())).toEqual({
      "number_sense.count": s,
      "number_sense.cardinality": s,
      "fluency.make_ten": s,
      "fluency.add_within_20": s,
      "place_value.teen": s,
    });
  });

  it("writes only mastery rows (no lastSeenAt, no attempts, nothing else) and never lowers pKnown", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.9 });
    const written = await seedPlacement(db, ["number_sense.count", "fluency.add_within_20"]);
    expect(written).toEqual({ "number_sense.cardinality": { pKnown: 0.6 }, "fluency.make_ten": { pKnown: 0.6 } });
    const snap = await exportSnapshot(db);
    expect(snap.mastery).toEqual([
      { skill: "fluency.make_ten", pKnown: 0.6 },
      { skill: "number_sense.cardinality", pKnown: 0.6 },
      { skill: "number_sense.count", pKnown: 0.9 },
    ]);
    expect(snap.attempts).toEqual([]);
    expect(snap.facts).toEqual([]);
    expect(snap.collection).toEqual([]);
    expect(snap.settings).toEqual([]);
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
