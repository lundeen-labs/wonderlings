/**
 * The grown-ups' World key: computes live counts across all 14 lands, 64 open areas,
 * 3 subjects (Math, Reading, Science), and the Pre-K through Grade 5 grade breakdown.
 * Extracted from `parent/ParentArea.tsx` so both modules stay concise and single-purpose.
 */

import type { GradeLevel, SkillId } from "../core/types";
import { GRADE_ORDER, gradeBadgeLabel } from "../story/gradeCatalog";
import { LANDS, livePlaces } from "../story/lands";
import { percent, worldKey } from "../world/state";

/** How each column of the World key is counted, shown on hover and in the caption. */
const KEY_COLUMNS = [
  { head: "Lands", how: "Lands in this subject (or 1 for a land), from the World map's 14 lands." },
  { head: "Areas", how: "Places in those lands, counted from the story's land list." },
  { head: "Playable now", how: "Open areas a child can play today." },
  {
    head: "Skills mastered",
    how: "Different skills taught in those areas that your child has mastered (95% sure or more, or earned for good), divided by all skills taught there, as a whole percentage.",
  },
] as const;

interface GradeRow {
  grade: GradeLevel;
  label: string;
  areas: number;
  skills: number;
  mastered: number;
}

/** Aggregate live areas and distinct skills by grade level (Pre-K through Grade 5). */
function gradeBreakdown(mastered: ReadonlySet<SkillId>): GradeRow[] {
  const grades = Object.keys(GRADE_ORDER) as GradeLevel[];
  const ordered = [...grades].sort((a, b) => GRADE_ORDER[a] - GRADE_ORDER[b]);
  return ordered.map((grade) => {
    let areas = 0;
    const skills = new Set<SkillId>();
    for (const land of LANDS) {
      for (const place of livePlaces(land)) {
        if (place.grade !== grade) continue;
        areas += 1;
        for (const s of place.skills) skills.add(s);
      }
    }
    return {
      grade,
      label: gradeBadgeLabel(grade),
      areas,
      skills: skills.size,
      mastered: [...skills].filter((s) => mastered.has(s)).length,
    };
  });
}

const LAND_GRADE_BY_NAME: ReadonlyMap<string, string> = new Map(LANDS.map((l) => [l.name, l.gradeBand]));

/**
 * The World key for grown-ups: per subject, per land (with grade band), total across
 * all 14 lands and 64 open areas, plus a PK–Grade 5 breakdown.
 */
export function WorldKey({ mastered }: { mastered: ReadonlySet<SkillId> }) {
  const rows = worldKey(mastered);
  const total = rows[rows.length - 1];
  const grades = gradeBreakdown(mastered);

  return (
    <section data-testid="world-key" aria-labelledby="world-key-title" className="flex flex-col gap-3">
      <h3 id="world-key-title" className="m-0 text-xl font-black">
        World key
      </h3>
      <p data-testid="world-key-summary" className="m-0 text-base leading-relaxed">
        {total.subjects} subjects, {total.lands} lands and {total.areas} areas across Pre-K through Grade 5;{" "}
        {total.playable} areas can be played now. Children see one dot per area on the World map instead of these
        numbers.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="pb-1 text-left text-xs leading-snug">
            {KEY_COLUMNS.map((c) => `${c.head}: ${c.how}`).join(" ")}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="border-b-2 border-jg-ink py-1">
                Subject or land
              </th>
              {KEY_COLUMNS.map((c) => (
                <th key={c.head} scope="col" title={c.how} className="border-b-2 border-jg-ink py-1 text-right">
                  {c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const band = r.kind === "land" ? LAND_GRADE_BY_NAME.get(r.name) : undefined;
              return (
                <tr key={`${r.kind}-${r.name}`} data-testid={`world-key-${r.kind}-${r.name}`} className={r.kind === "land" ? "" : "font-black"}>
                  <th
                    scope="row"
                    className={`py-0.5 font-[inherit] ${r.kind === "land" ? "pl-4" : ""} ${r.kind === "total" ? "border-t-2 border-jg-ink" : ""}`}
                  >
                    {r.kind === "total" ? `${r.name} (${r.subjects} subjects)` : r.name}
                    {band && <span className="ml-1.5 text-xs font-bold opacity-75">({band})</span>}
                  </th>
                  <td className="py-0.5 text-right">{r.lands}</td>
                  <td className="py-0.5 text-right">{r.areas}</td>
                  <td className="py-0.5 text-right">{r.playable}</td>
                  <td className="py-0.5 text-right" title={`${r.mastered} of ${r.skills} skills mastered`}>
                    {percent(r.mastered, r.skills)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div data-testid="world-key-grades" className="flex flex-col gap-1.5">
        <h4 className="m-0 text-base font-black">Pre-K through Grade 5 breakdown</h4>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="border-b-2 border-jg-ink py-1">Grade</th>
              <th scope="col" className="border-b-2 border-jg-ink py-1 text-right">Open areas</th>
              <th scope="col" className="border-b-2 border-jg-ink py-1 text-right">Skills</th>
              <th scope="col" className="border-b-2 border-jg-ink py-1 text-right">Mastered</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => (
              <tr key={g.grade} data-testid={`world-key-grade-${g.grade}`}>
                <th scope="row" className="py-0.5 font-black">{g.label}</th>
                <td className="py-0.5 text-right">{g.areas}</td>
                <td className="py-0.5 text-right">{g.skills}</td>
                <td className="py-0.5 text-right" title={`${g.mastered} of ${g.skills} skills mastered`}>
                  {percent(g.mastered, g.skills)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
