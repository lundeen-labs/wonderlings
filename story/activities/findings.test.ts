import { describe, expect, it } from "vitest";
import { FINDINGS, type FindingId } from "./findings";

describe("the research findings", () => {
  it("lists the brief's 78 findings, each with a sentence and a web source", () => {
    const ids = Object.keys(FINDINGS) as FindingId[];
    expect(ids).toHaveLength(78);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9_]+$/);
      expect(FINDINGS[id].says.length, id).toBeGreaterThan(20);
      expect(FINDINGS[id].source, id).toMatch(/^https:\/\/\S+$/);
    }
  });
});
