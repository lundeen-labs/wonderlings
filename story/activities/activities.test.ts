import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ACTIVITY_GRADES } from "../../core/grade";
import type { CastId } from "../../game/characters/types";
import { SKILL_DAG } from "../../mastery/dag";
import { LAND_IDS } from "../../scripts/curriculum/id-map";
import { buildsOnOf, parseTable } from "../../scripts/curriculum/psv";
import { LANDS } from "../lands";
import { CHARTED_SKILLS } from "../skills";
import { BOARD_IDS, BOARDS } from "./boards";
import { FINDINGS } from "./findings";
import { ACTIVITIES, activitiesFor, activityById, activityFor, homeOfSkill, LAND_SUBJECT, requiredActivities } from "./index";
import { isStandardCode, standardFitsGrade, standardSubject } from "./standards";

const psv = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "docs", "curriculum", "k5-activities.psv"), "utf8");
const TABLE = parseTable(psv);
const PLACES = LANDS.flatMap((land) => land.places.map((place) => ({ land, place })));
const placeByName = (land: string, name: string) => PLACES.find((p) => p.land.id === land && p.place.name === name);
const SHIPPED = new Set([...Object.keys(SKILL_DAG), ...CHARTED_SKILLS.map((s) => s.id)]);
/** A table id as the list names it: the id of the row the table proposed it for, else the id itself (a shipped id). */
const finalId = (proposed: string | null | undefined) =>
  proposed ? (ACTIVITIES.find((r) => (r.proposedSkill ?? r.skill) === proposed)?.skill ?? proposed) : proposed;
const EXTRAS = ["ready.turn_flip", "ready.day_night", "ready.moon_shapes", "ready.round_earth", "ready.shadows", "ready.sun_path"];

describe("the K-5 activity list against the plan's table", () => {
  it("has 204 rows, and each table line is exactly one row", () => {
    expect(ACTIVITIES).toHaveLength(204);
    expect(TABLE).toHaveLength(204);
    const matched = TABLE.map((line) => {
      const found = placeByName(LAND_IDS[line.landName] ?? "", line.placeName);
      return activityFor(found?.place.id ?? "", line.grade as (typeof ACTIVITY_GRADES)[number])?.id;
    });
    expect(matched.every(Boolean)).toBe(true);
    expect(new Set(matched).size).toBe(204);
  });

  it("keeps every field in the table's words (the Dec 26 animal lines and the thinking line included)", () => {
    for (const line of TABLE) {
      const land = LAND_IDS[line.landName];
      const place = placeByName(land ?? "", line.placeName)?.place.id ?? "";
      const row = activityById(`${place}.g${line.grade}`);
      expect(row, `${line.placeName} ${line.grade}`).toBeDefined();
      if (!row) continue;
      expect(row.land).toBe(land);
      expect(row.animal).toBe(line.animal);
      expect(row.proposedSkill ?? row.skill, row.id).toBe(line.proposedSkill);
      expect(row.label, row.id).toBe(line.label);
      expect(row.standards, row.id).toEqual(line.standards);
      expect(row.boards, row.id).toEqual(line.boards);
      expect(row.animalDoes, row.id).toBe(line.animalDoes);
      expect(row.childThinks, row.id).toBe(line.childThinks);
      expect(row.researchChange, row.id).toBe(line.researchChange);
      expect(row.evidence, row.id).toEqual(line.evidence);
      expect(row.buildsOn, row.id).toBe(finalId(buildsOnOf(line.researchChange)));
    }
  });

  it("names each row by its place and grade, once", () => {
    for (const row of ACTIVITIES) expect(row.id).toBe(`${row.place}.g${row.grade}`);
    expect(new Set(ACTIVITIES.map((r) => r.id)).size).toBe(ACTIVITIES.length);
  });
});

describe("the K-5 activity list's rules", () => {
  it("gives every land a required activity at every grade, K to 5", () => {
    for (const land of LANDS) {
      for (const grade of ACTIVITY_GRADES) expect(requiredActivities(land.id, grade).length, `${land.id} ${grade}`).toBeGreaterThan(0);
    }
  });

  it("gives every animal an activity, and only the place's own guide teaches there", () => {
    const guides = new Set(PLACES.map((p) => p.place.guide.cast));
    expect(guides.size).toBe(67);
    for (const animal of guides) expect(activitiesFor({ animal }).length, animal).toBeGreaterThan(0);
    for (const row of ACTIVITIES) {
      const found = PLACES.find((p) => p.place.id === row.place);
      expect(found, row.id).toBeDefined();
      expect(found?.land.id, row.id).toBe(row.land);
      expect(found?.place.guide.cast, row.id).toBe(row.animal);
    }
  });

  it("keeps each animal to one place and one subject", () => {
    const byAnimal = new Map<CastId, Set<string>>();
    for (const row of ACTIVITIES) byAnimal.set(row.animal, (byAnimal.get(row.animal) ?? new Set()).add(row.place));
    for (const [animal, places] of byAnimal) expect([...places], animal).toHaveLength(1);
    for (const animal of byAnimal.keys()) {
      const subjects = new Set(activitiesFor({ animal }).map((r) => LAND_SUBJECT[r.land]));
      expect(subjects.size, animal).toBe(1);
    }
  });

  it("never gives a skill two homes at the same grade", () => {
    for (const grade of ACTIVITY_GRADES) {
      const homes = new Map<string, string>();
      for (const row of activitiesFor({ grade })) {
        for (const skill of [row.skill, ...(row.covers ?? [])]) {
          const other = homes.get(skill);
          expect(other === undefined || other === row.place, `${skill} at ${grade}: ${other} and ${row.place}`).toBe(true);
          homes.set(skill, row.place);
        }
      }
    }
    expect(homeOfSkill("fluency.add_within_20", "2")?.place).toBe("fact_forest"); // the table's repeat: one place, two grades
    expect(homeOfSkill("number_sense.cardinality", "K")?.id).toBe("number_meadow.gK"); // through covers
  });

  it("names only listed standard codes, of the row's grade and its land's subject", () => {
    for (const row of ACTIVITIES) {
      for (const code of row.standards) {
        expect(isStandardCode(code), `${row.id} ${code}`).toBe(true);
        expect(standardFitsGrade(code, row.grade), `${row.id} ${code}`).toBe(true);
        expect(standardSubject(code), `${row.id} ${code}`).toBe(LAND_SUBJECT[row.land]);
      }
    }
  });

  it("marks the six rows with no standard as extras, never required", () => {
    const extras = ACTIVITIES.filter((r) => r.extra);
    expect(extras.map((r) => r.skill).sort()).toEqual([...EXTRAS].sort());
    for (const row of ACTIVITIES) expect(row.extra === true, row.id).toBe(row.standards.length === 0);
    for (const row of extras) expect(requiredActivities(row.land, row.grade), row.id).not.toContain(row);
  });

  it("points each getting-ready row at a home skill that lives at another place of the same grade", () => {
    const ready = ACTIVITIES.filter((r) => r.homeSkill);
    expect(ready.map((r) => r.skill).sort()).toEqual(["ready.cover", "ready.doubles", "ready.equal_groups", "ready.fair_shares", "ready.tiles"]);
    for (const row of ready) {
      const home = homeOfSkill(row.homeSkill ?? "", row.grade);
      expect(home, row.id).toBeDefined();
      expect(home?.place, row.id).not.toBe(row.place);
      expect(ACTIVITIES.filter((r) => r.skill === row.skill || r.covers?.includes(row.skill)), row.id).toEqual([row]);
    }
  });

  it("plays on known boards, and every new board is used", () => {
    for (const row of ACTIVITIES) for (const use of row.boards) expect(BOARD_IDS, row.id).toContain(use.board);
    const used = new Set(ACTIVITIES.flatMap((r) => r.boards.map((b) => b.board)));
    for (const id of BOARD_IDS.filter((b) => BOARDS[b].isNew)) expect(used.has(id), id).toBe(true);
  });

  it("names only listed findings, and uses every finding", () => {
    const used = new Set(ACTIVITIES.flatMap((r) => r.evidence.findings));
    for (const id of used) expect(FINDINGS, id).toHaveProperty(id);
    expect(used.size).toBe(Object.keys(FINDINGS).length);
  });

  it("gives every activity its thinking line and research field, with NEW rows marked", () => {
    for (const row of ACTIVITIES) {
      expect(row.childThinks.trim().length, row.id).toBeGreaterThan(0);
      expect(row.researchChange.trim().length, row.id).toBeGreaterThan(0);
      expect(row.isNew, row.id).toBe(row.researchChange.startsWith("NEW"));
    }
    expect(ACTIVITIES.filter((r) => r.isNew)).toHaveLength(46);
  });

  it("builds each NEW row on a known skill, or on nothing for the rows that say so", () => {
    const skills = new Set(ACTIVITIES.map((r) => r.skill));
    const nothing = TABLE.filter((l) => buildsOnOf(l.researchChange) === null).length;
    for (const row of ACTIVITIES) {
      if (!row.isNew) {
        expect(row.buildsOn, row.id).toBeUndefined();
        continue;
      }
      expect(row.buildsOn, row.id).not.toBeUndefined();
      if (row.buildsOn !== null && row.buildsOn !== undefined) expect(SHIPPED.has(row.buildsOn) || skills.has(row.buildsOn), row.id).toBe(true);
    }
    expect(ACTIVITIES.filter((r) => r.buildsOn === null)).toHaveLength(nothing);
  });
});

describe("the activity list's accessors", () => {
  it("finds rows by land, place, grade and animal", () => {
    expect(activitiesFor({ land: "jungle" })).toHaveLength(26);
    expect(activitiesFor({ place: "fact_forest" }).map((r) => r.grade)).toEqual(["K", "1", "2"]);
    expect(activitiesFor({ land: "wetlands", grade: "K", animal: "newton" }).map((r) => r.id)).toEqual(["cleanup_creek.gK"]);
    expect(activityById("nowhere.gK")).toBeUndefined();
    expect(activityFor("fact_forest", "3")).toBeUndefined();
  });
});
