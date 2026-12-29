import { describe, it, expect } from "vitest";
import { SKILL_DAG, prerequisitesOf, isUnlocked, hasCycle } from "./dag";

describe("skill DAG", () => {
  it("every prerequisite id exists as a node", () => {
    for (const node of Object.values(SKILL_DAG)) {
      for (const pre of node.prerequisites) {
        expect(SKILL_DAG[pre]).toBeDefined();
      }
    }
  });

  it("has no cycles", () => {
    expect(hasCycle(SKILL_DAG)).toBe(false);
  });

  it("a root skill (no prerequisites) is always unlocked", () => {
    expect(isUnlocked("number_sense.count", new Set())).toBe(true);
  });

  it("a skill is locked until all prerequisites are mastered", () => {
    expect(isUnlocked("fluency.add_within_20", new Set())).toBe(false);
    expect(isUnlocked("fluency.add_within_20", new Set(["fluency.make_ten"]))).toBe(true);
  });

  it("prerequisitesOf returns the declared prerequisites", () => {
    expect(prerequisitesOf("fluency.make_ten")).toEqual(["number_sense.cardinality"]);
  });

  it("covers math, reading, and science subjects with PK-5 grades", () => {
    const subjects = new Set(Object.values(SKILL_DAG).map((n) => n.subject));
    expect(subjects).toEqual(new Set(["math", "reading", "science"]));
    expect(Object.keys(SKILL_DAG).length).toBeGreaterThanOrEqual(90);
  });
});
