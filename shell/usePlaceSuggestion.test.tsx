import "fake-indexeddb/auto";
import { describe, it, expect, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { deleteDB } from "idb";
import { usePlaceSuggestion, type PlaceSuggestionInput } from "./usePlaceSuggestion";
import { ONRAMP_MISSES } from "../mastery/pick";
import { openWonderlingsDB, putAttempt } from "../persistence/db";
import { CONTENT } from "../content/index";
import { placeOf } from "../game/guides";

const NONE = new Set<string>(); // nothing due for review
const base: PlaceSuggestionInput = { db: null, pKnown: {}, due: NONE, playing: null }; // a fresh profile on the map

afterEach(async () => {
  await deleteDB("mathlings");
});

describe("usePlaceSuggestion", () => {
  it("suggests Banana Grove on a fresh profile and offers nothing on the map", () => {
    const { result } = renderHook(() => usePlaceSuggestion(base));
    expect(result.current.pick?.placeId).toBe("number_meadow");
    expect(result.current.onRamp).toBeNull();
  });

  it("offers an easier place after a run of first-try misses, said by the place's own animal, and stops when the child stays", () => {
    const { result } = renderHook(() => usePlaceSuggestion({ ...base, playing: "place_valley" })); // teens with nothing practised
    for (let i = 0; i < ONRAMP_MISSES - 1; i++) act(() => result.current.noteAnswer(false));
    expect(result.current.onRamp).toBeNull(); // not yet
    act(() => result.current.noteAnswer(false));
    expect(result.current.onRamp?.place.id).toBe("number_meadow"); // cardinality is taught in Banana Grove
    expect(result.current.onRamp?.speaker).toBe("atlas"); // Tower Cliffs' own animal makes the offer
    act(() => result.current.stay());
    expect(result.current.onRamp).toBeNull();
  });

  it("a first-try success ends the run of misses", () => {
    const { result } = renderHook(() => usePlaceSuggestion({ ...base, playing: "place_valley" }));
    for (let i = 0; i < ONRAMP_MISSES - 1; i++) act(() => result.current.noteAnswer(false));
    act(() => result.current.noteAnswer(true));
    act(() => result.current.noteAnswer(false));
    expect(result.current.onRamp).toBeNull();
  });

  it("reads the places played last from the attempt log, so a just-played place is not suggested again", async () => {
    const db = await openWonderlingsDB();
    const grove = CONTENT.find((item) => placeOf(item).place === "number_meadow"); // an item played in Banana Grove
    if (!grove) throw new Error("Banana Grove serves no item");
    await putAttempt(db, { activityId: grove.id, skills: grove.skills, correct: true, predicted: 0.5, ts: 1 });
    const { result } = renderHook(() => usePlaceSuggestion({ ...base, db }));
    await waitFor(() => expect(result.current.pick?.placeId).toBe("toucan_treetops")); // the other place ready on a fresh profile
    db.close();
  });
});
