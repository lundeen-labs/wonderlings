import { describe, expect, it } from "vitest";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { WORLD_LANDS } from "../world/graph"; // the World map's 14 lands, to match against the story's
import { LANDS, livePlaces } from "./lands"; // the story's lands, and the filter that skips charted areas
import { allStoryBeats, dueBeats, localDay, nextBeat, storyState } from "./progress"; // allStoryBeats: what the narration renders
import { CHARTED_SKILLS } from "./skills";
import { GRADE_ORDER, gradeBadgeLabel, LAND_GRADE_BANDS, PLACE_GRADE_CATALOG } from "./gradeCatalog";
import { BANNED_CHILD_WORDS, TERMS } from "./terms"; // the banned words, and the frozen terminology table (story bible §3)

describe("the story's terminology table", () => {
  it("never gives a child a banned word and keeps every code unique", () => {
    const codes = TERMS.map((t) => t.code); // the stable ids data and tests use
    expect(new Set(codes).size).toBe(codes.length); // two terms sharing a code would make the table ambiguous
    for (const term of TERMS) {
      const childWords = term.child.toLowerCase().split(/[^a-z]+/); // the words a child hears or reads for this term
      for (const banned of BANNED_CHILD_WORDS) expect(childWords, `${term.code} uses "${banned}"`).not.toContain(banned); // writing rule: none of the banned words
    }
  });
});

const ALL_SKILLS = new Map<string, readonly string[]>([
  ...Object.values(SKILL_DAG).map((n) => [n.id, n.prerequisites] as const),
  ...CHARTED_SKILLS.map((s) => [s.id, s.prerequisites] as const),
]);
const placeOfSkill = new Map<string, { land: number; place: string }>();
for (const land of LANDS) for (const p of land.places) for (const s of p.skills) placeOfSkill.set(s, { land: land.order, place: p.id });

/** Every sentence a child hears or reads in the story data. */
function childLines(): string[] {
  const out: string[] = [];
  for (const land of LANDS) {
    out.push(land.arrival, land.farewell);
    for (const p of land.places) out.push(p.need, p.thanks, p.guide.catchphrase, p.guide.fact);
  }
  return out;
}

describe("the saga's lands", () => {
  it("are fourteen lands in story order, one to seven places each, one to five skills a place", () => {
    expect(LANDS.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]); // world-design §1: 14 lands
    for (const land of LANDS) {
      expect(land.places.length, land.name).toBeGreaterThanOrEqual(1); // every land has an area
      expect(land.places.length, land.name).toBeLessThanOrEqual(7); // and at most seven (the Jungle)
      for (const p of land.places) expect(p.skills.length, p.id).toBeGreaterThanOrEqual(1), expect(p.skills.length, p.id).toBeLessThanOrEqual(5); // Toucan Treetops carries five
    }
  });

  it("gives each land the number of areas in world-design §3", () => {
    const want: Record<string, number> = { jungle: 7, reef: 4, sky: 4, desert: 4, mountains: 4, savanna: 4, polar: 4, space: 4, waterfall: 6, orchard: 5, town: 5, grove: 4, canyon: 5, wetlands: 4 }; // world-design §3 headings
    expect(Object.fromEntries(LANDS.map((l) => [l.id, l.places.length]))).toEqual(want); // per-land area count
    expect(LANDS.reduce((n, l) => n + l.places.length, 0)).toBe(64); // world-design §1: 64 areas
  });

  it("puts every story land on the World map and every World land in the story", () => {
    expect(new Set(LANDS.map((l) => l.id))).toEqual(new Set(WORLD_LANDS.map((l) => l.id))); // the two lists hold the same ids
    expect(LANDS).toHaveLength(WORLD_LANDS.length); // and no id twice
  });

  it("gives every place a topic card and a unique id", () => {
    const ids = LANDS.flatMap((l) => l.places.map((p) => p.id)); // every place id in the World
    expect(new Set(ids).size).toBe(ids.length); // no id used twice
    for (const land of LANDS) for (const p of land.places) expect(p.topic?.trim().length ?? 0, p.id).toBeGreaterThan(0); // a topic word on every card
  });

  it("opens all 14 lands and 64 places with non-decreasing grade order and no charted flag", () => {
    expect(LANDS.every((l) => l.status === "open")).toBe(true);
    expect(LANDS.flatMap((l) => l.places)).toHaveLength(64);
    for (const land of LANDS) {
      expect(land.gradeBand).toBe(LAND_GRADE_BANDS[land.id]);
      for (let i = 0; i < land.places.length; i++) {
        const p = land.places[i];
        expect(p.charted, p.id).toBeUndefined();
        const meta = PLACE_GRADE_CATALOG[p.id];
        expect(meta, p.id).toBeDefined();
        expect(p.grade).toBe(meta.grade);
        expect(p.guide.cast).toBe(meta.cast);
        expect(p.activityType).toBe(meta.activityType);
        if (i > 0) {
          expect(GRADE_ORDER[p.grade], `${land.id}:${land.places[i - 1].id}->${p.id}`).toBeGreaterThanOrEqual(
            GRADE_ORDER[land.places[i - 1].grade],
          );
        }
      }
    }
    expect(gradeBadgeLabel("PK")).toBe("PK");
    expect(gradeBadgeLabel("K")).toBe("K");
    expect(gradeBadgeLabel("1")).toBe("G1");
    expect(gradeBadgeLabel("5")).toBe("G5");
  });

  it("keeps the Jungle's four regions and three newer areas live, ordered PK to K", () => {
    const jungle = LANDS[0];
    expect(jungle.status).toBe("open");
    const regionIds = new Set(REGIONS.map((r) => r.id));
    expect(jungle.places.map((p) => p.id)).toEqual([
      "jaguar_rocks",
      "toucan_treetops",
      "number_meadow",
      "hammock_hollow",
      "fact_forest",
      "place_valley",
      "balance_bay",
    ]);
    for (const r of REGIONS) {
      const found = jungle.places.find((p) => p.id === r.id);
      expect(found, r.id).toBeDefined();
      expect(found?.name).toBe(r.name);
      expect(found?.skills).toEqual(r.skills);
      expect(regionIds.has(r.id)).toBe(true);
    }
    for (const p of livePlaces(jungle)) for (const s of p.skills) expect(SKILL_DAG[s], s).toBeDefined();
  });

  it("leaves zero charted places anywhere in the world", () => {
    for (const land of LANDS) {
      expect(livePlaces(land)).toHaveLength(land.places.length);
      for (const p of land.places) expect(p.charted, p.id).toBeUndefined();
    }
  });

  it("gives every skill exactly one home, and every home skill exists", () => {
    const homes = LANDS.flatMap((l) => l.places.flatMap((p) => p.skills));
    expect(new Set(homes).size).toBe(homes.length);
    expect(new Set(homes)).toEqual(new Set(ALL_SKILLS.keys()));
  });

  it("keeps the charted skills apart from the engine's skills", () => {
    for (const s of CHARTED_SKILLS) expect(SKILL_DAG[s.id]).toBeUndefined();
    expect(new Set(CHARTED_SKILLS.map((s) => s.id)).size).toBe(CHARTED_SKILLS.length); // no charted id listed twice
  });

  it("never asks for a skill before the land that teaches its prerequisites", () => {
    for (const [skill, pre] of ALL_SKILLS) {
      for (const p of pre) {
        expect(ALL_SKILLS.has(p), `${skill} needs unknown ${p}`).toBe(true);
        expect(placeOfSkill.get(p)?.land ?? 0, `${skill} (land ${placeOfSkill.get(skill)?.land}) needs ${p}`).toBeLessThanOrEqual(placeOfSkill.get(skill)?.land ?? 0);
      }
    }
  });

  it("has no cycle in the whole skill graph", () => {
    const state = new Map<string, "visiting" | "done">();
    const visit = (id: string): boolean => {
      if (state.get(id) === "done") return false;
      if (state.get(id) === "visiting") return true;
      state.set(id, "visiting");
      const cyclic = (ALL_SKILLS.get(id) ?? []).some(visit);
      state.set(id, "done");
      return cyclic;
    };
    expect([...ALL_SKILLS.keys()].some(visit)).toBe(false);
  });

  it("gives each land one gateway or more for its finale to wait on", () => {
    const gateways = new Set([...Object.values(SKILL_DAG).filter((n) => n.gateway).map((n) => n.id), ...CHARTED_SKILLS.filter((s) => s.gateway).map((s) => s.id)]);
    for (const land of LANDS) expect(land.places.some((p) => p.skills.some((s) => gateways.has(s))), land.name).toBe(true);
  });

  it("gives every guide a sound, a catchphrase and a sourced animal fact", () => {
    for (const land of LANDS)
      for (const p of land.places) {
        expect(p.guide.sound.length).toBeGreaterThan(0);
        expect(p.guide.catchphrase.length).toBeGreaterThan(0);
        expect(p.guide.factSource, `${p.guide.name}'s fact needs a source`).toMatch(/^https:\/\//);
      }
  });

  it("never gives one animal two areas inside the same land", () => {
    for (const land of LANDS) {
      const names = land.places.map((p) => p.guide.name); // the guides of this land's areas
      expect(new Set(names).size, land.name).toBe(names.length); // world-design §5: no animal guides twice in a land
    }
  });

  it("writes every child line short, with no banned words and no idle numbers in decimals", () => {
    for (const line of childLines()) {
      for (const sentence of line.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const w of BANNED_CHILD_WORDS) expect(line.toLowerCase(), line).not.toMatch(new RegExp(`\\b${w}\\b`));
      expect(line).not.toMatch(/\d\.\d/);
    }
  });
});

describe("story progress", () => {
  const all = (ids: string[]) => Object.fromEntries(ids.map((s) => [s, 0.99]));
  const jungleSkills = livePlaces(LANDS[0]).flatMap((p) => p.skills); // the skills of the Jungle's four live places

  it("starts with Newton's prologue and root places open across the open world", () => {
    const state = storyState({ pKnown: {} });
    expect(state.places.toucan_treetops).toBe("open");
    expect(state.places.number_meadow).toBe("open");
    expect([state.places.fact_forest, state.places.place_valley, state.places.balance_bay]).toEqual(["waiting", "waiting", "waiting"]);
    const reef = LANDS.find((l) => l.id === "reef")!;
    expect(livePlaces(reef).map((p) => p.id)).toEqual(["shell_beach", "kelp_forest", "coral_garden", "octopus_cave"]);
    for (const place of livePlaces(reef)) expect(state.places[place.id], place.id).toBe("waiting");
    expect(state.places.cloud_meadow).toBe("waiting");
    expect(state.places.rhyme_rocks).toBe("open");
    const beat = nextBeat({ pKnown: {} }, new Set());
    expect(beat?.key).toBe("prologue");
    expect(beat?.ask?.placeId).toBe("toucan_treetops");
  });

  it("opens all 64 places with bypassLocks and generates allStoryBeats without exponential blowup", () => {
    const state = storyState({ pKnown: {}, bypassLocks: true });
    for (const land of LANDS) {
      for (const place of land.places) expect(state.places[place.id], place.id).toBe("open");
    }
    const beats = allStoryBeats();
    expect(beats.length).toBeGreaterThan(64);
    for (const id of ["jaguar_rocks", "toucan_treetops", "hammock_hollow", "washaway_banks"]) {
      expect(beats.some((b) => b.placeId === id || b.ask?.placeId === id), id).toBe(true);
    }
  });

  it("thanks the child for a helped place without broken stamp lines, and points to the next open place", () => {
    const meadow = LANDS[0].places.find((p) => p.id === "number_meadow")!;
    const pKnown = all(meadow.skills);
    const state = storyState({ pKnown });
    expect(state.stamps).toEqual(["number_meadow"]);
    const beat = dueBeats({ pKnown }).find((b) => b.key === "place_helped:number_meadow");
    expect(beat?.kind).toBe("place_helped");
    expect(beat?.speaker).toBe("beaker");
    expect(beat?.lines.join(" ")).not.toMatch(/stamp goes in your journal/i);
    expect(beat?.ask?.placeId).toBeDefined();
  });

  it("gives the souvenir when the whole Jungle is helped, and says the reef is ready", () => {
    const pKnown = all(jungleSkills);
    const state = storyState({ pKnown });
    expect(state.helpedLands).toEqual(["jungle"]);
    expect(state.souvenirs).toEqual(["Newton's compass"]);
    expect(state.currentLand.id).toBe("reef");
    const land = dueBeats({ pKnown }).find((b) => b.kind === "land_helped");
    expect(land?.lines.join(" ")).toMatch(/Coral Reef is ready for us/);
  });

  it("shows each moment once, in order", () => {
    const pKnown = all(jungleSkills);
    const seen = new Set<string>();
    const shown: string[] = [];
    for (let b = nextBeat({ pKnown }, seen); b; b = nextBeat({ pKnown }, seen)) {
      shown.push(b.key);
      seen.add(b.key);
    }
    expect(shown).toEqual(["prologue", ...livePlaces(LANDS[0]).map((p) => `place_helped:${p.id}`), "land_helped:jungle", "arrive_land:reef"]);
  });

  it("invites the child back with curiosity copy (no parasocial pressure) once a day", () => {
    const pKnown = all(jungleSkills);
    const input = { pKnown, dueReview: new Set(["fluency.make_ten"]), today: "2026-10-18" };
    const visit = dueBeats(input).find((b) => b.kind === "visit_back");
    expect(visit?.key).toBe("visit_back:2026-10-18");
    expect(visit?.placeId).toBe("fact_forest");
    expect(visit?.lines.join(" ")).not.toMatch(/forgot|miss you|waiting for you|lonely|sad/i);
    expect(dueBeats({ ...input, today: "2026-10-19" }).find((b) => b.kind === "visit_back")?.key).toBe("visit_back:2026-10-19");
  });

  it("opens every place across all 14 lands with bypassLocks", () => {
    const state = storyState({ pKnown: {}, bypassLocks: true });
    expect(LANDS.every((l) => l.places.every((p) => state.places[p.id] === "open"))).toBe(true);
    expect(state.places.coral_garden).toBe("open");
    expect(state.places.octopus_cave).toBe("open");
    expect(state.places.cloud_meadow).toBe("open");
  });

  it("keeps a stamp once earned, even when one review slip drops the skill under the bar", () => {
    const meadow = LANDS[0].places.find((p) => p.id === "number_meadow")!;
    const pKnown = { ...all(meadow.skills), [meadow.skills[0]]: 0.92 };
    expect(storyState({ pKnown }).places.number_meadow).not.toBe("helped");
    expect(storyState({ pKnown, earned: new Set(meadow.skills) }).places.number_meadow).toBe("helped");
  });

  it("uses the local calendar day for the once-a-day visit", () => {
    expect(localDay(new Date(2026, 9, 18, 23, 30))).toBe("2026-10-18");
    expect(localDay(new Date(2026, 0, 5, 0, 5))).toBe("2026-01-05");
  });

  it("says a new land's arrival only after the land before it is helped", () => {
    const lands = LANDS.slice(0, 2).map((l) => ({ ...l, status: "open" as const }));
    const reef = lands[1].places.flatMap((p) => p.skills);
    expect(reef.length).toBeGreaterThan(0);
    expect(dueBeats({ pKnown: {} }, lands).some((b) => b.kind === "arrive_land")).toBe(false);
    expect(dueBeats({ pKnown: all(jungleSkills) }, lands).some((b) => b.key === "arrive_land:reef")).toBe(true);
  });

  it("never points the prologue at a place already helped", () => {
    const pKnown = all(jungleSkills);
    const beat = dueBeats({ pKnown })[0];
    expect(beat.key).toBe("prologue");
    expect(beat.ask?.placeId).toBe("shell_beach"); // past the helped Jungle, to the reef's first place
    expect(storyState({ pKnown }).places[beat.ask?.placeId ?? ""]).not.toBe("helped");
  });
});
