import { describe, it, expect } from "vitest";
import { WONDERLINGS, REGIONS, wonderlingForSkill } from "./catalog";
import { SKILL_DAG } from "../mastery/dag";

describe("rewards/catalog", () => {
  it("has a unique id for every Wonderling", () => {
    const ids = WONDERLINGS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("binds exactly one Wonderling to every skill in the DAG", () => {
    const skillIds = Object.keys(SKILL_DAG).sort();
    const wonderlingSkills = WONDERLINGS.map((m) => m.skill).sort();
    expect(wonderlingSkills).toEqual(skillIds);
    // …and no Wonderling points at a skill the DAG doesn't define.
    for (const m of WONDERLINGS) expect(SKILL_DAG[m.skill]).toBeDefined();
  });

  it("gateway flags mirror the DAG's gateway nodes (no drift)", () => {
    for (const m of WONDERLINGS) {
      expect(m.gateway).toBe(SKILL_DAG[m.skill].gateway === true);
    }
  });

  it("assigns every Wonderling to a defined region, and regions cover all skills once", () => {
    const regionIds = new Set(REGIONS.map((r) => r.id));
    for (const m of WONDERLINGS) expect(regionIds.has(m.region)).toBe(true);
    const regionSkills = REGIONS.flatMap((r) => r.skills).sort();
    expect(regionSkills).toEqual(Object.keys(SKILL_DAG).sort());
  });

  it("wonderlingForSkill resolves bound creatures and returns undefined otherwise", () => {
    expect(wonderlingForSkill("number_sense.count")?.id).toBe("tally");
    expect(wonderlingForSkill("not.a.skill")).toBeUndefined();
  });
});
