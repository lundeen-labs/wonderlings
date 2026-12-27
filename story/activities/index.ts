/**
 * The K-5 activity list: 204 activities, one per place and grade, in land order (the Jungle first) and grade
 * order inside each land. The web app reads it here; `npm run godot:data` exports it to
 * `godot/data/activities.json` for Godot. Step 1 only lists the activities: nothing plays from it yet, and no
 * module of the app's entry chunk imports it (a later step loads it with `import()`).
 */

import type { ActivityGrade } from "../../core/grade";
import type { SkillId } from "../../core/types";
import type { CastId } from "../../game/characters/types";
import { CANYON } from "./canyon";
import { DESERT } from "./desert";
import { GROVE } from "./grove";
import { JUNGLE_3_5 } from "./jungle35";
import { JUNGLE_K2 } from "./jungleK2";
import { MOUNTAINS } from "./mountains";
import { ORCHARD } from "./orchard";
import { POLAR } from "./polar";
import { REEF } from "./reef";
import { SAVANNA } from "./savanna";
import { SKY } from "./sky";
import { SPACE } from "./space";
import { TOWN } from "./town";
import type { ActivityRow, LandSubject } from "./types";
import { WATERFALL } from "./waterfall";
import { WETLANDS } from "./wetlands";

export const ACTIVITIES: readonly ActivityRow[] = [
  ...JUNGLE_K2,
  ...JUNGLE_3_5,
  ...REEF,
  ...SKY,
  ...DESERT,
  ...MOUNTAINS,
  ...SAVANNA,
  ...POLAR,
  ...SPACE,
  ...WATERFALL,
  ...ORCHARD,
  ...TOWN,
  ...GROVE,
  ...CANYON,
  ...WETLANDS,
];

/** Each land's subject, from the table's land headings. Starlit Space is science here (see `moves.ts`). */
export const LAND_SUBJECT: Readonly<Record<string, LandSubject>> = {
  jungle: "math",
  reef: "math",
  sky: "math",
  desert: "math",
  mountains: "math",
  savanna: "math",
  polar: "math",
  space: "science",
  waterfall: "reading",
  orchard: "reading",
  town: "reading",
  grove: "science",
  canyon: "science",
  wetlands: "science",
};

const BY_ID: ReadonlyMap<string, ActivityRow> = new Map(ACTIVITIES.map((row) => [row.id, row]));

/** Skill and grade to the row that is the skill's home there: the row whose skill or covers holds it. */
const HOME: ReadonlyMap<string, ActivityRow> = new Map(
  ACTIVITIES.flatMap((row) => [row.skill, ...(row.covers ?? [])].map((skill) => [`${skill}@${row.grade}`, row] as const)),
);

export interface ActivityQuery {
  land?: string;
  place?: string;
  grade?: ActivityGrade;
  animal?: CastId;
}

/** Every row that matches all the fields given, in list order. */
export function activitiesFor(query: ActivityQuery): readonly ActivityRow[] {
  return ACTIVITIES.filter(
    (row) =>
      (query.land === undefined || row.land === query.land) &&
      (query.place === undefined || row.place === query.place) &&
      (query.grade === undefined || row.grade === query.grade) &&
      (query.animal === undefined || row.animal === query.animal),
  );
}

export function activityById(id: string): ActivityRow | undefined {
  return BY_ID.get(id);
}

/** The one activity of a place at a grade, if it has one. */
export function activityFor(place: string, grade: ActivityGrade): ActivityRow | undefined {
  return BY_ID.get(`${place}.g${grade}`);
}

/** The row where a skill lives at a grade (as its skill or in its covers), if any. */
export function homeOfSkill(skill: SkillId, grade: ActivityGrade): ActivityRow | undefined {
  return HOME.get(`${skill}@${grade}`);
}

/** A land's activities at a grade that count toward finishing it: every row but the six extras. */
export function requiredActivities(land: string, grade: ActivityGrade): readonly ActivityRow[] {
  return activitiesFor({ land, grade }).filter((row) => !row.extra);
}
