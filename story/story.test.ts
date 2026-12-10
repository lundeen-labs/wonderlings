import { describe, expect, it } from "vitest";
import { ANIMALS, castInfo } from "../game/characters/roster"; // every animal's card and role
import { JUNGLE_IDS } from "../game/characters/types"; // the ten drawn spec animals
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { WORLD_LANDS } from "../world/graph"; // the World map's 14 lands, to match against the story's
import { LANDS, livePlaces } from "./lands"; // the story's lands, and the filter that skips charted areas
import { allStoryBeats, dueBeats, localDay, nextBeat, storyState } from "./progress"; // allStoryBeats: what the narration renders
import { CHARTED_SKILLS } from "./skills";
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
  it("are fourteen lands in story order, one to nine places each, one to five skills a place", () => {
    expect(LANDS.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]); // world-design §1: 14 lands
    for (const land of LANDS) {
      expect(land.places.length, land.name).toBeGreaterThanOrEqual(1); // every land has an area
      expect(land.places.length, land.name).toBeLessThanOrEqual(9); // and at most nine (the Jungle, with Butterfly Meadow and Parrot Perch)
      for (const p of land.places) expect(p.skills.length, p.id).toBeGreaterThanOrEqual(1), expect(p.skills.length, p.id).toBeLessThanOrEqual(5); // Toucan Treetops carries five
    }
  });

  it("gives each land the number of areas in world-design §3", () => {
    const want: Record<string, number> = { jungle: 9, reef: 4, sky: 4, desert: 4, mountains: 4, savanna: 4, polar: 4, space: 4, waterfall: 6, orchard: 5, town: 5, grove: 4, canyon: 5, wetlands: 5 }; // world-design §3 headings
    expect(Object.fromEntries(LANDS.map((l) => [l.id, l.places.length]))).toEqual(want); // per-land area count
    expect(LANDS.reduce((n, l) => n + l.places.length, 0)).toBe(67); // world-design §1: 67 areas (Clean-Up Creek joined Rainy Wetlands, Butterfly Meadow and Parrot Perch the Jungle, 2026-12-10)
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

  it("opens the Jungle on the world map's own regions, ids and skills unchanged", () => {
    const jungle = LANDS[0];
    expect(jungle.status).toBe("open");
    const regionIds = new Set(REGIONS.map((r) => r.id));
    expect(livePlaces(jungle).filter((p) => regionIds.has(p.id)).map((p) => [p.id, p.name, p.skills])).toEqual(REGIONS.map((r) => [r.id, r.name, r.skills])); // every region is a live place, unchanged
    expect(livePlaces(jungle).filter((p) => !regionIds.has(p.id)).map((p) => p.id)).toEqual(["jaguar_rocks", "toucan_treetops", "hammock_hollow"]); // and its three newer areas play beside them
    for (const p of livePlaces(jungle)) for (const s of p.skills) expect(SKILL_DAG[s], s).toBeDefined(); // every live place's skills are taught
  });

  it("lists the Jungle's newer areas after its four regions, charting those not open yet, and nowhere else", () => {
    expect(LANDS[0].places.map((p) => p.charted === true)).toEqual([false, false, false, false, false, false, false, true, true]); // the regions, then Jaguar Rocks, Toucan Treetops and Hammock Hollow, all open, then Butterfly Meadow and Parrot Perch (charted)
    expect(LANDS[0].places.slice(4).map((p) => p.id)).toEqual(["jaguar_rocks", "toucan_treetops", "hammock_hollow", "butterfly_meadow", "parrot_perch"]); // world-design §3 table 1, then Butterfly Meadow and Parrot Perch (2026-12-10)
    for (const land of LANDS.filter((l) => l.status !== "open")) for (const p of land.places) expect(p.charted, p.id).toBeUndefined(); // the flag only marks areas of an open land
    for (const p of LANDS[0].places.filter((x) => x.charted)) for (const s of p.skills) expect(SKILL_DAG[s], s).toBeUndefined(); // a charted area has no playable skill
  });

  it("gives Journey one place of her own: Butterfly Meadow, charted, the only home of weight comparison", () => {
    const places = LANDS.flatMap((l) => l.places.map((p) => ({ land: l.id, p })));
    const meadow = places.find((x) => x.p.id === "butterfly_meadow");
    expect(meadow?.land).toBe("jungle");
    expect(meadow?.p).toMatchObject({ name: "Butterfly Meadow", topic: "Heavier & Lighter", charted: true, skills: ["measurement.compare_weight"] });
    expect(meadow?.p.guide.cast).toBe("journey");
    expect(meadow?.p.guide.name).toBe("Journey the Butterfly");
    for (const key of ["stage", "props", "need", "thanks"] as const) expect(meadow?.p[key].length, key).toBeGreaterThan(10);
    expect(places.filter((x) => x.p.guide.cast === "journey")).toHaveLength(1); // one place each
    expect(places.filter((x) => x.p.guide.cast === "zen").map((x) => x.p.id)).toEqual(["hammock_hollow"]);
    const weight = CHARTED_SKILLS.find((s) => s.id === "measurement.compare_weight");
    expect(weight).toMatchObject({ grade: "K" }); // charted, Kindergarten (K.MD.A.1-2)
    expect(SKILL_DAG["measurement.compare_weight"]).toBeUndefined(); // not in the live mastery graph until it opens
    // No other place teaches weight: no other skill id or topic speaks of weight, heavier or lighter.
    const others = places.filter((x) => x.p.id !== "butterfly_meadow");
    for (const { p } of others) {
      expect(p.skills.filter((id) => /weight|heav/.test(id)), p.id).toEqual([]);
      expect(p.topic ?? "", p.id).not.toMatch(/heav|weigh|lighter/i);
    }
    expect(places.find((x) => x.p.id === "kite_ridge")?.p.skills.some((id) => id.startsWith("measurement.compare_length"))).toBe(true); // Kite Ridge keeps length
  });

  it("gives Echo exactly one place: Parrot Perch, charted, the only home of position words", () => {
    const places = LANDS.flatMap((l) => l.places.map((p) => ({ land: l.id, p })));
    const perch = places.find((x) => x.p.id === "parrot_perch");
    expect(perch?.land).toBe("jungle");
    expect(perch?.p).toMatchObject({ name: "Parrot Perch", topic: "Above & Below", charted: true, skills: ["geometry.position"] });
    expect(perch?.p.guide.cast).toBe("echo");
    expect(perch?.p.guide.name).toBe("Echo the Parrot");
    for (const key of ["stage", "props", "need", "thanks"] as const) expect(perch?.p[key].length, key).toBeGreaterThan(10);
    expect(perch?.p.guide.factSource).toMatch(/^https:\/\//); // a sourced fact, like every sibling's
    expect(places.filter((x) => x.p.guide.cast === "echo").map((x) => x.p.id)).toEqual(["parrot_perch"]); // one place each
    const position = CHARTED_SKILLS.filter((s) => s.id === "geometry.position");
    expect(position).toHaveLength(1); // charted once
    expect(position[0]).toMatchObject({ grade: "K" }); // K.G.A.1
    expect(SKILL_DAG["geometry.position"]).toBeUndefined(); // not live until the place opens
    // No other place teaches position words: no other skill id or topic speaks of position, above or below.
    for (const { p } of places.filter((x) => x.p.id !== "parrot_perch")) {
      expect(p.skills.filter((id) => /position(?!al)/.test(id) && id !== "equality.unknown_position"), p.id).toEqual([]);
      expect(p.topic ?? "", p.id).not.toMatch(/above|below|position|where/i);
    }
    expect(places.find((x) => x.p.id === "oasis")?.p.skills).toEqual(["geometry.shapes_2d", "geometry.shapes_3d"]); // the Oasis keeps shapes only
  });

  it("lets every animal guide at most one place, and every Jungle animal exactly one, named in its role", () => {
    const guides = LANDS.flatMap((l) => l.places.map((p) => p.guide.cast));
    expect(new Set(guides).size).toBe(guides.length); // no animal guides two places
    for (const id of JUNGLE_IDS) expect(guides.filter((g) => g === id), id).toHaveLength(1); // all ten drawn spec animals have a home
    for (const land of LANDS) for (const p of land.places) expect(castInfo(p.guide.cast).role, p.guide.cast).toContain(p.name); // the role names its own place
    for (const id of JUNGLE_IDS) expect(ANIMALS[id].role, id).toMatch(/and nowhere else$/); // no cross-land or game-wide role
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

describe("no companion (2026-12-10)", () => {
  it("gives Newton exactly one place, Clean-Up Creek in Rainy Wetlands, teaching taking care of the earth", () => {
    const newtonPlaces = LANDS.flatMap((l) => l.places.filter((p) => p.guide.cast === "newton").map((p) => [l.id, p.id] as const));
    expect(newtonPlaces).toEqual([["wetlands", "cleanup_creek"]]); // one animal, one place
    const wetlands = LANDS.find((l) => l.id === "wetlands");
    const creek = wetlands?.places.at(-1); // after the land's four first places
    expect(creek?.id).toBe("cleanup_creek");
    expect(creek?.name).toBe("Clean-Up Creek");
    expect(creek?.topic).toBe("Taking Care of the Earth");
    expect(creek?.skills).toEqual(["science.earth.care"]);
    const skill = CHARTED_SKILLS.find((s) => s.id === "science.earth.care");
    expect(skill?.grade).toBe("K"); // K-ESS3-3
  });

  it("speaks every story line as the narrator or as the guide of the place it is about", () => {
    const guideOf = new Map(LANDS.flatMap((l) => l.places.map((p) => [p.id, p.guide.cast] as const)));
    for (const beat of [...allStoryBeats(), ...dueBeats({ pKnown: {} })]) {
      if (beat.kind === "prologue" || beat.kind === "arrive_land" || beat.kind === "land_helped") expect(beat.speaker, beat.key).toBe("narrator");
      else expect(beat.speaker, beat.key).toBe(guideOf.get(beat.placeId ?? ""));
      expect(beat.lines.join(" "), beat.key).not.toMatch(/\bI'm Newton\b|Newton's/);
    }
  });

  it("names Newton only at his own place in the story data", () => {
    for (const land of LANDS) {
      for (const text of [land.vehicle, land.souvenir, land.arrival, land.farewell]) expect(text, land.id).not.toMatch(/Newton/);
      for (const p of land.places) if (p.id !== "cleanup_creek") expect(`${p.need} ${p.thanks}`, p.id).not.toMatch(/Newton/);
    }
    expect(TERMS.some((t) => t.code === "companion")).toBe(false); // the glossary has no companion
  });
});

describe("story progress", () => {
  const all = (ids: string[]) => Object.fromEntries(ids.map((s) => [s, 0.99]));
  const jungleSkills = livePlaces(LANDS[0]).flatMap((p) => p.skills); // the skills of the Jungle's four live places

  it("starts with the narrator's prologue and only Banana Grove open", () => {
    const state = storyState({ pKnown: {} });
    expect(state.places.number_meadow).toBe("open");
    expect([state.places.fact_forest, state.places.place_valley, state.places.balance_bay]).toEqual(["waiting", "waiting", "waiting"]);
    const reef = LANDS.find((l) => l.id === "reef")!; // the Coral Reef
    expect(livePlaces(reef).map((p) => p.id)).toEqual(["shell_beach", "kelp_forest", "coral_garden", "octopus_cave"]); // all four of its places play
    for (const place of livePlaces(reef)) expect(state.places[place.id], place.id).toBe("waiting"); // the reef is open, after the Jungle
    expect(state.places.cloud_meadow).toBe("charted"); // a place of a land still being painted stays charted
    const beat = nextBeat({ pKnown: {} }, new Set());
    expect(beat?.key).toBe("prologue");
    expect(beat?.speaker).toBe("narrator"); // no companion: the storyteller opens the saga
    expect(beat?.ask?.placeId).toBe("number_meadow");
  });

  it("keeps the Jungle's charted area out of every story state and moment, and opens the two that play", () => {
    const state = storyState({ pKnown: {}, bypassLocks: true }); // even with the grown-up's unlock
    const charted = LANDS[0].places.filter((p) => p.charted).map((p) => p.id); // the Jungle's areas still being painted
    for (const id of charted) expect(state.places[id], id).toBe("charted"); // never open, never waiting
    for (const place of livePlaces(LANDS[0])) expect(state.places[place.id], place.id).toBe("open"); // every live place opens with the unlock
    expect(livePlaces(LANDS[0])).toHaveLength(7); // the journey's four regions and the three newer areas
    const keys = allStoryBeats().map((b) => `${b.key} ${b.placeId ?? ""} ${b.ask?.placeId ?? ""}`); // every moment the narration renders, with the places it names
    expect(keys.some((k) => charted.some((id) => k.includes(id)))).toBe(false); // no moment names a charted area
    for (const id of ["toucan_treetops", "hammock_hollow"]) expect(keys.some((k) => k.includes(id)), id).toBe(true); // the open ones have their moments
  });

  it("thanks the child for a helped place, stamps it, and points to the next open place", () => {
    const pKnown = all(LANDS[0].places[0].skills);
    const state = storyState({ pKnown });
    expect(state.stamps).toEqual(["number_meadow"]);
    const beat = nextBeat({ pKnown }, new Set(["prologue"]));
    expect(beat?.kind).toBe("place_helped");
    expect(beat?.speaker).toBe("beaker");
    expect(beat?.ask?.placeId).toBe("fact_forest");
  });

  it("gives the souvenir when the whole Jungle is helped, and says the reef is ready", () => {
    const pKnown = all(jungleSkills);
    const state = storyState({ pKnown });
    expect(state.helpedLands).toEqual(["jungle"]);
    expect(state.souvenirs).toEqual(["the jungle compass"]);
    expect(state.currentLand.id).toBe("reef"); // the story moves on to the open reef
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
    expect(shown).toEqual(["prologue", ...livePlaces(LANDS[0]).map((p) => `place_helped:${p.id}`), "land_helped:jungle", "arrive_land:reef"]); // four stamps, the souvenir, then the reef
  });

  it("asks the child back to a place once a day when a mastered skill is due for review", () => {
    const pKnown = all(jungleSkills);
    const input = { pKnown, dueReview: new Set(["fluency.make_ten"]), today: "2026-10-18" };
    const visit = dueBeats(input).find((b) => b.kind === "visit_back");
    expect(visit?.key).toBe("visit_back:2026-10-18");
    expect(visit?.placeId).toBe("fact_forest");
    expect(visit?.lines.join(" ")).not.toMatch(/forgot/i);
    expect(dueBeats({ ...input, today: "2026-10-19" }).find((b) => b.kind === "visit_back")?.key).toBe("visit_back:2026-10-19");
  });

  it("opens every place of an open land with the grown-up's unlock, never a charted one", () => {
    const state = storyState({ pKnown: {}, bypassLocks: true });
    expect(livePlaces(LANDS[0]).every((p) => state.places[p.id] === "open")).toBe(true); // every live place opens
    expect(LANDS[0].places.filter((p) => p.charted).every((p) => state.places[p.id] === "charted")).toBe(true); // a charted area never does
    for (const place of livePlaces(LANDS.find((l) => l.id === "reef")!)) expect(state.places[place.id], place.id).toBe("open"); // the reef is open: its live places open too
    expect(state.places.coral_garden).toBe("open"); // Clementine's bar models and three schools play
    expect(state.places.octopus_cave).toBe("open"); // Inky's pearl path plays too
    expect(state.places.cloud_meadow).toBe("charted"); // nor does a land still being painted
  });

  it("keeps a stamp once earned, even when one review slip drops the skill under the bar", () => {
    const skills = LANDS[0].places[0].skills;
    const pKnown = { ...all(skills), [skills[0]]: 0.92 };
    expect(storyState({ pKnown }).places.number_meadow).not.toBe("helped");
    expect(storyState({ pKnown, earned: new Set(skills) }).places.number_meadow).toBe("helped");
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
