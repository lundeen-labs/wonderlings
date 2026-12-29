/**
 * The earning engine (expansion plan §8 Wave A tests): deterministic; empty mastery gives nothing;
 * one rule unlocks exactly its item; nothing is ever revoked.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { MASTERY_THRESHOLD } from "../core/constants"; // the P(known) at which a skill counts as mastered
import { SKILL_DAG } from "../mastery/dag"; // every skill
import type { MasteryState } from "../mastery/select"; // BKT state per skill
import { REGIONS } from "./catalog"; // the Jungle places and their skills
import { LANDS } from "../story/lands"; // every land's places, to find one still being painted
import { earnedItems, isAvailable, isRuleMet, landSkills, placeSkills } from "./earn"; // the engine under test
import { REWARD_CATALOGUE, rewardById } from "./rewardCatalog"; // the catalogue it reads
import type { RewardItem } from "./rewardTypes"; // the item shape

const ALL_SKILLS = Object.keys(SKILL_DAG); // every skill in the graph, in every open land
const JUNGLE_SKILLS = landSkills("jungle"); // the skills of the Jungle's live places

/** Mastery with the given skills mastered and every other skill just below the threshold. */
function masteryOf(mastered: readonly string[]): MasteryState {
  const state: MasteryState = {}; // one BKT entry per skill
  for (const s of ALL_SKILLS) state[s] = { pKnown: mastered.includes(s) ? MASTERY_THRESHOLD : MASTERY_THRESHOLD - 0.01 }; // at or just under the line
  return state; // the full state
}

/** The ids of a list of items, for compact comparisons. */
const ids = (items: readonly RewardItem[]) => items.map((r) => r.id); // item -> id

describe("rewards/earn", () => {
  it("gives nothing for empty mastery, and nothing for mastery all below the threshold", () => {
    expect(earnedItems({}, new Set())).toEqual([]); // no skills at all
    expect(earnedItems(masteryOf([]), new Set())).toEqual([]); // every skill just short of mastered
  });

  it("is deterministic: the same input always gives the same output, with no clock or randomness", () => {
    const random = vi.spyOn(Math, "random"); // watch for any random draw
    const now = vi.spyOn(Date, "now"); // watch for any clock read
    const m = masteryOf(["number_sense.count", "number_sense.cardinality", "fluency.make_ten"]); // a mid-way learner
    const first = ids(earnedItems(m, new Set())); // first evaluation
    for (let i = 0; i < 5; i++) expect(ids(earnedItems(m, new Set()))).toEqual(first); // identical every time
    expect(random).not.toHaveBeenCalled(); // no chance involved
    expect(now).not.toHaveBeenCalled(); // no timing involved
    random.mockRestore(); // stop watching Math.random
    now.mockRestore(); // stop watching Date.now
  });

  it("unlocks exactly the first skill's sticker, Wonderling and the first milestone when one skill is mastered", () => {
    const earned = ids(earnedItems(masteryOf(["number_sense.count"]), new Set())); // master counting only
    expect(earned).toEqual(["sticker.skill.tally", "sticker.milestone.1", "tally"]); // its sticker, the 1-skill milestone, its Wonderling
  });

  it("each skillMastered rule unlocks exactly its own items and nothing for other skills", () => {
    for (const r of REWARD_CATALOGUE.filter((x) => x.rule.type === "skillMastered")) {
      const skill = (r.rule as { skill: string }).skill; // the skill this rule names
      const earned = earnedItems(masteryOf([skill]), new Set()); // master only that skill
      expect(ids(earned), r.id).toContain(r.id); // its item is earned
      const otherSkillItems = earned.filter((x) => x.rule.type === "skillMastered" && (x.rule as { skill: string }).skill !== skill); // items of other skills
      expect(otherSkillItems, r.id).toEqual([]); // none leak in
    }
  });

  it("unlocks a place's background and thank-you sticker only when all of its skills are mastered", () => {
    const grove = REGIONS.find((r) => r.id === "number_meadow")!; // Banana Grove: 3 skills
    const partly = ids(earnedItems(masteryOf(grove.skills.slice(0, 2)), new Set())); // 2 of its 3 skills
    expect(partly).not.toContain("background.number_meadow"); // not helped yet
    expect(partly).not.toContain("sticker.place.number_meadow"); // not helped yet
    const fully = ids(earnedItems(masteryOf(grove.skills), new Set())); // all 3 skills
    expect(fully).toContain("background.number_meadow"); // helped: its scenery
    expect(fully).toContain("sticker.place.number_meadow"); // helped: its thank-you
    expect(fully).not.toContain("background.fact_forest"); // another place stays locked
  });

  it("unlocks the Jungle land rewards only when every live Jungle skill is mastered", () => {
    for (const s of REGIONS.flatMap((r) => r.skills)) expect(JUNGLE_SKILLS).toContain(s); // the Jungle's live places cover the 8 region skills
    const missingOne = ids(earnedItems(masteryOf(JUNGLE_SKILLS.slice(1)), new Set())); // all but one
    expect(missingOne).not.toContain("sticker.land.jungle"); // not yet
    const all = ids(earnedItems(masteryOf(JUNGLE_SKILLS), new Set())); // every Jungle skill
    expect(all).toContain("sticker.land.jungle"); // the land sticker
    expect(all).toContain("background.jungle_map"); // the whole map
    expect(all).not.toContain("sticker.land.reef"); // the reef's souvenir waits for the reef
  });

  it("gives a Coral Reef place's thank-you when its skills are mastered, and the shell porthole when the reef is helped", () => {
    const beach = placeSkills("shell_beach"); // Shell Beach's skills
    expect(beach.length).toBeGreaterThan(0); // Shell Beach is live
    const helped = ids(earnedItems(masteryOf(beach), new Set())); // master Shell Beach only
    expect(helped).toContain("sticker.place.shell_beach"); // Shelly's thank-you
    for (const s of beach) expect(helped).toContain(`sticker.skill.${s}`); // a sticker per skill
    expect(helped).not.toContain("sticker.place.kelp_forest"); // Kelp Forest is not helped yet
    expect(helped).not.toContain("sticker.land.reef"); // nor the whole reef
    const reef = ids(earnedItems(masteryOf(landSkills("reef")), new Set())); // every live reef skill
    expect(reef).toContain("sticker.land.reef"); // the souvenir sticker
    expect(rewardById("sticker.land.reef")?.name).toBe("Shiny shell porthole"); // named for the reef's souvenir
    expect(reef).not.toContain("sticker.land.jungle"); // the Jungle is not helped by reef skills
  });

  it("unlocks skill-count milestones as the total grows, whichever skills they are", () => {
    expect(isRuleMet({ type: "skillsMasteredCount", count: 3 }, new Set(["a", "b"]))).toBe(false); // 2 is short of 3
    expect(isRuleMet({ type: "skillsMasteredCount", count: 3 }, new Set(["a", "b", "c"]))).toBe(true); // 3 reaches 3
    const four = ids(earnedItems(masteryOf(ALL_SKILLS.slice(0, 4)), new Set())); // any 4 skills
    expect(four).toContain("theme.starry_night"); // the 4-skill theme
    expect(four).not.toContain("theme.festival"); // the 6-skill theme waits
  });

  it("never returns what is already owned, and never returns always-owned items", () => {
    const m = masteryOf(ALL_SKILLS); // everything mastered
    const everything = earnedItems(m, new Set()); // all earnable items
    expect(everything.some((r) => r.rule.type === "alwaysOwned")).toBe(false); // free items need no award
    expect(earnedItems(m, new Set(ids(everything)))).toEqual([]); // once owned, nothing new
  });

  it("never revokes: owned items stay available when mastery later drops", () => {
    const owned = new Set(ids(earnedItems(masteryOf(ALL_SKILLS), new Set()))); // earn everything once
    const after = earnedItems(masteryOf([]), owned); // mastery decays to nothing
    expect(after).toEqual([]); // nothing new, and the engine has no way to remove anything
    for (const id of owned) expect(isAvailable(rewardById(id)!, owned)).toBe(true); // every owned item is still choosable
  });

  it("treats unknown or charted places and lands as never helped", () => {
    expect(placeSkills("no_such_place")).toEqual([]); // unknown place
    for (const p of LANDS.flatMap((l) => l.places).filter((x) => x.charted)) expect(placeSkills(p.id), p.id).toEqual([]);
    expect(landSkills("no_such_land")).toEqual([]); // unknown land
    expect(isRuleMet({ type: "placeHelped", place: "no_such_place" }, new Set(ALL_SKILLS))).toBe(false); // nothing to help
    expect(isRuleMet({ type: "landHelped", land: "no_such_land" }, new Set(ALL_SKILLS))).toBe(false); // nothing to help
  });

  it("only adds: the newly earned list grows monotonically as mastery grows", () => {
    let owned = new Set<string>(); // nothing owned at the start
    for (let n = 1; n <= ALL_SKILLS.length; n++) {
      const fresh = earnedItems(masteryOf(ALL_SKILLS.slice(0, n)), owned); // master one more skill
      for (const r of fresh) expect(owned.has(r.id)).toBe(false); // each award is new
      owned = new Set([...owned, ...ids(fresh)]); // persist the award
    }
    const earnable = REWARD_CATALOGUE.filter((r) => r.rule.type !== "alwaysOwned"); // everything that can be earned
    expect([...owned].sort()).toEqual(ids(earnable).sort()); // mastering every skill earns the whole catalogue
  });
});
