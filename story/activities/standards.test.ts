import { describe, expect, it } from "vitest";
import { isStandardCode, STANDARDS, standardEntry, standardFitsGrade, standardGrade, standardSubject } from "./standards";
import { MATH_STANDARDS } from "./standardsMath";
import { READING_STANDARDS } from "./standardsReading";
import { SCIENCE_STANDARDS } from "./standardsScience";

describe("the Washington 2026 standards list", () => {
  it("holds the 357 codes the activity table uses: 172 math, 101 reading, 84 science", () => {
    expect(MATH_STANDARDS).toHaveLength(172);
    expect(READING_STANDARDS).toHaveLength(101);
    expect(SCIENCE_STANDARDS).toHaveLength(84);
    expect(new Set(STANDARDS.map((s) => s.code)).size).toBe(357);
  });

  it("files each code under the subject its prefix names, with the grade written in the code", () => {
    const files = [
      ["math", MATH_STANDARDS],
      ["reading", READING_STANDARDS],
      ["science", SCIENCE_STANDARDS],
    ] as const;
    for (const [subject, list] of files) {
      for (const s of list) {
        expect(standardSubject(s.code), s.code).toBe(subject);
        expect(standardGrade(s.code), s.code).toBe(s.grade);
      }
    }
  });

  it("gives national codes in the national form, and none for reading", () => {
    for (const s of MATH_STANDARDS) if (s.national) expect(s.national, s.code).toMatch(/^(K|[1-5])\.[A-Z]+\.\d+$/);
    for (const s of SCIENCE_STANDARDS) if (s.national) expect(s.national, s.code).toMatch(/^(K|[1-5]|K-2|3-5)-[A-Z]+\d-\d+$/);
    expect(READING_STANDARDS.filter((s) => s.national)).toEqual([]);
    expect(standardEntry("M.K.Q.CC.1")?.national).toBe("K.CC.1");
    expect(standardEntry("S.K-2.ETS1.1")?.national).toBe("K-2-ETS1-1");
  });

  it("reads grades and bands from a code", () => {
    expect(isStandardCode("M.3.Q.OA.4")).toBe(true);
    expect(isStandardCode("M.3.Q.OA.99")).toBe(false);
    expect(standardFitsGrade("M.3.Q.OA.4", "3")).toBe(true);
    expect(standardFitsGrade("M.3.Q.OA.4", "4")).toBe(false);
    expect(standardFitsGrade("S.K-2.ETS1.1", "2")).toBe(true);
    expect(standardFitsGrade("S.3-5.ETS1.1", "2")).toBe(false);
    expect(standardGrade("X.9.Q")).toBeUndefined();
    expect(standardSubject("X.1.Q")).toBeUndefined();
  });
});
