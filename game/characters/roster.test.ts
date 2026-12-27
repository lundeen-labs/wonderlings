// The cast: every land has its own animals, each animal guides one place, and each has its own voice.
import { readdirSync, readFileSync } from "node:fs"; // the sprite folders and the voice table on disk
import { resolve } from "node:path"; // paths from the repo root
import { describe, expect, it } from "vitest";
import { LANDS } from "../../story/lands";
import { ANIMALS, castInfo, NATIVES } from "./roster";
import { DRAWN, JUNGLE_IDS, NATIVE_IDS } from "./types";

const ROOT = resolve(import.meta.dirname, "..", ".."); // the repo root
const VOICES = JSON.parse(readFileSync(resolve(ROOT, "scripts/narration/voices.json"), "utf-8")) as Record<string, { profile?: string; target_hz?: number }>; // each speaker's voice settings

describe("the cast", () => {
  it("draws exactly the animals whose sprite folders ship", () => {
    const landIds = new Set<string>(LANDS.map((l) => l.id)); // every land's id, to recognise relit sets
    const animalOf = (name: string) => name.slice(0, name.lastIndexOf("-")); // "pixel-waterfall" -> "pixel"
    const isRelit = (name: string) => name.includes("-") && landIds.has(name.slice(name.lastIndexOf("-") + 1)); // "<animal>-<land>": an animal relit for one land (GPU brief 4.2)
    const dirs = readdirSync(resolve(ROOT, "public/sprites"), { withFileTypes: true }).filter((d) => d.isDirectory()); // every folder under public/sprites
    const folders = dirs
      .filter((d) => !["jungle", "lands", "pieces", "props", "words"].includes(d.name) && !isRelit(d.name)) // animal folders, not the paintings (the jungle's, every other land's map), the Blender-rendered game pieces, the science props, the reading word pictures nor relit sets
      .map((d) => d.name)
      .sort(); // in a stable order
    expect(folders).toEqual([...DRAWN].sort()); // DRAWN can never claim frames that are not there
    for (const d of dirs.filter((x) => isRelit(x.name))) {
      // a relit set only ever relights an animal that is already drawn
      expect((DRAWN as readonly string[]).includes(animalOf(d.name)), `${d.name} relights an undrawn animal`).toBe(true); // its animal half is in DRAWN
    }
  });

  it("gives every land beyond the Jungle only its own animals, each guiding one place", () => {
    const seen = new Map<string, string>(); // cast id -> the place it guides
    for (const land of LANDS.filter((l) => l.id !== "jungle")) {
      for (const place of land.places) {
        const id = place.guide.cast; // who guides here
        if (id === "newton") {
          expect([land.id, place.id]).toEqual(["wetlands", "cleanup_creek"]); // Newton's one place: Clean-Up Creek in Rainy Wetlands
          continue; // he is a drawn BrainBuddies animal, not one of the natives
        }
        expect((JUNGLE_IDS as readonly string[]).includes(id), `${place.id} borrows the jungle's ${id}`).toBe(false); // no other jungle animal outside the Jungle
        expect(NATIVES[id as keyof typeof NATIVES].land, `${id} does not live in ${land.id}`).toBe(land.id); // it lives in this land
        expect(seen.has(id), `${id} guides both ${seen.get(id)} and ${place.id}`).toBe(false); // one place each
        seen.set(id, place.id); // remember it
        expect(place.guide.name).toBe(castInfo(id).fullName); // the name comes from the roster
      }
    }
    expect([...seen.keys()].sort()).toEqual([...NATIVE_IDS].sort()); // every native guides somewhere
  });

  it("gives every animal at most one place in the whole World (no companion), and Newton exactly Clean-Up Creek", () => {
    const places = LANDS.flatMap((l) => l.places.map((p) => [p.guide.cast, p.id] as const)); // every place and its guide
    const guides = places.map(([id]) => id);
    expect(new Set(guides).size).toBe(guides.length); // one animal, one place
    expect(places.filter(([id]) => id === "newton").map(([, place]) => place)).toEqual(["cleanup_creek"]);
  });

  it("gives every animal its own voice: a profile, a pitch, and a reader no other animal has", () => {
    const ids = [...Object.keys(ANIMALS), ...NATIVE_IDS]; // the whole cast
    for (const id of ids) {
      expect(VOICES[id], `${id} has no voice`).toBeDefined(); // a row in voices.json
      expect(VOICES[id].profile, `${id} has no tone`).toBeTruthy(); // its tone in words
    }
    for (const id of NATIVE_IDS) expect(VOICES[id].profile?.toLowerCase()).toContain(NATIVES[id].voice.toLowerCase()); // the tone the roster describes
    const credits = JSON.parse(readFileSync(resolve(ROOT, "scripts/narration/voice-credits.json"), "utf-8")) as Record<string, { libritts_r_speaker: string }>; // who each voice is cloned from
    const readers = ids.map((id) => credits[id]?.libritts_r_speaker); // one reader per animal
    expect(readers.every(Boolean)).toBe(true); // every animal has a reader
    expect(new Set(readers).size).toBe(readers.length); // and no two share one
  });
});
