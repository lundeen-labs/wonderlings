import { describe, it, expect } from "vitest";
import { ACTIVITIES } from "../story/activities/index";
import { BOARD_IDS } from "../story/activities/boards";
import { BOARD_ANSWER } from "./boardModes";
import { isNoMix, LOOK_ALIKES, lookAlikesOf, NO_MIX_GROUPS } from "./lookAlikes";
import { mixSlot } from "./mix";

const KNOWN = new Set(ACTIVITIES.flatMap((r) => [r.skill, ...(r.covers ?? [])]));

describe("mixing data", () => {
  it("names only skills of the activity list", () => {
    for (const [a, b] of LOOK_ALIKES) expect([KNOWN.has(a), KNOWN.has(b)], `${a} ${b}`).toEqual([true, true]);
    for (const group of Object.values(NO_MIX_GROUPS)) for (const s of group) expect(KNOWN.has(s), s).toBe(true);
  });

  it("never mixes a new letter sound or word with another new one", () => {
    for (const group of Object.values(NO_MIX_GROUPS)) {
      for (const fresh of group) {
        const others = group.filter((s) => s !== fresh);
        expect(mixSlot(99, 99, others, isNoMix(fresh), isNoMix, () => true), fresh).toBeNull();
      }
    }
  });

  it("finds look-alikes both ways", () => {
    expect(lookAlikesOf("subtraction.within_20")).toEqual(["fluency.add_within_20"]);
    expect(lookAlikesOf("fluency.add_within_20")).toEqual(["subtraction.within_20"]);
  });
});

describe("board answer modes", () => {
  it("declares build or pick for every board", () => {
    expect(Object.keys(BOARD_ANSWER).sort()).toEqual([...BOARD_IDS].sort());
  });
});
