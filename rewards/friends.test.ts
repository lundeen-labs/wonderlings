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

  it("has no game-wide mentor friend, and Journey grows with every skill", () => {
    expect(FRIENDS.some((f) => f.animal === "newton")).toBe(false); // Newton is no companion or math mentor
    const journey = FRIENDS.find((f) => f.animal === "journey");
    expect(journey?.wonderlingIds.length).toBe(WONDERLINGS.length);
  });

  it("hearts are a pure count of mastered skills: same progress, same hearts", () => {
    const beaker = FRIENDS.find((f) => f.animal === "beaker");
    if (!beaker) throw new Error("no beaker");
    expect(friendshipHearts(beaker, new Set())).toBe(0);
    expect(friendshipHearts(beaker, new Set(["tally", "howmany"]))).toBe(2);
    expect(friendshipHearts(beaker, ALL)).toBe(3);
    expect(friendshipHearts(beaker, new Set(["howmany", "tally"]))).toBe(friendshipHearts(beaker, new Set(["tally", "howmany"])));
    expect(friendConcepts(beaker)).toEqual(["Counting", "How many in all", "More & less"]);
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
