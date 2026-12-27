/**
 * One-time converter: writes the land files of `story/activities/` from the K-5 table
 * (`docs/curriculum/k5-activities.psv`) and the id rules in `id-map.ts`. Kept so the next revision of the plan's
 * table can be imported the same way. After an import the TypeScript files are the source; the psv stays the
 * record of what the plan said, and `story/activities/activities.test.ts` compares the two field by field.
 *
 *   npx tsx scripts/curriculum/import-activities.ts          # check and print the id counts, write nothing
 *   npx tsx scripts/curriculum/import-activities.ts --write  # (re)write the land files
 *
 * It fails on a land, place, animal or board it cannot find, and on any shipped skill id left without a home.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVITY_GRADES, type ActivityGrade } from "../../core/grade";
import type { CastId } from "../../game/characters/types";
import { SKILL_DAG } from "../../mastery/dag";
import { FINDINGS, type FindingId } from "../../story/activities/findings";
import type { ActivityRow, LandSubject } from "../../story/activities/types";
import { LANDS } from "../../story/lands";
import { CHARTED_SKILLS } from "../../story/skills";
import { COVERS, HOME_SKILL, LAND_FILES, LAND_IDS, RENAME, REUSE } from "./id-map";
import { buildsOnOf, parseTable, type TableLine } from "./psv";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SUBJECT_OF_PREFIX: Readonly<Record<string, LandSubject>> = { M: "math", ELA: "reading", S: "science" };
const SUBJECT_PREFIX: Readonly<Record<LandSubject, string>> = { math: "", reading: "reading.", science: "science." };

/** Every skill id a shipped save may hold: the live graph and the charted skills. */
const SHIPPED = new Set([...Object.keys(SKILL_DAG), ...CHARTED_SKILLS.map((s) => s.id)]);

type How = "kept" | "reused" | "renamed" | "prefixed" | "new";

/** The subject of each land, read from its rows' standards (every row of a land shares one prefix). */
function landSubjects(lines: readonly TableLine[]): Map<string, LandSubject> {
  const subjects = new Map<string, LandSubject>();
  for (const line of lines) {
    for (const code of line.standards) {
      const subject = SUBJECT_OF_PREFIX[code.split(".")[0] ?? ""];
      if (!subject) throw new Error(`Unknown standard prefix: ${code}`);
      const seen = subjects.get(line.landName);
      if (seen && seen !== subject) throw new Error(`${line.landName} mixes ${seen} and ${subject}`);
      subjects.set(line.landName, subject);
    }
  }
  return subjects;
}

function finalId(rowId: string, proposed: string, subject: LandSubject): { id: string; how: How } {
  const renamed = RENAME[proposed];
  if (renamed) return { id: renamed, how: "renamed" };
  const reused = REUSE[rowId];
  if (reused) return { id: reused, how: "reused" };
  if (SHIPPED.has(proposed)) return { id: proposed, how: "kept" };
  const prefix = SUBJECT_PREFIX[subject];
  if (prefix && !proposed.startsWith(prefix) && !proposed.startsWith("ready.")) return { id: `${prefix}${proposed}`, how: "prefixed" };
  return { id: proposed, how: "new" };
}

function placeOf(landId: string, placeName: string): { id: string; cast: CastId } {
  const land = LANDS.find((l) => l.id === landId);
  const place = land?.places.find((p) => p.name === placeName);
  if (!place) throw new Error(`No place "${placeName}" in land ${landId}`);
  return { id: place.id, cast: place.guide.cast };
}

function asGrade(grade: string): ActivityGrade {
  if (!(ACTIVITY_GRADES as readonly string[]).includes(grade)) throw new Error(`Unknown grade ${grade}`);
  return grade as ActivityGrade;
}

function asFindings(ids: readonly string[]): FindingId[] {
  for (const id of ids) if (!(id in FINDINGS)) throw new Error(`Unknown finding ${id}`);
  return ids as FindingId[];
}

/** Builds every row from the table, with the id rules applied, and the tally of how each id was chosen. */
function buildRows(lines: readonly TableLine[]): { rows: ActivityRow[]; tally: Record<How, number> } {
  const subjects = landSubjects(lines);
  const tally: Record<How, number> = { kept: 0, reused: 0, renamed: 0, prefixed: 0, new: 0 };
  const finalOf = new Map<string, string>();
  const drafts = lines.map((line) => {
    const land = LAND_IDS[line.landName];
    if (!land) throw new Error(`Unknown land "${line.landName}"`);
    const subject = subjects.get(line.landName);
    if (!subject) throw new Error(`No standard tells the subject of ${line.landName}`);
    const place = placeOf(land, line.placeName);
    if (place.cast !== line.animal) throw new Error(`${line.placeName}'s guide is ${place.cast}, the table says ${line.animal}`);
    const grade = asGrade(line.grade);
    const id = `${place.id}.g${grade}`;
    const chosen = finalId(id, line.proposedSkill, subject);
    tally[chosen.how] += 1;
    finalOf.set(line.proposedSkill, chosen.id);
    return { line, land, place, grade, id, skill: chosen.id };
  });
  const rows = drafts.map(({ line, land, place, grade, id, skill }): ActivityRow => {
    const covers = COVERS[id];
    const homeSkill = HOME_SKILL[skill];
    const buildsOn = buildsOnOf(line.researchChange);
    return {
      id,
      land,
      place: place.id,
      animal: place.cast,
      grade,
      skill,
      ...(skill !== line.proposedSkill ? { proposedSkill: line.proposedSkill } : {}),
      ...(covers ? { covers: [...covers] } : {}),
      ...(homeSkill ? { homeSkill } : {}),
      ...(line.standards.length === 0 ? { extra: true as const } : {}),
      label: line.label,
      standards: line.standards,
      boards: line.boards,
      animalDoes: line.animalDoes,
      childThinks: line.childThinks,
      researchChange: line.researchChange,
      isNew: line.researchChange.startsWith("NEW"),
      ...(buildsOn !== undefined ? { buildsOn: buildsOn === null ? null : (finalOf.get(buildsOn) ?? buildsOn) } : {}),
      evidence: { ...line.evidence, findings: asFindings(line.evidence.findings) },
    };
  });
  return { rows, tally };
}

/** Fails when an id a save may hold is no row's skill and in no row's covers. */
function checkShippedHomes(rows: readonly ActivityRow[]): void {
  const homed = new Set(rows.flatMap((r) => [r.skill, ...(r.covers ?? [])]));
  const lost = [...SHIPPED].filter((id) => !homed.has(id));
  if (lost.length > 0) throw new Error(`Shipped skill ids with no home: ${lost.join(", ")}`);
}

const q = (text: string): string => JSON.stringify(text);
const list = (items: readonly string[]): string => `[${items.map(q).join(", ")}]`;

function renderRow(row: ActivityRow): string {
  const boards = row.boards.map((b) => `{ board: ${q(b.board)}${b.mode ? `, mode: ${q(b.mode)}` : ""} }`).join(", ");
  const evidence = `{ rating: ${q(row.evidence.rating)}, findings: ${list(row.evidence.findings)}${row.evidence.note ? `, note: ${q(row.evidence.note)}` : ""} }`;
  const lines = [
    `id: ${q(row.id)}`,
    `land: ${q(row.land)}`,
    `place: ${q(row.place)}`,
    `animal: ${q(row.animal)}`,
    `grade: ${q(row.grade)}`,
    `skill: ${q(row.skill)}`,
    ...(row.proposedSkill ? [`proposedSkill: ${q(row.proposedSkill)}`] : []),
    ...(row.covers ? [`covers: ${list(row.covers)}`] : []),
    ...(row.homeSkill ? [`homeSkill: ${q(row.homeSkill)}`] : []),
    ...(row.extra ? ["extra: true"] : []),
    `label: ${q(row.label)}`,
    `standards: ${list(row.standards)}`,
    `boards: [${boards}]`,
    `animalDoes: ${q(row.animalDoes)}`,
    `childThinks: ${q(row.childThinks)}`,
    `researchChange: ${q(row.researchChange)}`,
    `isNew: ${row.isNew}`,
    ...(row.buildsOn !== undefined ? [`buildsOn: ${row.buildsOn === null ? "null" : q(row.buildsOn)}`] : []),
    `evidence: ${evidence}`,
  ];
  return `  {\n${lines.map((l) => `    ${l},`).join("\n")}\n  },`;
}

const GRADE_WORDS: Readonly<Record<string, string>> = { K: "kindergarten", "1": "1st grade", "2": "2nd grade", "3": "3rd grade", "4": "4th grade", "5": "5th grade" };

function renderFile(spec: (typeof LAND_FILES)[number], rows: readonly ActivityRow[], landTotal: number): string {
  const land = LANDS.find((l) => l.id === spec.land);
  const grades = [...new Set(rows.map((r) => r.grade))];
  const span = `${GRADE_WORDS[grades[0] ?? "K"]} to ${GRADE_WORDS[grades[grades.length - 1] ?? "5"]}`;
  const count = rows.length === landTotal ? `its ${landTotal} activities` : `${rows.length} of its ${landTotal} activities`;
  return `/**
 * ${land?.name ?? spec.land}, ${span}: ${count}, from the K-5 table (\`docs/curriculum/k5-activities.psv\`).
 * Written by \`scripts/curriculum/import-activities.ts\`; this file is now the source. Id rules: \`scripts/curriculum/id-map.ts\`.
 */

import type { ActivityRow } from "./types";

export const ${spec.constant}: readonly ActivityRow[] = [
${rows.map(renderRow).join("\n")}
];
`;
}

function main(): void {
  const text = readFileSync(join(root, "docs", "curriculum", "k5-activities.psv"), "utf8");
  const { rows, tally } = buildRows(parseTable(text));
  checkShippedHomes(rows);
  console.log(`import-activities: ${rows.length} rows; ids ${JSON.stringify(tally)}`);
  if (!process.argv.includes("--write")) return;
  const order = (g: ActivityGrade): number => ACTIVITY_GRADES.indexOf(g);
  for (const spec of LAND_FILES) {
    const ofLand = rows.filter((r) => r.land === spec.land);
    const mine = ofLand.filter((r) => !spec.grades || spec.grades.includes(r.grade)).sort((a, b) => order(a.grade) - order(b.grade));
    writeFileSync(join(root, "story", "activities", spec.file), renderFile(spec, mine, ofLand.length), "utf8");
    console.log(`import-activities wrote story/activities/${spec.file} (${mine.length} rows)`);
  }
}

main();
