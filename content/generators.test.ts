import { describe, it, expect } from "vitest";
import {
  makeTenItems,
  tenFrameBuildItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  compareQuantityItems,
} from "./generators";
import { activitySchema } from "./schema";
import { PRODUCIBLE_TAGS } from "../player/diagnose";
import type { Activity } from "../core/types";

function assertAllValid(items: unknown[]) {
  for (const item of items) expect(() => activitySchema.parse(item)).not.toThrow();
}

/**
 * Every generated item must carry the static whitelist of misconception tags
 * that `diagnose` can emit for its type, so a diagnoser never produces a tag the
 * item didn't declare (content invariant, spec §18).
 */
function assertMisconceptionTags(items: Activity[]) {
  for (const item of items) {
    expect(item.misconceptionTags).toBeDefined();
    expect(item.misconceptionTags!.length).toBeGreaterThan(0);
    expect(item.misconceptionTags).toEqual(PRODUCIBLE_TAGS[item.type]);
  }
}

function assertUniqueIds(items: { id: string }[]) {
  const ids = items.map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
}

describe("generators", () => {
  it("makeTenItems covers addends 1..9, all valid, unique ids", () => {
    const items = makeTenItems();
    expect(items).toHaveLength(9);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
  });

  it("every generator stamps misconceptionTags equal to PRODUCIBLE_TAGS[type]", () => {
    const families = [
      makeTenItems(),
      tenFrameBuildItems(),
      factRecallItems(),
      baseTenItems(),
      balanceEquationItems(),
      numberLineJumpItems(),
      compareQuantityItems(),
    ];
    for (const family of families) assertMisconceptionTags(family);
  });

  it("tenFrameBuildItems covers targets 1..20 with correct frame count", () => {
    const items = tenFrameBuildItems();
    // 20 basket and crate builds, plus Barrel of Monkeys chains for 3 to 10.
    expect(items).toHaveLength(28);
    expect(items.filter((i) => i.type === "ten_frame_build" && i.layout === "chain").map((i) => i.type === "ten_frame_build" && i.target)).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    const t13 = items.find((i) => i.id === "ten_frame_build:13");
    expect(t13).toBeDefined();
    if (t13 && t13.type === "ten_frame_build") expect(t13.frames).toBe(2);
  });

  it("factRecallItems are all additions and subtractions within 20 and valid", () => {
    const items = factRecallItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "fact_recall") {
        const [a, op, b] = item.fact;
        if (op === "+") {
          expect(a + b).toBeLessThanOrEqual(20);
        } else {
          expect(a - b).toBeGreaterThanOrEqual(0);
          expect(a).toBeLessThanOrEqual(20);
        }
      }
    }
  });

  it("baseTenItems cover two-digit values and are valid", () => {
    const items = baseTenItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "base_ten_compose") {
        expect(item.value).toBeGreaterThanOrEqual(11);
        expect(item.value).toBeLessThanOrEqual(99);
      }
    }
  });

  it("balanceEquationItems are valid equalities", () => {
    const items = balanceEquationItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    // 31 true/false (equality.relation); 25 "? + b = c" + 25 "c = a + ?" + 16 with a box on both sides (unknown_position).
    expect(items.length).toBe(97);
    const relation = items.filter((i) => i.skills.includes("equality.relation"));
    const unknown = items.filter((i) => i.skills.includes("equality.unknown_position"));
    expect(relation).toHaveLength(31);
    expect(unknown).toHaveLength(66);
    for (const item of items) {
      if (item.type !== "balance_equation") continue;
      // No plain sum "a + b = ?": every item is a true/false sentence or has its box inside a side.
      expect(item.missing === "neither" || item.unknown !== undefined, item.id).toBe(true);
    }
  });

  it("numberLineJumpItems covers targets 1..10 with various start points", () => {
    const items = numberLineJumpItems();
    expect(items).toHaveLength(67);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "number_line_jump") {
        expect(item.start).toBeGreaterThanOrEqual(0);
        expect(item.target).toBeGreaterThanOrEqual(0);
        expect(item.target).toBeLessThanOrEqual(10);
        // Counting from 0 and hops of one stay at Banana Grove; bigger hops are Hammock Hollow's adding and taking.
        const hop = Math.abs(item.target - item.start);
        const want =
          item.start === 0 ? "number_sense.count" : hop === 1 ? "number_sense.one_more_less" : "operations.join_separate_10";
        expect(item.skills, item.id).toEqual([want]);
      }
    }
    const bySkill = (id: string) => items.filter((i) => i.skills.includes(id)).length;
    expect([bySkill("number_sense.count"), bySkill("number_sense.one_more_less"), bySkill("operations.join_separate_10")]).toEqual([10, 19, 38]);
    // One more from every start 1-9 and one less from every start 10-1: the whole of 0-10 both ways.
    const ones = items.filter((i) => i.type === "number_line_jump" && i.skills.includes("number_sense.one_more_less"));
    const more = ones.filter((i) => i.type === "number_line_jump" && i.target > i.start).map((i) => (i.type === "number_line_jump" ? i.start : -1));
    const less = ones.filter((i) => i.type === "number_line_jump" && i.target < i.start).map((i) => (i.type === "number_line_jump" ? i.start : -1));
    expect(more).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(less).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it("compareQuantityItems cover more/less/equal pairs within 0..10", () => {
    const items = compareQuantityItems();
    expect(items.length).toBeGreaterThan(0);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    let more = 0;
    let less = 0;
    let equal = 0;
    for (const item of items) {
      if (item.type === "compare_quantity") {
        expect(item.a).toBeGreaterThanOrEqual(0);
        expect(item.a).toBeLessThanOrEqual(10);
        expect(item.b).toBeGreaterThanOrEqual(0);
        expect(item.b).toBeLessThanOrEqual(10);
        expect(item.skills).toContain("number_sense.compare");
        if (item.a > item.b) more++;
        else if (item.a < item.b) less++;
        else equal++;
      }
    }
    // The curated spread must exercise all three comparison outcomes.
    expect(more).toBeGreaterThan(0);
    expect(less).toBeGreaterThan(0);
    expect(equal).toBeGreaterThan(0);
  });
});
