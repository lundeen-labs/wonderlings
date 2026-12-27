import { describe, it, expect } from "vitest";
import { ACTIVITIES } from "./activities";
import { EXTRA_SKILLS, finishedLands, heldLandsAfter } from "./finished";
import { LANDS, livePlaces } from "./lands";
import type { Land } from "./types";

/** Every skill of a land's live places, each mastered. */
function mastered(land: Land): Record<string, number> {
  return Object.fromEntries(livePlaces(land).flatMap((p) => p.skills.map((s) => [s, 1])));
}

const jungle = LANDS.find((l) => l.id === "jungle") as Land;

describe("story/finished", () => {
  it("lists the six extras exactly as the activity list marks them", () => {
    expect([...EXTRA_SKILLS].sort()).toEqual(ACTIVITIES.filter((r) => r.extra).map((r) => r.skill).sort());
  });

  it("finishes a land once every live place's skills are held, and not before", () => {
    const all = mastered(jungle);
    expect(finishedLands(all, new Set())).toContain("jungle");
    const [first] = Object.keys(all);
    expect(finishedLands({ ...all, [first]: 0.2 }, new Set())).not.toContain("jungle");
    expect(finishedLands({ ...all, [first]: 0.2 }, new Set([first])), "a skill earned for good still counts").toContain("jungle");
  });

  it("never needs an extra: a place's extra skill is left out", () => {
    const place = livePlaces(jungle)[0];
    const lands = LANDS.map((l) => (l.id === "jungle" ? { ...l, places: l.places.map((p) => (p.id === place.id ? { ...p, skills: [...p.skills, "ready.turn_flip"] } : p)) } : l));
    expect(finishedLands(mastered(jungle), new Set(), lands)).toContain("jungle");
  });

  it("counts no land a child has not reached", () => {
    expect(finishedLands({}, new Set())).toEqual([]);
  });

  it("only adds to the saved list, keeping every saved id (unknown ones too)", () => {
    expect(heldLandsAfter(["jungle"], ["jungle"])).toBeNull();
    expect(heldLandsAfter(["future_land"], [])).toBeNull();
    expect(heldLandsAfter(["future_land"], ["jungle", "reef"])).toEqual(["future_land", "jungle", "reef"]);
    expect(heldLandsAfter(["reef"], ["jungle", "reef"])).toEqual(["reef", "jungle"]);
  });
});
