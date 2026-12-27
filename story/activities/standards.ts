/**
 * The Washington 2026 standards the K-5 activity list uses (math `M.`, reading `ELA.`, science `S.`), and how
 * to read a code. A code's grade is its second segment: one grade (`K`, `1` to `5`) or a band (`K-2`, `3-5`,
 * science engineering only). The national codes are kept beside them where the plan gives one.
 */

import type { ActivityGrade } from "../../core/grade";
import { MATH_STANDARDS } from "./standardsMath";
import { READING_STANDARDS } from "./standardsReading";
import { SCIENCE_STANDARDS } from "./standardsScience";
import type { LandSubject } from "./types";

/** The grade segment of a code: one grade, or a band of grades. */
export type StandardGrade = ActivityGrade | "K-2" | "3-5";

export interface StandardEntry {
  code: string;
  grade: StandardGrade;
  /** The Common Core or NGSS code for the same standard, where the plan gives one. */
  national?: string;
}

const PREFIX_SUBJECT: Readonly<Record<string, LandSubject>> = { M: "math", ELA: "reading", S: "science" };

const BANDS: Readonly<Record<StandardGrade, readonly ActivityGrade[]>> = {
  K: ["K"],
  "1": ["1"],
  "2": ["2"],
  "3": ["3"],
  "4": ["4"],
  "5": ["5"],
  "K-2": ["K", "1", "2"],
  "3-5": ["3", "4", "5"],
};

/** Every code, math then reading then science. */
export const STANDARDS: readonly StandardEntry[] = [...MATH_STANDARDS, ...READING_STANDARDS, ...SCIENCE_STANDARDS];

const BY_CODE: ReadonlyMap<string, StandardEntry> = new Map(STANDARDS.map((s) => [s.code, s]));

export function isStandardCode(code: string): boolean {
  return BY_CODE.has(code);
}

export function standardEntry(code: string): StandardEntry | undefined {
  return BY_CODE.get(code);
}

/** The grade segment written in the code itself ("M.3.Q.OA.4" is 3, "S.K-2.ETS1.1" is K-2), or undefined. */
export function standardGrade(code: string): StandardGrade | undefined {
  const segment = code.split(".")[1];
  return segment !== undefined && segment in BANDS ? (segment as StandardGrade) : undefined;
}

/** The subject the code's prefix names, or undefined for an unknown prefix. */
export function standardSubject(code: string): LandSubject | undefined {
  return PREFIX_SUBJECT[code.split(".")[0] ?? ""];
}

/** Whether a code belongs to an activity grade: its own grade, or a band that holds it. */
export function standardFitsGrade(code: string, grade: ActivityGrade): boolean {
  const own = standardGrade(code);
  return own !== undefined && BANDS[own].includes(grade);
}
