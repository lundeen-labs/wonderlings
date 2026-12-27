import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LANDS } from "../../../story/lands";
import { castInfo } from "../roster";
import { NATIVE_IDS, JUNGLE_IDS } from "../types";
import { ALL_BACKSTORIES, BACKSTORIES, backstoryOf } from "./index";

const CAST = [...JUNGLE_IDS, ...NATIVE_IDS]; // every animal of every land

describe("animal backstories", () => {
  it("gives every cast member exactly one story", () => {
    const ids = ALL_BACKSTORIES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length); // no animal twice
    expect([...ids].sort()).toEqual([...CAST].sort()); // no animal missing, none extra
  });

  it("fills every field with short, kind sentences", () => {
    for (const b of ALL_BACKSTORIES) {
      for (const field of [b.home, b.story, b.fact, b.tryAgain, b.loves]) {
        expect(field.trim().length, `${b.id}`).toBeGreaterThan(10);
        for (const sentence of field.split(/[.!?]\s/)) {
          expect(sentence.split(/\s+/).length, `${b.id}: ${sentence}`).toBeLessThanOrEqual(22);
        }
        expect(field, `${b.id} praises ability`).not.toMatch(/\b(smartest|genius|born good|naturally gifted)\b/i);
      }
    }
  });

  it("names each animal by its roster name somewhere in its story", () => {
    for (const id of CAST) {
      const b = backstoryOf(id);
      const text = [b.home, b.story, b.tryAgain, b.loves].join(" ");
      expect(text, id).toContain(castInfo(id).name);
      expect(BACKSTORIES[id]).toBe(b);
    }
  });
});

describe("every animal is mapped to its own land", () => {
  // The guide of every place, from story/lands.ts: the source the map, the play screen and the narration read.
  const placeOf = new Map<string, { land: string; landName: string; place: string }>();
  for (const land of LANDS) {
    for (const p of land.places) placeOf.set(p.guide.cast, { land: land.id, landName: land.name, place: p.name });
  }

  it("names the animal's own place or land in its story's home", () => {
    for (const [cast, at] of placeOf) {
      const home = backstoryOf(cast as (typeof CAST)[number]).home;
      expect(home.includes(at.place) || home.includes(at.landName), `${cast}: "${home}" should name ${at.place} or ${at.landName}`).toBe(true);
    }
  });

  it("gives each native the same land on its roster card (game/characters/roster.ts)", () => {
    for (const [cast, at] of placeOf) {
      const card = castInfo(cast as (typeof CAST)[number]);
      if ("land" in card) expect(card.land, cast).toBe(at.land); // the Jungle's cards carry no land: all live there
      else if (cast === "newton") expect(at.land, cast).toBe("wetlands"); // the one drawn jungle animal whose place is elsewhere: Clean-Up Creek (2026-12-10)
      else expect(at.land, cast).toBe("jungle");
    }
  });

  it("draws each animal for the land it guides in (game/characters/land-cast.json)", () => {
    const lands = JSON.parse(readFileSync(resolve(__dirname, "../land-cast.json"), "utf8")) as Record<string, string[]>;
    const landCast = new Map<string, string>();
    for (const [land, ids] of Object.entries(lands)) {
      for (const id of ids) landCast.set(id, land);
    }
    for (const [cast, at] of placeOf) expect(landCast.get(cast), cast).toBe(at.land);
    expect([...landCast.keys()].sort()).toEqual([...CAST].sort()); // every animal mapped once, none extra
  });
});
