/**
 * School grades, one place for every module that reads a grade. `PK` is Head Start ELOF preschool (charted
 * skills only); `K` to `5` are the grades the K-5 activity list (`story/activities/`) covers. Grades 4 and 5
 * were added on 2026-12-27 with that list. A grade is not an id: a skill's grade may change, its id never.
 */

/** Every grade, youngest first. */
export const GRADES = ["PK", "K", "1", "2", "3", "4", "5"] as const;
export type Grade = (typeof GRADES)[number];

/** The grades that have activities in the K-5 table (no preschool rows). */
export const ACTIVITY_GRADES = ["K", "1", "2", "3", "4", "5"] as const;
export type ActivityGrade = (typeof ACTIVITY_GRADES)[number];

/** A grade's place in order, so grades compare with `<`. */
export const GRADE_RANK: Readonly<Record<Grade, number>> = { PK: 0, K: 1, "1": 2, "2": 3, "3": 4, "4": 5, "5": 6 };
