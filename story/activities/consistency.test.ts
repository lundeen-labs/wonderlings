import { describe, expect, it } from "vitest";
import { GRADE_RANK } from "../../core/grade";
import { CHARTED_SKILLS } from "../skills";
import { ACTIVITIES } from "./index";

const CHARTED = new Map(CHARTED_SKILLS.map((s) => [s.id, s]));

describe("the activity list against the shipped skills", () => {
  it("gives a charted skill the grade of the first row that teaches it (Dune Ridge composes shapes at K and 1)", () => {
    for (const [id, skill] of CHARTED) {
      const grades = ACTIVITIES.filter((r) => r.skill === id).map((r) => r.grade);
      if (grades.length === 0) continue;
      const first = grades.reduce((a, b) => (GRADE_RANK[b] < GRADE_RANK[a] ? b : a));
      expect(skill.grade, id).toBe(first);
    }
  });
});
