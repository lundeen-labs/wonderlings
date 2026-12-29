// The World's words and numbers: every land shown (SHOW_UNBUILT_LANDS), one dot per area with the right shape,
// labels with counts in words, the 52 spoken lines, and the grown-ups' World key totals.
import { describe, expect, it } from "vitest";
import { SHOW_UNBUILT_LANDS } from "../core/constants";
import { LANDS, livePlaces } from "../story/lands";
import { storyState } from "../story/progress";
import { HOME_LAND, WORLD_LANDS, signpostsOf } from "./graph";
import { PAINTED_LANDS } from "./pieces";
import { areaDot, guideHello, hostLine, hostVoice, landDots, landIsBuilt, landLabel, mapLand, percent, shownLands, shownSignposts, signpostLabel, signpostLine, storyLand, worldKey, worldLines } from "./state";

const story = storyState({ pKnown: {} }); // a child with nothing mastered

describe("world state", () => {
  it("shows all 14 lands and every arrow while SHOW_UNBUILT_LANDS is on", () => {
    expect(SHOW_UNBUILT_LANDS).toBe(true); // the product decision for this build
    expect(shownLands()).toHaveLength(14); // the whole world
    for (const l of WORLD_LANDS) expect(shownSignposts(l.id)).toEqual(signpostsOf(l.id)); // no arrow hidden
  });

  it("knows all 14 lands are open and built", () => {
    expect(WORLD_LANDS.filter((l) => landIsBuilt(l.id))).toHaveLength(14);
  });

  it("paints every land", () => {
    expect(new Set(PAINTED_LANDS)).toEqual(new Set(WORLD_LANDS.map((l) => l.id))); // one painting per land
  });

  it("gives one dot per area, a star for a mastered area, a half ring once practised, rings for charted areas", () => {
    for (const land of LANDS) expect(landDots(land.id, story, {})).toHaveLength(land.places.length); // dots = places
    const jungle = storyLand("jungle"); // the open land
    const grove = jungle.places[0]; // Banana Grove
    const all = Object.fromEntries(grove.skills.map((s) => [s, 0.99])); // every skill mastered
    expect(areaDot(jungle, grove, storyState({ pKnown: all }), Object.fromEntries(grove.skills.map((s) => [s, { pKnown: 0.99 }])))).toBe("star"); // helped
    expect(areaDot(jungle, grove, story, { [grove.skills[0]]: { pKnown: 0.4 } })).toBe("half"); // started
    expect(areaDot(jungle, grove, story, {})).toBe("ring"); // not started
    const charted = { ...grove, charted: true as const }; // a hypothetical charted area stays a ring
    expect(areaDot(jungle, charted, story, { [charted.skills[0]]: { pKnown: 0.4 } })).toBe("ring"); // charted areas stay rings
    const sky = storyLand("sky"); // open land
    expect(areaDot(sky, sky.places[0], story, { [sky.places[0].skills[0]]: { pKnown: 0.4 } })).toBe("half"); // started in an open land
  });

  it("says a land's counts in words, with its subject and host", () => {
    const reef = storyLand("reef"); // Coral Reef, four areas
    expect(landLabel("reef", ["star", "ring", "half", "ring"])).toBe("Coral Reef. Math. Four places, one helped. Host: Shelly the Hermit Crab.");
    expect(landLabel("sky", ["ring", "ring", "ring", "ring"])).toBe("Sky Isles. Math. Four places, none helped. Host: Bluebell the Bluebird.");
    expect(reef.places).toHaveLength(4); // the label's "Four" comes from the data
    expect(landLabel("jungle", landDots("jungle", story, {}))).toBe("Wonderlings Jungle. Math. Seven places, none helped. Host: Newton the Elephant.");
  });

  it("labels a signpost with direction, land, subject and area count", () => {
    const east = signpostsOf("jungle").find((s) => s.dir === "east"); // the Jungle's east arrow
    expect(east && signpostLabel(east)).toBe("Go east to Word Waterfall. Reading. Six places."); // world-design §4 example
    expect(signpostLine("waterfall")).toBe("This way to Word Waterfall, for reading!"); // the host's line
  });

  it("has each open land's own arrival line, spoken in the host's own voice", () => {
    expect(hostLine("sky")).toBe(storyLand("sky").arrival);
    expect(hostLine("reef")).toBe("Splash! We are under the sea. Who lives here?");
    expect(hostLine("space")).toBe(storyLand("space").arrival);
    expect(hostVoice("space")).toBe("lumi"); // in Lumi's own voice
  });

  it("gives every land a host that lives there, and every guide a hello in its own voice", () => {
    for (const land of LANDS.filter((l) => l.id !== HOME_LAND)) { // Newton hosts the Jungle, his home
      const host = mapLand(land.id).host; // the land's host
      expect(land.places.some((p) => p.guide.cast === host.cast)).toBe(true); // the host is one of the land's own guides
    }
    const shell = LANDS.find((l) => l.id === "reef")!.places[0]; // Shell Beach
    expect(guideHello(shell)).toBe("Click, clack! I am Shelly the Hermit Crab. Let's look in the pools!"); // sound, name, catchphrase
    expect(worldLines()).toContainEqual({ text: guideHello(shell), speaker: "shelly" }); // rendered in Shelly's voice
  });

  it("lists 109 World lines: the hello, 13 land pages, 38 signposts and 57 guide hellos", () => {
    expect(worldLines()).toHaveLength(1 + 13 + 38 + 57); // world-design §2: 38 arrows; 57 areas beyond the Jungle
  });

  it("counts the World key from the data: 3 subjects, 14 lands, 64 areas", () => {
    const rows = worldKey(new Set()); // nothing mastered
    const total = rows[rows.length - 1]; // the whole World
    expect(total).toMatchObject({ kind: "total", subjects: 3, lands: 14, areas: 64, mastered: 0 }); // world-design §1 table
    expect(total.playable).toBe(LANDS.filter((l) => l.status === "open").flatMap(livePlaces).length); // every live place of an open land: the Jungle's five (its regions and Toucan Treetops) and the reef's four
    const subjects = rows.filter((r) => r.kind === "subject"); // one row per subject
    expect(subjects.map((r) => [r.name, r.lands, r.areas])).toEqual([["Math", 8, 35], ["Reading", 3, 16], ["Science", 3, 13]]); // world-design §1 table
    const grove = storyLand("jungle").places[0]; // Banana Grove's skills
    const some = worldKey(new Set(grove.skills)).find((r) => r.name === "Wonderlings Jungle"); // the Jungle's row with Banana Grove mastered
    expect(some && some.mastered).toBe(grove.skills.length); // its skills count as mastered
    expect(percent(1, 4)).toBe("25%"); // a whole percentage
    expect(percent(0, 0)).toBe("no skills"); // nothing to share
  });
});
