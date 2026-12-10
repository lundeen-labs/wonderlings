/**
 * A stand-in for MUSIC's manifest, for the engine's tests and the e2e suite while the real one is being rendered:
 * every land of the spec's table (section 1.2) with loop lengths made whole seconds (critique H1), area loops of
 * the same harmony, ambience about 3 s longer than the music loop (critique M7), cues of 2.5 s and 3.5 s, and
 * 0.5 s margins. The file paths follow the manifest's pattern; nothing here exists on disk. Used only by tests.
 */
import type { LandMusic, LoopFile, MusicManifest } from "./musicLoader";
import type { SoundLandId } from "./soundIds";

export const FIXTURE_RATE = 48000;

/**
 * Places added to story/lands.ts after MUSIC's last render (public/audio/music/manifest.json): their area motif
 * needs a line in their land's sheet (scripts/music/sheets) and the next `npm run music:build`. Until then the
 * land's bed and motif play there with no area motif (audio/musicLoader.ts treats a missing area loop as none).
 * Clean-Up Creek: Newton's place in Rainy Wetlands; Butterfly Meadow and Parrot Perch: Journey's and Echo's places in the Jungle (2026-12-10).
 */
export const AREAS_AWAITING_MUSIC: ReadonlySet<string> = new Set(["cleanup_creek", "butterfly_meadow", "parrot_perch"]);
const MARGIN = 24000;

/** Loop seconds, area-loop seconds and the land's places (story/lands.ts), per land. */
const TABLE: Record<SoundLandId, { loop: number; area: number; areas: string[]; profile?: "quiet" }> = {
  world: { loop: 30, area: 30, areas: [] },
  jungle: { loop: 24, area: 12, areas: ["number_meadow", "fact_forest", "place_valley", "balance_bay", "jaguar_rocks", "toucan_treetops", "hammock_hollow", "butterfly_meadow", "parrot_perch"] },
  reef: { loop: 24, area: 12, areas: ["shell_beach", "kelp_forest", "coral_garden", "octopus_cave"] },
  sky: { loop: 27, area: 9, areas: ["cloud_meadow", "kite_ridge", "balloon_port", "sundial_peak"] },
  desert: { loop: 30, area: 15, areas: ["oasis", "cactus_garden", "dune_ridge", "sunset_tent"] },
  mountains: { loop: 32, area: 16, areas: ["switchback_trail", "pine_hollow", "snow_lodge", "summit_market"] },
  savanna: { loop: 20, area: 10, areas: ["acacia_shade", "waterhole", "termite_towers", "baobab_bridge"] },
  polar: { loop: 32, area: 16, areas: ["igloo_village", "puffin_cliffs", "aurora_pond", "whale_bay"] },
  space: { loop: 24, area: 12, areas: ["moon_garden", "planet_parade", "comet_slide", "star_bridge"] },
  waterfall: { loop: 32, area: 16, areas: ["rhyme_rocks", "drum_ledge", "sound_pools", "box_bridge", "slide_rapids", "swap_spring"], profile: "quiet" },
  orchard: { loop: 20, area: 10, areas: ["letter_garden", "tile_workshop", "word_ladder", "vowel_switch", "digraph_docks"], profile: "quiet" },
  town: { loop: 32, area: 8, areas: ["sight_word_stones", "picture_match_market", "syllable_mill", "act_it_out_stage", "echo_library"], profile: "quiet" },
  grove: { loop: 30, area: 10, areas: ["needs_garden", "habitat_hills", "seed_trail", "family_nest"] },
  canyon: { loop: 20, area: 10, areas: ["push_park", "warm_ledge", "glow_cave", "drum_hollow", "materials_market"] },
  wetlands: { loop: 30, area: 15, areas: ["weather_tower", "sun_moon_hill", "water_map_bay", "washaway_banks", "cleanup_creek"] },
};

function loopFile(land: string, stem: string, seconds: number): LoopFile {
  const loopFrames = seconds * FIXTURE_RATE;
  const file = (ext: string) => ({ path: `audio/music/${land}/${stem}.0123abcd.${ext}`, bytes: seconds * 5000 });
  return { files: { webm: file("webm"), m4a: file("m4a") }, fileFrames: loopFrames + 2 * MARGIN, loopStartFrame: MARGIN, loopFrames, lufs: -24 };
}

/** One land's fixture music. Input: the land. */
export function fixtureLand(id: SoundLandId): LandMusic {
  const row = TABLE[id];
  const cue = (name: string, seconds: number) => {
    const file = (ext: string) => ({ path: `audio/music/${id}/${name}.0123abcd.${ext}`, bytes: seconds * 6000 });
    return { files: { webm: file("webm"), m4a: file("m4a") }, frames: seconds * FIXTURE_RATE, shortTermMaxLufs: -22 };
  };
  return {
    id,
    tonicMidi: 60,
    bpm: 80,
    loopBars: 8,
    areaBars: id === "world" ? 8 : (8 * row.area) / row.loop,
    activityProfile: row.profile ?? "music",
    bed: loopFile(id, "bed", row.loop),
    motif: loopFile(id, "motif", row.loop),
    ambience: { ...loopFile(id, "ambience", row.loop + 3), lufs: -30 },
    areas: Object.fromEntries(row.areas.map((a) => [a, loopFile(id, a, row.area)])),
    cues: { celebrate: cue("celebrate", 2.5), reward: cue("reward", 3.5) },
  };
}

/** The whole fixture manifest. */
export function fixtureManifest(): MusicManifest {
  const lands = Object.fromEntries((Object.keys(TABLE) as SoundLandId[]).map((id) => [id, fixtureLand(id)]));
  return { version: 1, sourceRate: FIXTURE_RATE, marginFrames: MARGIN, lands };
}
