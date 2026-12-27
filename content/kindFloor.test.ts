import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "./index";
import { MIN_ITEMS_PER_KIND, SMALL_RANGE_KINDS, assertKindFloors, itemsByKind, kindFloor } from "./kindFloor";

describe("the per-kind item floor", () => {
  it("is 24 items, as docs/curriculum/architecture.md §4 sets", () => {
    expect(MIN_ITEMS_PER_KIND).toBe(24);
  });

  it("covers all 14 kinds the served pool plays", () => {
    expect(itemsByKind(CONTENT).size).toBe(14);
  });

  it("every served kind reaches its floor", () => {
    expect(() => assertKindFloors(CONTENT)).not.toThrow();
    for (const [kind, items] of itemsByKind(CONTENT)) {
      expect(items.length, kind).toBeGreaterThanOrEqual(kindFloor(kind));
    }
  });

  it("a small-range floor is below the full floor and carries a reason", () => {
    for (const [kind, entry] of Object.entries(SMALL_RANGE_KINDS)) {
      expect(entry?.floor ?? 0, kind).toBeLessThan(MIN_ITEMS_PER_KIND);
      expect(entry?.reason.trim().length ?? 0, kind).toBeGreaterThan(0);
    }
  });

  it("Make Ten's floor is its whole range: every partner of ten, 1 to 9", () => {
    const addends = CONTENT.flatMap((a) => (a.type === "make_ten" ? [a.addend] : [])).sort((x, y) => x - y);
    expect(addends).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(kindFloor("make_ten")).toBe(addends.length);
  });

  it("throws, naming the kind, when a kind is under its floor", () => {
    const thin = CONTENT.filter((a) => a.type === "compare_quantity").slice(0, MIN_ITEMS_PER_KIND - 1);
    expect(() => assertKindFloors(thin)).toThrow(/Kind compare_quantity has 23 items: it needs at least 24/);
  });

  it("holds a small-range kind to its own floor, not the full one", () => {
    const makeTen = CONTENT.filter((a): a is Extract<Activity, { type: "make_ten" }> => a.type === "make_ten");
    expect(() => assertKindFloors(makeTen)).not.toThrow();
    expect(() => assertKindFloors(makeTen.slice(1))).toThrow(/Kind make_ten has 8 items: it needs at least 9/);
  });
});
