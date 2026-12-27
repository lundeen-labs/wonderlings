import { describe, it, expect } from "vitest"; // vitest test API
import { suggestPlace, onRampLine, onRampPlace, readiness, scorePlaces, READY_AT, type PickPlace } from "./pick"; // the pick functions under test
import { JUNGLE_STATIONS } from "../worldmap/stations"; // the Jungle map's live stations, in path order

// The live places as the pick sees them: id, name and skills (the same table the map uses).
const PLACES: PickPlace[] = JUNGLE_STATIONS.map((r) => ({ id: r.id, name: r.name, skills: r.skills }));
const ALL_KNOWN = 0.99; // a P(known) above the 95% mastery threshold
const known = (skills: readonly string[]) => Object.fromEntries(skills.map((s) => [s, ALL_KNOWN])); // every listed skill mastered
const skillsOf = (id: string) => PLACES.find((p) => p.id === id)?.skills ?? []; // one place's skills

describe("the suggested place (architecture §3.3)", () => { // suite: the suggested place
  it("suggests Banana Grove on a fresh profile, and the reason names no animal", () => { // test: fresh profile gets Banana Grove
    const pick = suggestPlace({ places: PLACES, pKnown: {}, due: new Set(), recent: [] }); // nothing practised yet
    expect(pick?.placeId).toBe("number_meadow"); // counting has no prerequisites; ties go to the earlier place on the path
    expect(pick?.reason).toMatch(/^Banana Grove is suggested next, because .+ is ready to learn next\. Score 70%/); // 0.5 + 0.2
    expect(pick?.reason).not.toMatch(/Newton/); // no companion animal (2026-12-10)
  });

  it("moves on to Lily Pond once Banana Grove is mastered", () => { // test: mastering the grove moves on
    const pick = suggestPlace({ places: PLACES, pKnown: known(skillsOf("number_meadow")), due: new Set(), recent: ["number_meadow"] }); // just played the grove
    expect(pick?.placeId).toBe("fact_forest"); // making ten builds on cardinality, and Lily Pond is next on the path
  });

  it("prefers a place with a review due over one with nothing to do", () => { // test: a due review wins
    const pKnown = known(PLACES.flatMap((p) => p.skills)); // all mastered: no fringe anywhere
    const pick = suggestPlace({ places: PLACES, pKnown, due: new Set(["place_value.teen"]), recent: [] }); // one review due
    expect(pick?.placeId).toBe("place_valley"); // Tower Cliffs holds the review
    expect(pick?.reason).toContain("is due for a review"); // and says so
  });

  it("never suggests the same place twice in a row when another is as good", () => { // test: no repeat in a row
    const pKnown = known(PLACES.flatMap((p) => p.skills)); // nothing new, nothing due
    const pick = suggestPlace({ places: PLACES, pKnown, due: new Set(), recent: ["number_meadow", "fact_forest"] }); // two recent places, so a third wins
    expect(pick?.placeId).toBe("place_valley"); // the first place not in the last two sessions
  });

  it("scores are the documented weighted sum, each part in range", () => { // test: scores are the weighted sum
    for (const s of scorePlaces({ places: PLACES, pKnown: {}, due: new Set(["fluency.make_ten"]), recent: ["fact_forest"] })) { // score every place
      expect([0, 1]).toContain(s.fringe); // fringe is 0 or 1
      expect(s.review).toBeGreaterThanOrEqual(0); // review is a share
      expect(s.review).toBeLessThanOrEqual(1); // review is at most 1
      expect(s.total).toBeCloseTo(0.5 * s.fringe + 0.3 * s.review + 0.2 * s.variety, 10); // the documented formula
    }
  });

  it("returns no suggestion when there are no places", () => { // test: nothing to suggest
    expect(suggestPlace({ places: [], pKnown: {}, due: new Set(), recent: [] })).toBeNull();
  });

  it("readiness is the product of the prerequisites' P(known), with the 20% prior for unpractised ones", () => { // test: readiness is a product with a prior
    expect(readiness("number_sense.count", {})).toBe(1); // no prerequisites
    expect(readiness("number_sense.cardinality", {})).toBeCloseTo(0.2, 10); // count unpractised: the prior
    expect(readiness("number_sense.cardinality", { "number_sense.count": 0.9 })).toBeCloseTo(0.9, 10); // count known 90%
    expect(READY_AT).toBe(0.6); // the ready line of architecture §3.3
  });

  it("offers the earliest place that teaches a missing prerequisite, and nothing when every skill is ready", () => { // test: the on-ramp place and line
    expect(onRampPlace(PLACES, "place_valley", {})?.id).toBe("number_meadow"); // teens need cardinality, taught in Banana Grove
    const counted = known(["number_sense.count", "number_sense.cardinality", "fluency.make_ten"]); // counting and making ten mastered
    expect(onRampPlace(PLACES, "balance_bay", counted)?.id).toBe("fact_forest"); // equal sides need adding within 20, taught at Lily Pond
    expect(onRampPlace(PLACES, "number_meadow", {})).toBeNull(); // counting needs nothing: no easier place
    expect(onRampPlace(PLACES, "nowhere", {})).toBeNull(); // an unknown place has no on-ramp
    expect(onRampLine("Banana Grove")).toBe("Want to try Banana Grove for a bit?"); // an offer, never a verdict
  });
});
