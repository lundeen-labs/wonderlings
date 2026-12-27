import { describe, expect, it } from "vitest";
import { ACTIVITY_GRADES, type ActivityGrade, GRADE_RANK, GRADES } from "./grade";

describe("grades", () => {
  it("runs from preschool to 5th grade, with 4 and 5 included", () => {
    expect(GRADES).toEqual(["PK", "K", "1", "2", "3", "4", "5"]);
  });

  it("gives the activity table every grade but preschool", () => {
    const fromTable: readonly ActivityGrade[] = ACTIVITY_GRADES;
    expect(fromTable).toEqual(GRADES.filter((g) => g !== "PK"));
  });

  it("ranks each grade one above the grade before it", () => {
    GRADES.forEach((g, i) => expect(GRADE_RANK[g], g).toBe(i));
  });
});
