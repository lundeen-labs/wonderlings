/**
 * Reads one line of the K-5 activity table (`docs/curriculum/k5-activities.psv`): 12 fields split by `|`.
 * Shared by the importer (`import-activities.ts`) and the test that checks every typed row against the table
 * (`story/activities/activities.test.ts`), so both read the table the same way. Pure: no filesystem access.
 */

import { BOARD_NAMES } from "../../story/activities/boards";
import type { BoardUse, EvidenceRating } from "../../story/activities/types";

export interface TableLine {
  landName: string;
  placeName: string;
  animal: string;
  grade: string;
  proposedSkill: string;
  label: string;
  standards: string[];
  boards: BoardUse[];
  animalDoes: string;
  childThinks: string;
  researchChange: string;
  evidence: { rating: EvidenceRating; findings: string[]; note?: string };
}

/** "Clock, ruler and scale" is one board with commas inside, so it is read before the field is split. */
const ONE_BOARD_WITH_COMMAS = "clock, ruler and scale";

/** The boards field, e.g. "Number bond, *fraction bars": each name (the `*` new-board mark dropped) to its board. */
export function parseBoards(field: string): BoardUse[] {
  const names: string[] = [];
  let rest = field.toLowerCase();
  const at = rest.indexOf(ONE_BOARD_WITH_COMMAS);
  if (at >= 0) {
    names.push(ONE_BOARD_WITH_COMMAS);
    rest = `${rest.slice(0, at)}${rest.slice(at + ONE_BOARD_WITH_COMMAS.length)}`;
  }
  for (const part of rest.split(",")) {
    const name = part.trim().replace(/^\*/, "");
    if (name) names.push(name);
  }
  return names.map((name) => {
    const use = BOARD_NAMES[name];
    if (!use) throw new Error(`Unknown board in the table: "${name}" (add it to BOARD_NAMES)`);
    return { ...use };
  });
}

/** The evidence field: "Thin: data p18geo (The federal guide rates its own evidence thin here.)". */
export function parseEvidence(field: string): TableLine["evidence"] {
  const match = /^(Strong|Moderate|Thin): ([^(]*?)(?: \((.*)\))?$/.exec(field);
  if (!match) throw new Error(`Unreadable evidence: "${field}"`);
  const [, rating, findings, note] = match;
  return {
    rating: rating as EvidenceRating,
    findings: (findings ?? "").split(" ").filter(Boolean),
    ...(note ? { note } : {}),
  };
}

export function parseTableLine(line: string): TableLine {
  const fields = line.split("|");
  if (fields.length !== 12) throw new Error(`A table line needs 12 fields, found ${fields.length}: ${line}`);
  const [landName, placeName, animal, grade, proposedSkill, label, standards, boards, animalDoes, childThinks, research, evidence] =
    fields as [string, string, string, string, string, string, string, string, string, string, string, string];
  return {
    landName,
    placeName,
    animal,
    grade,
    proposedSkill,
    label,
    standards: standards.split(" ").filter(Boolean),
    boards: parseBoards(boards),
    animalDoes,
    childThinks,
    researchChange: research,
    evidence: parseEvidence(evidence),
  };
}

/** Every activity line of the table's text (blank lines skipped). */
export function parseTable(text: string): TableLine[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map(parseTableLine);
}

/** The skill named after "builds on" in a NEW row's research change, or null for "nothing earlier". */
export function buildsOnOf(researchChange: string): string | null | undefined {
  const match = /^NEW, builds on (.+)$/.exec(researchChange);
  if (!match) return undefined;
  return match[1] === "nothing earlier" ? null : match[1];
}
