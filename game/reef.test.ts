// The Coral Reef's open places play on the engine's boards in the reef's own look and words: the place's
// guide hosts, hops and cheers; shells, the sandbar and the clam seesaw replace the Jungle's pieces and boards.
import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { SKILL_DAG } from "../mastery/dag";
import { boardThemeFor, guideFor, numberLineTheme, placeGuide } from "./guides";
import { praiseFor, skinFor, storyFor } from "./story";
import { numberLookFor } from "./padArt";
import { landById, livePlaces, openPlaceById } from "../story/lands"; // the reef's places, and the land a placed item is in

const reef = CONTENT.filter((a) => a.place !== undefined && openPlaceById(a.place)?.land.id === "reef"); // every item of the Coral Reef
const REEF_PLACES = livePlaces(landById("reef")!); // the reef's places that play, from story/lands.ts
const find = (id: string): Activity => {
  const item = CONTENT.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item;
};

describe("the Coral Reef's items", () => {
  it("live only in the reef's open places, each place's skill in the engine's graph and carrying items", () => {
    expect(REEF_PLACES.map((p) => p.id)).toEqual(["shell_beach", "kelp_forest", "coral_garden", "octopus_cave"]); // every reef place plays
    expect(new Set(reef.map((a) => a.place))).toEqual(new Set(REEF_PLACES.map((p) => p.id)));
    for (const skill of REEF_PLACES.flatMap((p) => p.skills)) {
      expect(SKILL_DAG[skill], skill).toBeDefined();
      expect(reef.filter((a) => a.skills.includes(skill)).length, skill).toBeGreaterThan(10);
    }
  });

  it("are hosted by the place's own guide, never a Jungle animal", () => {
    const host: Record<string, string> = { shell_beach: "shelly", kelp_forest: "otto", coral_garden: "clementine", octopus_cave: "inky" };
    for (const item of reef) expect(guideFor(item)).toBe(host[item.place ?? ""]);
    expect(placeGuide(find("fact:7+3"))).toBeUndefined(); // a Jungle item has no place guide
    expect(guideFor(find("fact:7+3"))).toBe("rhythm"); // and keeps its Jungle host
  });

  it("play on the reef's boards with the reef's pieces", () => {
    const hop = find("reef:shell_beach:hop:8-3");
    expect(boardThemeFor(hop)).toBe("tide");
    expect(numberLineTheme(hop)).toBe("tide");
    expect(skinFor(hop, "marker")).toBe("shelly");
    expect(skinFor(find("reef:kelp_forest:hop:15-4"), "marker")).toBe("otto");
    const clam = find("reef:shell_beach:parts:8-3");
    expect(boardThemeFor(clam)).toBe("clam");
    expect(skinFor(clam, "weight")).toBe("shell");
    expect(skinFor(clam, "weight", "pictorial")).toBe("dot"); // the pictorial tier still draws plain marks
  });

  it("speak in the guide's words and cheer in its sound, naming the work", () => {
    expect(storyFor(find("reef:shell_beach:hop:8-3")).ask).toBe("Click, clack! The waves took 3 of my 8 shells. Hop me back 3. How many are left?");
    expect(storyFor(find("reef:shell_beach:parts:8-3")).ask).toBe("Click, clack! I had 8 shells. 3 are in my shell. Put the rest on the empty side to level the clam!");
    expect(storyFor(find("reef:kelp_forest:fact:13-10")).ask).toBe("Splish! There were 13 otters. 10 are still here. Count on from 10 to 13. How many swam away?");
    expect(praiseFor(find("reef:kelp_forest:hop:15-4"), true)).toBe("Splish! 15 take away 4 is 11. 11 otters stay!");
    expect(praiseFor(find("reef:shell_beach:parts:8-3"), false)).toBe("You kept trying! Both sides are 5. The clam is level!");
    for (const item of reef) expect(storyFor(item).ask, item.id).not.toMatch(/banana|monkey|frog|lily|Ribbit|coconut/i); // nothing from the Jungle
  });
});

describe("each place's numbers belong to it", () => {
  it("draws Shell Beach's numbers as clams, Kelp Forest's as bubbles, and the Jungle's facts as lily pads", () => {
    expect(numberLookFor(find("reef:shell_beach:fact:7-2"))).toBe("clam");
    expect(numberLookFor(find("reef:kelp_forest:fact:13-10"))).toBe("bubble");
    expect(numberLookFor(find("fact:3+4"))).toBe("lily"); // Rhythm's facts at Lily Pond
    expect(numberLookFor(find("balance:?+3=5"))).toBe("plain"); // a Jungle board keeps its own pieces
    expect(numberLineTheme(find("reef:shell_beach:hop:8-3"))).toBe("tide"); // clams on the sandbar
    expect(numberLineTheme(find("reef:kelp_forest:hop:15-4"))).toBe("kelp"); // bubbles along the kelp
    expect(boardThemeFor(find("reef:kelp_forest:hop:15-4"))).toBe("kelp");
  });
});
