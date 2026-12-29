/**
 * Authoritative regression test enforcing:
 * - All 14 lands are open and all 64 places are playable (>= 12 items each).
 * - Strictly non-decreasing grade progression inside every land spanning PK..5.
 * - Strict 1-Animal = 1-Activity-Type: 100% of items in every place satisfy
 *   `item.place === place.id && item.type === place.activityType && item.grade === place.grade`.
 * - Every place's skill IDs in `story/lands.ts` are covered by items in that place.
 * - Zero duplicate IDs, 100% schema/hint/misconception closure, and lazy `loadLandContent` works.
 */

import { describe, it, expect } from "vitest";
import { CONTENT, validateContent } from "./index";
import { getLandContentSync, loadLandContent } from "./lands";
import { LANDS } from "../story/lands";
import { GRADE_ORDER } from "../story/gradeCatalog";
import { SKILL_DAG } from "../mastery/dag";

describe("PK–5 all-lands & 1-animal = 1-activity-type invariants", () => {
  it("opens all 14 lands and 64 places spanning grades PK..5 in non-decreasing order", () => {
    expect(LANDS).toHaveLength(14);
    expect(LANDS.every((l) => l.status === "open")).toBe(true);
    const allPlaces = LANDS.flatMap((l) => l.places);
    expect(allPlaces).toHaveLength(64);
    const grades = new Set(allPlaces.map((p) => p.grade));
    for (const g of ["PK", "K", "1", "2", "3", "4", "5"] as const) expect(grades.has(g)).toBe(true);
    for (const land of LANDS) {
      for (let i = 1; i < land.places.length; i++) {
        expect(
          GRADE_ORDER[land.places[i].grade],
          `${land.id}: ${land.places[i - 1].id} (${land.places[i - 1].grade}) -> ${land.places[i].id} (${land.places[i].grade})`,
        ).toBeGreaterThanOrEqual(GRADE_ORDER[land.places[i - 1].grade]);
      }
    }
  });

  it("assigns every single CONTENT item an explicit home place, matching activityType, and matching grade", () => {
    const placeMap = new Map(LANDS.flatMap((l) => l.places).map((p) => [p.id, p]));
    const violations: string[] = [];
    for (const item of CONTENT) {
      if (!item.place) { violations.push(`${item.id}: missing place`); continue; }
      const place = placeMap.get(item.place);
      if (!place) { violations.push(`${item.id}: unknown place ${item.place}`); continue; }
      if (item.type !== place.activityType) violations.push(`${item.id}: type ${item.type} !== ${place.id}.${place.activityType}`);
      if (item.grade !== place.grade) violations.push(`${item.id}: grade ${item.grade} !== ${place.id}.${place.grade}`);
    }
    expect(violations).toEqual([]);
  });

  it("gives every one of the 64 places >= 12 items covering every skill declared on that place", () => {
    const underfilled: string[] = [];
    const missingSkills: string[] = [];
    for (const land of LANDS) {
      for (const place of land.places) {
        const items = CONTENT.filter((a) => a.place === place.id);
        if (items.length < 12) underfilled.push(`${land.id}/${place.id}: ${items.length}`);
        const covered = new Set(items.flatMap((a) => a.skills));
        for (const s of place.skills) {
          if (!SKILL_DAG[s]) missingSkills.push(`${place.id}: ${s} missing from SKILL_DAG`);
          if (!covered.has(s)) missingSkills.push(`${place.id}: ${s} has 0 items`);
        }
      }
    }
    expect(underfilled).toEqual([]);
    expect(missingSkills).toEqual([]);
  });

  it("has zero duplicate IDs and passes full validation (schema + hints + misconceptions)", () => {
    expect(new Set(CONTENT.map((a) => a.id)).size).toBe(CONTENT.length);
    expect(() => validateContent(CONTENT)).not.toThrow();
  });

  it("lazy-loads content per land and caches it synchronously", async () => {
    for (const land of LANDS) {
      const items = await loadLandContent(land.id);
      const validIds = new Set(land.places.map((p) => p.id));
      expect(items.length, `land ${land.id}`).toBeGreaterThanOrEqual(land.places.length * 12);
      expect(items.every((a) => a.place != null && validIds.has(a.place)), `land ${land.id} cross-land leak`).toBe(true);
      expect(getLandContentSync(land.id)).toBe(items);
    }
  });
});
