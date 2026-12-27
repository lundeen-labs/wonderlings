import type { Grade } from "../core/grade";

/**
 * Row shapes for the child-profile stores added in IndexedDB v4. A child's own rows (learner, levels) live in that
 * child's database; the children list lives only in the device database "mathlings" and never holds a name.
 */

/** What a grown-up picked for a child's grade: a school grade, "not sure" (played as 1st grade), or null when never asked. */
export type GradePick = Grade | "not_sure" | null;

/** How prompts are read aloud: "auto" by grade (a later step decides what auto means), always, or only on a tap. */
export type ReadAloud = "auto" | "always" | "tap";

/** The one learner row per child (out-of-line key LEARNER_KEY). */
export interface LearnerRow {
  gradePicked: GradePick; // null = never asked (the existing child until a grown-up picks)
  readAloud: ReadAloud; // read-aloud preference
  gradeAsked?: boolean; // a grown-up was asked the grade and answered or said "not now": never asked again
  heldLands: string[]; // land ids the child has finished (story/finished.ts; the six extras never count); only grows
  updatedAt: number; // epoch ms of the last change
  subjectStart?: Partial<Record<string, string>>; // step 3: each subject's play start level ("1.0"), set by the warm-up or inferred
  warmupDone?: Partial<Record<string, boolean>>; // step 3: subjects whose warm-up has run
  lastRoundCount?: Partial<Record<string, number>>; // step 3: the child's own count in their last practice round, per skill
}

/** A child's level for one skill, on the half-grade scale "K.0" to "5.5" (rules/level.ts). */
export interface LevelRow {
  skill: string; // any skill id, including ones this build does not know
  level: string; // the level, as text, so the scale can change without a migration
  setAt: number; // epoch ms it was set
  peak?: string; // v5: the highest level reached, the one shown (a drop is never seen)
}

/** One child on the device. No name: each child's name stays in that child's own `profile` store. */
export interface ChildRow {
  id: string; // "child-1" for the first child
  order: number; // 0-based order in the picker
  dbName: string; // the child's database: "mathlings" for child 1, "mathlings.child.<id>" for the rest
  createdAt: number; // epoch ms it was added
  uid?: string; // random and device-independent: a restore matches children by it, never by `id` (ids count up per device)
}
