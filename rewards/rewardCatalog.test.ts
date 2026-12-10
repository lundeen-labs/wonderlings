/**
 * Catalogue invariants (expansion plan §8 Wave A tests): unique ids; every skill, place and land a
 * rule names exists in `mastery/dag.ts` or `story/lands.ts` and can actually be earned; every item
 * has a plain-words rule and a picture file that exists under `public/`.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { existsSync } from "node:fs"; // checks art files on disk
import { resolve } from "node:path"; // builds the path to `public/`
import { SKILL_DAG } from "../mastery/dag"; // the skills that exist
import { LANDS, livePlaces } from "../story/lands"; // the places and lands that exist
import { frameUrl } from "../game/characters/sprites"; // the app's own sprite URL builder
import { sceneUrl } from "../game/environment/JungleBackdrop"; // the app's own scene URL builder
import { WONDERLINGS } from "./catalog"; // the 10 Wonderlings the characters must mirror
import {
  ALWAYS_OWNED_THEME_IDS, // the free themes
  BACKGROUNDS, // scenery items
  CHARACTERS, // Wonderling companions
  REWARD_CATALOGUE, // every item
  STICKERS, // sticker items
  STICKER_SECTIONS, // the sticker book's sections
  THEMES, // theme items
  openLands, // the lands whose places play today
  souvenirName, // a souvenir as a sticker name
  describeRule, // the plain-words rule writer
  rewardById, // id lookup
  sceneArt, // scene art builder
  spriteArt, // sprite art builder
} from "./rewardCatalog";
import { landSkills, placeSkills } from "./earn"; // skill resolution for place and land rules
import { REWARD_KINDS } from "./rewardTypes"; // the four kinds

const PUBLIC_DIR = resolve(__dirname, "../public"); // where shipped art lives

describe("rewards/rewardCatalog", () => {
  it("gives every item a unique id across all kinds", () => {
    const ids = REWARD_CATALOGUE.map((r) => r.id); // every id in the catalogue
    expect(new Set(ids).size).toBe(ids.length); // no id appears twice
  });

  it("has the planned counts per kind: stickers from every open land, the 10 Wonderlings", () => {
    const live = openLands().map((l) => livePlaces(l)).filter((ps) => ps.length > 0); // each open land's live places
    const expected = live.reduce((n, ps) => n + ps.flatMap((p) => p.skills).length + ps.length + 1, 0) + 4; // skills + places + the land, per land, then 4 milestones
    expect(STICKERS.length).toBe(expected); // today: Jungle 8 + 4 + 1, Coral Reef 4 + 2 + 1, milestones 4 = 24
    expect(CHARACTERS.length).toBe(10); // the 10 Wonderlings
    expect(BACKGROUNDS.length).toBe(6); // jungle path + 4 places + whole map
    expect(THEMES.length).toBe(7); // default, calm, high contrast + 4 decorative
    expect(REWARD_CATALOGUE.length).toBe(STICKERS.length + 23); // the sum: 10 characters + 6 backgrounds + 7 themes
    for (const r of REWARD_CATALOGUE) expect(REWARD_KINDS).toContain(r.kind); // only the four kinds
  });

  it("reuses the 10 Wonderlings as characters with the same ids, names and skills", () => {
    expect(CHARACTERS.map((c) => c.id)).toEqual(WONDERLINGS.map((m) => m.id)); // same ids, same order: old saves keep working
    for (const m of WONDERLINGS) {
      const c = rewardById(m.id); // the character item for this Wonderling
      expect(c?.kind).toBe("character"); // it is a character
      expect(c?.name).toBe(m.name); // the name comes from the Wonderling data, not a copy
      expect(c?.rule).toEqual({ type: "skillMastered", skill: m.skill }); // earned as before: master its skill
    }
  });

  it("gives every live place of every open land a sticker per skill and a thank-you with its name", () => {
    for (const land of openLands()) {
      for (const place of livePlaces(land)) {
        const thanks = rewardById(`sticker.place.${place.id}`); // the place's thank-you
        expect(thanks?.rule, place.id).toEqual({ type: "placeHelped", place: place.id }); // earned by helping the place
        expect(thanks?.name, place.id).toBe(`${place.name} thank-you`); // it carries the place's name
        if (place.guide.sprite) expect(thanks?.art.file, place.id).toContain(`sprites/${place.guide.sprite}/`); // pictured by the place's guide
        for (const skill of place.skills) {
          const sticker = STICKERS.find((r) => r.rule.type === "skillMastered" && r.rule.skill === skill); // the skill's sticker
          expect(sticker, `${place.id} ${skill}`).toBeDefined(); // every skill has one
        }
      }
    }
  });

  it("gives every open land besides the Jungle its souvenir as a sticker for helping every live place", () => {
    const others = openLands().filter((l) => l.id !== "jungle" && livePlaces(l).length > 0); // the Coral Reef today
    expect(others.map((l) => l.id)).toContain("reef"); // the reef is open
    for (const land of others) {
      const souvenir = rewardById(`sticker.land.${land.id}`); // its land sticker
      expect(souvenir?.rule, land.id).toEqual({ type: "landHelped", land: land.id }); // earned by helping the whole land
      expect(souvenir?.name, land.id).toBe(souvenirName(land.souvenir)); // named for the land's souvenir
      expect(souvenir?.art.file, land.id).toBe(`sprites/lands/${land.id}/map.webp`); // pictured by the land's painting
    }
    expect(rewardById("sticker.land.reef")?.name).toBe("Shiny shell porthole"); // "a shiny shell porthole" in lands.ts
    expect(souvenirName("the Star Map")).toBe("Star Map"); // "the" goes too
    expect(souvenirName("an apple-wood steering wheel")).toBe("Apple-wood steering wheel"); // and "an"
  });

  it("gives charted lands and charted areas no stickers until they open", () => {
    const stickerPlaces = new Set(STICKERS.flatMap((r) => (r.rule.type === "placeHelped" ? [r.rule.place] : []))); // places with a thank-you
    for (const land of LANDS) {
      for (const place of land.places) {
        const live = land.status === "open" && !place.charted; // playable today
        expect(stickerPlaces.has(place.id), `${land.id} ${place.id}`).toBe(live); // a sticker exactly when it plays
      }
    }
  });

  it("splits the sticker book into a section per open land, then the milestones, covering every sticker once", () => {
    expect(STICKER_SECTIONS.map((s) => s.id)).toEqual([...openLands().filter((l) => livePlaces(l).length > 0).map((l) => l.id), "milestones"]); // story order, milestones last
    expect(STICKER_SECTIONS.flatMap((s) => s.stickers.map((r) => r.id))).toEqual(STICKERS.map((r) => r.id)); // every sticker, once, in book order
    for (const s of STICKER_SECTIONS) expect(existsSync(resolve(PUBLIC_DIR, s.art.file)), s.id).toBe(true); // each section's picture ships
  });

  it("pictures the always-owned themes with paintings, not animals (Zen and Newton live in their own places)", () => {
    for (const id of ALWAYS_OWNED_THEME_IDS) expect(rewardById(id)?.art.source, id).toBe("jungle-scene");
  });

  it("names only skills that exist in the mastery DAG", () => {
    for (const r of REWARD_CATALOGUE) {
      if (r.rule.type === "skillMastered") expect(SKILL_DAG[r.rule.skill], r.id).toBeDefined(); // the skill is in the graph
    }
  });

  it("names only live places and lands from story/lands.ts, whose skills all exist in the DAG", () => {
    const livePlaceIds = new Set(LANDS.flatMap((l) => livePlaces(l).map((p) => p.id))); // places that count today
    const landIds = new Set(LANDS.map((l) => l.id)); // every land
    for (const r of REWARD_CATALOGUE) {
      if (r.rule.type === "placeHelped") {
        expect(livePlaceIds.has(r.rule.place), r.id).toBe(true); // the place exists and is live
        const skills = placeSkills(r.rule.place); // what helping it means
        expect(skills.length, r.id).toBeGreaterThan(0); // it can be helped
        for (const s of skills) expect(SKILL_DAG[s], `${r.id} ${s}`).toBeDefined(); // every skill is playable
      }
      if (r.rule.type === "landHelped") {
        expect(landIds.has(r.rule.land), r.id).toBe(true); // the land exists
        const skills = landSkills(r.rule.land); // what helping it means
        expect(skills.length, r.id).toBeGreaterThan(0); // it can be helped
        for (const s of skills) expect(SKILL_DAG[s], `${r.id} ${s}`).toBeDefined(); // every skill is playable
      }
    }
  });

  it("keeps skill-count milestones reachable with the skills that exist", () => {
    const total = Object.keys(SKILL_DAG).length; // how many skills can be mastered today
    for (const r of REWARD_CATALOGUE) {
      if (r.rule.type === "skillsMasteredCount") {
        expect(r.rule.count, r.id).toBeGreaterThanOrEqual(1); // never earned by doing nothing
        expect(r.rule.count, r.id).toBeLessThanOrEqual(total); // never out of reach
      }
    }
  });

  it("gives every item a child-facing name and a plain-words rule that matches its rule", () => {
    for (const r of REWARD_CATALOGUE) {
      expect(r.name.trim().length, r.id).toBeGreaterThan(0); // a name to read and hear
      expect(r.ruleText, r.id).toBe(describeRule(r.rule)); // the sentence is written from the rule itself
      expect(r.ruleText, r.id).toMatch(/^(Earned by|Always yours)/); // reads as a rule a grown-up understands
      expect(r.ruleText, r.id).not.toMatch(/\b(streak|hurry|before it|limited|random|chance)\b/i); // no pressure or luck words
    }
  });

  it("writes rules in plain words", () => {
    expect(rewardById("sticker.skill.tenny")?.ruleText).toBe("Earned by mastering making ten"); // the plan's own example
    expect(rewardById("background.number_meadow")?.ruleText).toBe("Earned by helping Banana Grove (mastering all of its skills)"); // a place rule
    expect(rewardById("sticker.land.jungle")?.ruleText).toBe("Earned by helping every place in Wonderlings Jungle"); // a land rule
    expect(rewardById("sticker.milestone.1")?.ruleText).toBe("Earned by mastering 1 skill in all"); // singular
    expect(rewardById("theme.autumn")?.ruleText).toBe("Earned by mastering 8 skills in all"); // plural
  });

  it("points every item at an art file that exists under public/", () => {
    const missing = REWARD_CATALOGUE.filter((r) => !existsSync(resolve(PUBLIC_DIR, r.art.file))).map((r) => `${r.id}: ${r.art.file}`); // items whose picture is absent
    expect(missing).toEqual([]); // every picture ships
  });

  it("builds art paths exactly as the app's own sprite and scene URL builders do", () => {
    vi.stubEnv("BASE_URL", "/"); // the app's base path, as Vite sets it
    expect(frameUrl("beaker", "celebrate2", 1).endsWith(`/${spriteArt("beaker", "celebrate2", 1).file}`)).toBe(true); // same sprite file
    expect(sceneUrl("pond", 1).endsWith(`/${sceneArt("pond", 1).file}`)).toBe(true); // same scene file
    vi.unstubAllEnvs(); // restore the environment for other tests
  });
});
