/**
 * The shape of one row of the K-5 activity list (`index.ts`): one activity, taught by one animal in its own
 * place at one grade. The fields follow the plan's table (`docs/curriculum/k5-activities.psv`) in order, with
 * the final skill id and the ids it also serves added.
 */

import type { ActivityGrade } from "../../core/grade";
import type { SkillId } from "../../core/types";
import type { CastId } from "../../game/characters/types";
import type { BoardId } from "./boards";
import type { FindingId } from "./findings";

/** The subject a land teaches, as the table's land headings give it. */
export type LandSubject = "math" | "reading" | "science";

/** How well the skill itself was studied near this grade (the brief's "Evidence words in the table"). */
export type EvidenceRating = "Strong" | "Moderate" | "Thin";

/** One board an activity is played on, with its mode when the table names one ("Seesaw scale" is the seesaw's weight mode). */
export interface BoardUse {
  board: BoardId;
  mode?: string;
}

/** The table's last field, parsed: "Thin: data p18geo (The federal guide rates its own evidence thin here.)". */
export interface Evidence {
  rating: EvidenceRating;
  /** Keys of `FINDINGS` (`findings.ts`), in the table's order. */
  findings: FindingId[];
  /** The sentence in brackets, when there is one. */
  note?: string;
}

export interface ActivityRow {
  /** `${placeId}.g${grade}`, e.g. "fact_forest.g1": a place has at most one activity per grade. */
  id: string;
  /** Land id ("jungle", "space"). */
  land: string;
  /** Place id from `story/lands.ts`. */
  place: string;
  /** The place's own guide, the one animal who teaches here (passed to the board as a value later). */
  animal: CastId;
  grade: ActivityGrade;
  /** The final skill id: the table's proposal, or the existing id it maps to (`scripts/curriculum/id-map.ts`). */
  skill: SkillId;
  /** The table's proposed id, present only when the final id differs. */
  proposedSkill?: string;
  /** Existing finer skills this activity also serves, so every shipped id has a home. */
  covers?: SkillId[];
  /** Getting-ready rows only: the skill whose own home is another place at this grade. */
  homeSkill?: SkillId;
  /** One of the six rows with no standard: offered, never required, not counted when a land is finished. */
  extra?: true;
  /** What the child learns, in the table's words. */
  label: string;
  /** Washington 2026 codes (`standards.ts`); empty only on the six extras. */
  standards: string[];
  boards: BoardUse[];
  /** What the animal does (field 9, the Dec 26 wording). */
  animalDoes: string;
  /** What the child thinks about (field 10): the thinking question both engines ask. */
  childThinks: string;
  /** 2nd-3rd grade thinking questions: the reasons to pick from (2 or 3 shown). Step 5 authors them; absent today. */
  reasons?: string[];
  /** 4th-5th grade thinking questions: the parts the child builds the reason from. Step 5 authors them; absent today. */
  reasonParts?: string[];
  /** The research change, verbatim ("keep" means as it was). */
  researchChange: string;
  /** The row was added on Dec 26 (its research change starts with "NEW"). */
  isNew: boolean;
  /** NEW rows: the final id of the skill underneath ("builds on"), or null for "nothing earlier". */
  buildsOn?: SkillId | null;
  evidence: Evidence;
}
