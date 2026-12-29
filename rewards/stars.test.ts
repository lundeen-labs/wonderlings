import { describe, it, expect } from "vitest";
import { MASTERY_THRESHOLD } from "../core/constants";
import { SKILL_DAG } from "../mastery/dag";
import { WONDERLINGS } from "./catalog";
import {
  LITTLE_STARS,
  earnedLittleStars,
  earnedSkillsFromOwnership,
  isStarHome,
  starLabel,
  starRewardId,
} from "./stars";

describe("rewards/stars", () => {
  it("covers every single skill in SKILL_DAG across Math, Reading, and Science (PK–5)", () => {
    const dagSkills = Object.keys(SKILL_DAG).sort();
    const starSkills = LITTLE_STARS.map((s) => s.skill).sort();
    expect(starSkills).toEqual(dagSkills);
    expect(LITTLE_STARS.length).toBeGreaterThanOrEqual(117);

    const subjects = new Set(LITTLE_STARS.map((s) => s.subject));
    expect(subjects).toEqual(new Set(["math", "reading", "science"]));

    const grades = new Set(LITTLE_STARS.map((s) => s.grade));
    expect(grades).toEqual(new Set(["PK", "K", "1", "2", "3", "4", "5"]));

    for (const s of dagSkills) {
      expect(isStarHome(s), s).toBe(true);
      expect(starLabel(s).length, s).toBeGreaterThan(0);
    }
    expect(isStarHome("not.a.real.skill")).toBe(false);
    expect(starLabel("not.a.real.skill")).toBe("not.a.real.skill");
  });

  it("matches Wonderling sticker ids for Jungle skills and sticker.skill.<id> elsewhere", () => {
    for (const w of WONDERLINGS) {
      expect(starRewardId(w.skill)).toBe(`sticker.skill.${w.id}`);
    }
    expect(starRewardId("subtraction.take_away_10")).toBe("sticker.skill.subtraction.take_away_10");
  });

  it("reconstructs earned skills from both legacy Wonderlings and rewardsOwned stickers", () => {
    const owned = earnedSkillsFromOwnership(
      new Set(["tally"]),
      new Set(["sticker.skill.subtraction.take_away_10", "sticker.skill.reading.rhyme"]),
    );
    expect(owned.has("number_sense.count")).toBe(true);
    expect(owned.has("subtraction.take_away_10")).toBe(true);
  });

  it("keeps earned Little Stars monotonically non-revocable after a review slip", () => {
    const persisted = new Set(["number_sense.count", "subtraction.take_away_10"]);
    const decayedMastery = {
      "number_sense.count": { pKnown: 0.4 },
      "subtraction.take_away_10": { pKnown: 0.3 },
      "fractions.unit": { pKnown: MASTERY_THRESHOLD },
    };
    const next = earnedLittleStars(decayedMastery, persisted);
    expect(next.has("number_sense.count")).toBe(true);
    expect(next.has("subtraction.take_away_10")).toBe(true);
    expect(next.has("fractions.unit")).toBe(true);
    expect(next.size).toBe(3);
  });
});
