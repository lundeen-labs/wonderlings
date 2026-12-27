import { describe, it, expect } from "vitest"; // test runner API
import { PLUGS, plugFor, READING_PLUG, SCIENCE_PLUG } from "./plugs"; // the plug registry and lookups under test
import { LANDS } from "../story/lands"; // the World lands used to check places

const placeIds = new Set(LANDS.flatMap((l) => l.places.map((p) => p.id))); // every place in the World

describe("kind plugs", () => { // the reading and science plugs
  it("each type belongs to exactly one plug, and math types to none", () => { // each type maps to one plug
    const all = PLUGS.flatMap((p) => p.types as readonly string[]); // every plugged type
    expect(new Set(all).size).toBe(all.length); // no type in two plugs
    expect(plugFor("rhyme_pair")).toBe(READING_PLUG as unknown); // reading
    expect(plugFor("push_pull")).toBe(SCIENCE_PLUG as unknown); // science
    expect(plugFor("make_ten")).toBeUndefined(); // the math kinds keep their own code
  });

  it("places every item in a real place of the World, in its own subject's land", () => { // every item sits in a real place of its subject land
    const subjectLands = { reading: ["waterfall", "orchard", "town"], science: ["grove", "canyon", "wetlands"] }; // world-design §3 // lands each subject may use
    for (const plug of PLUGS) { // check every plug
      for (const item of plug.items()) { // check every item of the plug
        const place = plug.place(item); // where it is played
        expect(placeIds.has(place), `${item.id} → ${place}`).toBe(true); // a real place
        const land = LANDS.find((l) => l.places.some((p) => p.id === place))!; // its land
        expect(subjectLands[plug.subject], `${item.id} in ${land.id}`).toContain(land.id); // the right subject's land
      }
    }
  });

  it("gives every plugged item an ask, praise and a full ladder", () => { // every item has an ask, praise and four hints
    for (const plug of PLUGS) { // check every plug
      for (const item of plug.items()) { // check every item of the plug
        expect(plug.ask(item).length, item.id).toBeGreaterThan(0); // an ask
        expect(plug.praise(item, true).length, item.id).toBeGreaterThan(0); // praise
        expect(Object.keys(plug.hints(item)).sort(), item.id).toEqual(["narrowed", "nudge", "strategy", "worked"]); // four rungs
      }
    }
  });
});
