/**
 * The K-5 activity list for the Godot build: every row of `story/activities/` with its grades, subjects, boards
 * and standards, in snake_case like the other exports. `npm run godot:data` writes it to
 * `godot/data/activities.json`, which `godot/scripts/world/activities.gd` (`ActivityData`) reads;
 * `scripts/godot-activities.test.ts` fails when the committed file goes stale.
 *
 * Pure: no filesystem access, so the export script and the drift guard share one builder.
 */

import { ACTIVITY_GRADES, GRADE_RANK } from "../core/grade";
import { BOARDS } from "../story/activities/boards";
import { ACTIVITIES, LAND_SUBJECT } from "../story/activities/index";
import { STANDARDS } from "../story/activities/standards";
import type { ActivityRow } from "../story/activities/types";

/** Bumped when the shape of the file changes, so Godot can refuse a file it cannot read. */
export const ACTIVITIES_EXPORT_VERSION = 1;

function activityRecord(row: ActivityRow): Record<string, unknown> {
  return {
    id: row.id,
    land: row.land,
    place: row.place,
    animal: row.animal,
    grade: row.grade,
    skill: row.skill,
    proposed_skill: row.proposedSkill ?? null,
    covers: row.covers ?? [],
    home_skill: row.homeSkill ?? null,
    extra: row.extra === true,
    label: row.label,
    standards: row.standards,
    boards: row.boards.map((b) => ({ board: b.board, mode: b.mode ?? null })),
    animal_does: row.animalDoes,
    child_thinks: row.childThinks,
    research_change: row.researchChange,
    is_new: row.isNew,
    builds_on: row.buildsOn ?? null,
    reasons: row.reasons ?? [], // 2nd-3rd grade's reasons to pick from (step 5 authors them)
    reason_parts: row.reasonParts ?? [], // 4th-5th grade's sentence parts (step 5 authors them)
    evidence: { rating: row.evidence.rating, findings: row.evidence.findings, note: row.evidence.note ?? null },
  };
}

export function buildActivitiesExport(): Record<string, unknown> {
  return {
    version: ACTIVITIES_EXPORT_VERSION,
    grades: ACTIVITY_GRADES,
    grade_rank: GRADE_RANK,
    subjects: LAND_SUBJECT,
    boards: Object.fromEntries(
      Object.entries(BOARDS).map(([id, b]) => [id, { words: b.words, subject: b.subject, is_new: b.isNew, plays: b.plays, modes: b.modes ?? [] }]),
    ),
    standards: Object.fromEntries(STANDARDS.map((s) => [s.code, { grade: s.grade, national: s.national ?? null }])),
    activities: ACTIVITIES.map(activityRecord),
  };
}
