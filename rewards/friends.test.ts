import { describe, it, expect } from "vitest";
import { ANIMALS } from "../game/characters";
import { WONDERLINGS, REGIONS } from "./catalog";
import { FRIENDS, friendConcepts, friendshipHearts, guideForWonderling, PRACTICE } from "./friends";
import { friendshipWords } from "./FriendshipMoment";

const ALL = new Set(WONDERLINGS.map((m) => m.id));

describe("Jungle Friends", () => {
  it("has every jungle animal exactly once, and not Newton, whose place is in Rainy Wetlands", () => {
    expect(FRIENDS.map((f) => f.animal).sort()).toEqual(Object.keys(ANIMALS).filter((id) => id !== "newton").sort());
  });

  it("only uses the stored Wonderling ids, so progress saved before the revamp still counts", () => {
    for (const f of FRIENDS) {
      expect(f.wonderlingIds.length, f.animal).toBeGreaterThan(0);
      for (const id of f.wonderlingIds) expect(ALL.has(id), `${f.animal}:${id}`).toBe(true);
      expect(new Set(f.wonderlingIds).size, f.animal).toBe(f.wonderlingIds.length);
    }
    // Every skill grows at least one friendship besides Journey's.
    for (const id of ALL) {
      expect(FRIENDS.filter((f) => f.animal !== "journey" && f.wonderlingIds.includes(id)).length, id).toBeGreaterThan(0);
    }
  });

  it("each station guide grows with exactly its station's skills", () => {
    for (const region of REGIONS) {
      const friend = FRIENDS.find((f) => f.animal === region.guide);
      const skills = WONDERLINGS.filter((m) => m.region === region.id).map((m) => m.id);
      expect([...(friend?.wonderlingIds ?? [])].sort(), region.id).toEqual(skills.sort());
    }
  });

  it("no friend loses a heart an old save earned: hearts for the eight pre-2026-12-10 Wonderlings never drop", () => {
    // The friendships as they were before one-more-one-less and the box anywhere were added.
    const before: Record<string, string[]> = {
      beaker: ["tally", "howmany", "moreless"],
      rhythm: ["tenny", "sumo"],
      atlas: ["teenie", "rodney"],
      pixel: ["equa"],
      echo: ["howmany", "moreless", "equa"],
      palette: ["tally", "tenny", "teenie", "equa"],
      sage: ["moreless", "sumo", "rodney", "equa"],
      zen: ["tenny", "teenie", "rodney"],
    };
    const oldIds = ["tally", "howmany", "moreless", "tenny", "sumo", "teenie", "rodney", "equa"];
    // Every subset of the old eight, so any old save is covered.
    for (let mask = 0; mask < 1 << oldIds.length; mask++) {
      const owned = new Set(oldIds.filter((_, i) => mask & (1 << i)));
      for (const f of FRIENDS) {
        const was = (before[f.animal] ?? oldIds).filter((id) => owned.has(id)).length;
        expect(friendshipHearts(f, owned), `${f.animal} ${[...owned]}`).toBeGreaterThanOrEqual(was);
      }
    }
  });

  it("no friend loses a heart any save earned: all 1024 sets of the ten Wonderlings, against the friendships of 2026-12-10", () => {
    // The friendships as they stood when Zen and Journey each got one place of their own (2026-12-10).
    const ALL_IDS = WONDERLINGS.map((m) => m.id);
    const before: Record<string, string[]> = {
      beaker: ["tally", "nextdoor", "howmany", "moreless"],
      rhythm: ["tenny", "sumo"],
      atlas: ["teenie", "rodney"],
      pixel: ["equa", "boxy"],
      echo: ["howmany", "moreless", "equa"],
      palette: ["tally", "tenny", "teenie", "equa"],
      sage: ["moreless", "sumo", "rodney", "equa", "boxy"],
      zen: ["tenny", "teenie", "rodney"],
      journey: ALL_IDS,
    };
    expect(ALL_IDS).toHaveLength(10);
    expect(Object.keys(before).sort()).toEqual(FRIENDS.map((f) => f.animal).sort()); // no friend dropped
    for (let mask = 0; mask < 1 << ALL_IDS.length; mask++) {
      const owned = new Set(ALL_IDS.filter((_, i) => mask & (1 << i)));
      for (const f of FRIENDS) {
        const was = before[f.animal].filter((id) => owned.has(id)).length;
        expect(friendshipHearts(f, owned), `${f.animal} ${[...owned]}`).toBeGreaterThanOrEqual(was);
      }
    }
  });

  it("has no game-wide mentor friend; Journey keeps every skill's heart (saves never lose one), as a friendship, not a role", () => {
    expect(FRIENDS.some((f) => f.animal === "newton")).toBe(false); // Newton is no companion or math mentor
    const journey = FRIENDS.find((f) => f.animal === "journey");
    expect(journey?.wonderlingIds.length).toBe(WONDERLINGS.length);
  });

  it("hearts are a pure count of mastered skills: same progress, same hearts", () => {
    const beaker = FRIENDS.find((f) => f.animal === "beaker");
    if (!beaker) throw new Error("no beaker");
    expect(friendshipHearts(beaker, new Set())).toBe(0);
    expect(friendshipHearts(beaker, new Set(["tally", "howmany"]))).toBe(2);
    expect(friendshipHearts(beaker, ALL)).toBe(4);
    expect(friendshipHearts(beaker, new Set(["howmany", "tally"]))).toBe(friendshipHearts(beaker, new Set(["tally", "howmany"])));
    expect(friendConcepts(beaker)).toEqual(["Counting", "One more, one less", "How many in all", "More & less"]);
  });

  it("a mastered skill's moment belongs to its station guide, praising the practice", () => {
    const tally = WONDERLINGS.find((m) => m.id === "tally");
    const howmany = WONDERLINGS.find((m) => m.id === "howmany");
    if (!tally || !howmany) throw new Error("catalog changed");
    expect(guideForWonderling(tally)).toBe("beaker");
    expect(friendshipWords([tally], new Set(["tally"]))).toEqual({
      headline: "Beaker is your friend now!",
      praise: "You kept practising counting until you knew it.",
    });
    expect(friendshipWords([howmany], new Set(["tally", "howmany"])).headline).toBe("You and Beaker are even closer friends!");
    for (const m of WONDERLINGS) {
      expect(PRACTICE[m.id], m.id).toBeTruthy();
      expect(friendshipWords([m], ALL).praise).not.toMatch(/clever|smart|genius|best/i);
    }
  });
});
