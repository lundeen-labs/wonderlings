import { describe, it, expect } from "vitest";
import { LANDS } from "../story/lands";
import { WORLD_LANDS } from "../world/graph";
import { CUES, SFX_EVENTS, SOUND_LANDS, type SoundLandId } from "./soundIds";
import { musicManifestSchema, type LandMusic as ManifestLand, type LoopFile as ManifestLoop, type MusicManifest } from "./musicManifest";
import type { LandMusic as EngineLand, LoopFile as EngineLoop } from "./musicLoader";
import { activityProfile, sceneForView } from "./scenes";
import { AREAS_AWAITING_MUSIC, fixtureManifest } from "./musicFixture";

/*
 * The three audio packages (the engine, MUSIC's rendered files, SFX's synthesized effects) agree on the same
 * lands, places, guides and keys (docs/plans/specs/audio-music-sfx.md section 4.1). MUSIC's manifest and SFX's
 * module are built in parallel: until a file exists, its checks run against nothing and say so, so the engine's
 * suite stays green while the others are still being made.
 */

// Optional: present once MUSIC has rendered (public/audio/music/manifest.json) and SFX has written audio/sfx.
const MANIFESTS = import.meta.glob<{ default: unknown }>("../public/audio/music/manifest.json", { eager: true });
interface SfxLike {
  SFX_PALETTES?: Record<string, { land: string; tonicMidi: number; countScale: readonly number[]; arrival: readonly number[] }>;
  sfxFor?: (event: string, ctx: Record<string, unknown>) => unknown;
}
const SFX = import.meta.glob<SfxLike>("./sfx/effects.ts", { eager: true });

const manifestRaw = Object.values(MANIFESTS)[0]?.default;
// A manifest MUSIC is still rendering may not validate yet: its own test (audio/musicManifest.test.ts) reports that;
// the agreement checks wait for a valid one.
const parsedManifest = manifestRaw === undefined ? null : musicManifestSchema.safeParse(manifestRaw);
const manifest: MusicManifest | null = parsedManifest?.success ? parsedManifest.data : null;
const sfx: SfxLike | null = Object.values(SFX)[0] ?? null;

/** Every guide and host, by cast id (the jungle cast through its places, every native through its land). */
const GUIDES = new Set<string>([
  ...LANDS.flatMap((land) => land.places.map((p) => p.guide.cast)),
  ...WORLD_LANDS.map((l) => l.host.cast),
]);

describe("the soundscapes agree with the world", () => {
  it("has one soundscape per land of world/graph.ts, plus the World map's own", () => {
    expect([...SOUND_LANDS].sort()).toEqual(["world", ...WORLD_LANDS.map((l) => l.id)].sort());
    expect(new Set(SOUND_LANDS).size).toBe(SOUND_LANDS.length);
  });

  it("names eleven effects and the two cues every land renders", () => {
    expect(SFX_EVENTS).toHaveLength(11);
    expect(CUES.every((cue) => (SFX_EVENTS as readonly string[]).includes(cue))).toBe(true);
  });

  it("hears every live place of every land as an area of its own land, and reading lands as quiet", () => {
    for (const land of LANDS) {
      for (const place of land.places) {
        const scene = sceneForView({ view: "activity", landId: "jungle", regionId: place.id, gateOpen: false, storyMoment: false });
        if ((land.status === "open" && !place.charted) || land.id === "jungle") {
          expect(scene, place.id).toEqual({ kind: "area", land: land.id, place: place.id });
        }
      }
    }
    expect(activityProfile("waterfall")).toBe("quiet");
    expect(activityProfile("orchard")).toBe("quiet");
    expect(activityProfile("town")).toBe("quiet");
    expect(activityProfile("reef")).toBe("music");
  });

  it("the engine's fixture covers every land and every place, charted ones included", () => {
    const fixture = fixtureManifest();
    for (const id of SOUND_LANDS) expect(fixture.lands[id], id).toBeDefined();
    for (const land of LANDS) for (const place of land.places) expect(fixture.lands[land.id as SoundLandId]?.areas[place.id], place.id).toBeDefined();
  });
});

// Compile time: what MUSIC's schema describes fits what the engine's loader reads (tsc fails here if they drift).
const fitsLand = (land: ManifestLand): EngineLand => land;
const fitsLoop = (loop: ManifestLoop): EngineLoop => loop;

describe("MUSIC's manifest agrees (skipped until it is rendered)", () => {
  it("has a schema whose land and loop types fit the engine's loader", () => {
    const loop = fixtureManifest().lands.jungle?.bed;
    expect(loop && fitsLoop({ ...loop, channels: 2, truePeakDb: -3, lra: 1 } as ManifestLoop).loopFrames).toBe(loop?.loopFrames);
    expect(typeof fitsLand).toBe("function");
  });

  // Every soundscape being present is MUSIC's own check (audio/musicManifest.test.ts); this one checks each land
  // the manifest has against the world, so a land rendered so far already agrees.
  it.skipIf(manifest === null)("gives each rendered land every place's area loop and the engine's activity profile", () => {
    const m = manifest as MusicManifest;
    for (const id of SOUND_LANDS) {
      const land = m.lands[id];
      if (!land) continue;
      expect(land.activityProfile, id).toBe(activityProfile(id));
      for (const place of LANDS.find((l) => l.id === id)?.places ?? []) if (!AREAS_AWAITING_MUSIC.has(place.id)) expect(land.areas[place.id], `${id}/${place.id}`).toBeDefined(); // a place added since the render waits for the next one
    }
  });

  it.skipIf(manifest === null)("divides every land loop exactly into its area loops (the bed and the area motif never drift)", () => {
    const m = manifest as MusicManifest;
    for (const id of SOUND_LANDS) {
      const land = m.lands[id];
      if (!land) continue;
      expect(land.motif.loopFrames, id).toBe(land.bed.loopFrames);
      for (const [place, loop] of Object.entries(land.areas)) expect(land.bed.loopFrames % loop.loopFrames, `${id}/${place}`).toBe(0);
    }
  });
});

describe("SFX's palettes and stings agree (skipped until audio/sfx exists)", () => {
  it.skipIf(sfx?.SFX_PALETTES === undefined)("has a palette for every soundscape, in the manifest's key", () => {
    const palettes = sfx?.SFX_PALETTES ?? {};
    for (const id of SOUND_LANDS) {
      const palette = palettes[id];
      expect(palette, id).toBeDefined();
      expect(palette?.countScale, id).toHaveLength(5);
      const music = manifest?.lands[id];
      if (!music || !palette) continue;
      expect(palette.tonicMidi, id).toBe(music.tonicMidi);
      expect(palette.countScale.every((step) => music.scale.includes(step % 12)), id).toBe(true);
      if (music.motifHead) expect([...palette.arrival], id).toEqual(music.motifHead);
    }
  });

  it.skipIf(sfx?.sfxFor === undefined)("has a sting for every guide and host", () => {
    for (const cast of GUIDES) {
      const recipe = sfx?.sfxFor?.("guide", { land: "jungle", calm: false, variant: 0, cast });
      expect(recipe, cast).not.toBeNull();
    }
  });
});
