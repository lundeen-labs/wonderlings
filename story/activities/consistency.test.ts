import { describe, expect, it } from "vitest";
import { GRADE_RANK } from "../../core/grade";
import { SKILL_DAG } from "../../mastery/dag";
import { WORLD_LANDS } from "../../world/graph";
import { LANDS } from "../lands";
import { CHARTED_SKILLS, RETIRED_SKILL_IDS } from "../skills";
import { ACTIVITIES, LAND_SUBJECT } from "./index";
import { NATIVES } from "../../game/characters/roster";
import { PENDING_MOVES, PENDING_ROLES, PENDING_SUBJECT } from "./moves";

const CHARTED = new Map(CHARTED_SKILLS.map((s) => [s.id, s]));

describe("the activity list against the shipped skills", () => {
  it("gives a charted skill the grade of the first row that teaches it (Dune Ridge composes shapes at K and 1)", () => {
    for (const [id, skill] of CHARTED) {
      const grades = ACTIVITIES.filter((r) => r.skill === id).map((r) => r.grade);
      if (grades.length === 0) continue;
      const first = grades.reduce((a, b) => (GRADE_RANK[b] < GRADE_RANK[a] ? b : a));
      expect(skill.grade, id).toBe(first);
    }
  });
});

describe("the activity list's promises to the code", () => {
  const where = (skill: string) => LANDS.flatMap((l) => l.places.filter((p) => p.skills.includes(skill)).map((p) => p.id));

  it("loses no skill id a shipped save may hold: each is a row's skill or in its covers", () => {
    const homed = new Set(ACTIVITIES.flatMap((r) => [r.skill, ...(r.covers ?? [])]));
    const shipped = [...Object.keys(SKILL_DAG), ...CHARTED_SKILLS.map((s) => s.id)];
    expect(new Set(shipped).size).toBe(141);
    expect(shipped.filter((id) => !homed.has(id))).toEqual([]);
  });

  it("brings back no retired id, and prefixes every brand-new reading and science id", () => {
    const shipped = new Set([...Object.keys(SKILL_DAG), ...CHARTED_SKILLS.map((s) => s.id)]);
    for (const row of ACTIVITIES) {
      expect(RETIRED_SKILL_IDS, row.id).not.toContain(row.skill);
      const subject = LAND_SUBJECT[row.land];
      if (shipped.has(row.skill) || row.skill.startsWith("ready.") || subject === "math") continue;
      expect(row.skill.startsWith(`${subject}.`), `${row.id} ${row.skill}`).toBe(true);
    }
  });

  it("lists every skill the code still keeps at another place, and only those", () => {
    const owed = ACTIVITIES.flatMap((row) =>
      [row.skill, ...(row.covers ?? [])].flatMap((skill) =>
        where(skill)
          .filter((from) => from !== row.place)
          .map((from) => `${skill} ${from}>${row.place} (${row.land})`),
      ),
    );
    const listed = PENDING_MOVES.map((m) => `${m.skill} ${m.from}>${m.to} (${m.land})`);
    expect([...new Set(owed)].sort()).toEqual([...listed].sort());
  });

  it("differs from the World map's subjects only where a subject change is pending", () => {
    for (const land of WORLD_LANDS) {
      const pending = PENDING_SUBJECT[land.id];
      expect(land.subject, land.id).toBe(pending ? pending.from : LAND_SUBJECT[land.id]);
      if (pending) expect(LAND_SUBJECT[land.id], land.id).toBe(pending.to);
    }
  });

  it("lists the roles that still name a pending land's old content, for every animal of that land", () => {
    for (const [id, pending] of Object.entries(PENDING_ROLES)) {
      expect(PENDING_SUBJECT[pending.land], id).toBeDefined(); // the subject flip and the roles go together
      expect(NATIVES[id as keyof typeof NATIVES]?.role, id).toBe(pending.role); // rewritten: delete the entry
    }
    for (const land of Object.keys(PENDING_SUBJECT)) {
      const natives = Object.values(NATIVES).filter((n) => n.land === land).map((n) => n.id);
      expect(natives.filter((id) => !(id in PENDING_ROLES)), land).toEqual([]);
    }
  });
});
