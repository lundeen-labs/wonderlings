/**
 * The sound engine's e2e fixture (critique M4): a complete music manifest in MUSIC's schema (audio/musicManifest.ts)
 * whose every file is a short, quiet WAV made here, plus a two-clip narration sprite for the narrator's greeting. Routed
 * into the page with page.route, so the e2e never depends on MUSIC's renders or the 87 MB narration sprite being
 * present. Every tone is a whole number of cycles per loop, so the loops are seamless. Nothing here is heard by
 * anyone: the tests read the engine's diagnostics and its level probes.
 */
import { createHash } from "node:crypto";
import type { Page, Route } from "@playwright/test";
import { musicManifestSchema } from "../audio/musicManifest";
import { narrationLineId } from "../audio/lineId";
import { WELCOME_BACK } from "../profile/nameLines"; // the greeting and who says it
import { SOUND_LANDS, type SoundLandId } from "../audio/soundIds";

const SOURCE_RATE = 48000; // the manifest's frame counts
const FILE_RATE = 24000; // the WAVs' own rate (the decoder resamples either way)
const MARGIN = 24000; // 0.5 s at 48 kHz
const LOOP_SECONDS = 2; // short loops keep the fixture small
const AREA_SECONDS = 1;

/** A mono 16-bit WAV of a sine. Inputs: seconds, frequency (Hz), peak amplitude 0..1. */
export function sineWav(seconds: number, hz: number, amplitude: number): Buffer {
  const frames = Math.round(seconds * FILE_RATE);
  const data = Buffer.alloc(frames * 2);
  for (let i = 0; i < frames; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hz * i) / FILE_RATE) * amplitude * 32767), i * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(FILE_RATE, 24);
  header.writeUInt32LE(FILE_RATE * 2, 28); // bytes per second
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

/** The places of each land (story/lands.ts), as the agreement test checks them; enough for the routes the tests visit. */
const AREAS: Partial<Record<SoundLandId, string[]>> = {
  jungle: ["number_meadow", "fact_forest", "place_valley", "balance_bay", "jaguar_rocks", "toucan_treetops", "hammock_hollow"],
  reef: ["shell_beach", "kelp_forest", "coral_garden", "octopus_cave"],
};
const QUIET = new Set<SoundLandId>(["waterfall", "orchard", "town"]);

/** Each stem's tone: whole cycles in 1 s, so every loop and area loop is seamless. */
const TONE: Record<string, { hz: number; amplitude: number }> = {
  bed: { hz: 220, amplitude: 0.12 },
  motif: { hz: 330, amplitude: 0.08 },
  ambience: { hz: 110, amplitude: 0.05 },
  area: { hz: 440, amplitude: 0.06 },
  celebrate: { hz: 523, amplitude: 0.1 },
  reward: { hz: 659, amplitude: 0.1 },
};

interface Built {
  manifest: unknown;
  files: Map<string, Buffer>; // path (relative to the site root) -> WAV bytes
}

/** Build the manifest and its files. */
export function buildMusicFixture(): Built {
  const files = new Map<string, Buffer>();
  const encoded = (land: string, stem: string, wav: Buffer) => {
    const sha256 = createHash("sha256").update(wav).digest("hex");
    const one = (ext: string) => {
      const path = `audio/music/${land}/${stem}.${sha256.slice(0, 8)}.${ext}`;
      files.set(path, wav);
      return { path, bytes: wav.length, sha256 };
    };
    return { webm: one("webm"), m4a: one("m4a") };
  };
  const loop = (land: string, stem: string, seconds: number, tone: { hz: number; amplitude: number }) => {
    const loopFrames = seconds * SOURCE_RATE;
    const wav = sineWav(seconds + 1, tone.hz, tone.amplitude); // margin | loop | margin
    return { files: encoded(land, stem, wav), channels: 2 as const, fileFrames: loopFrames + 2 * MARGIN, loopStartFrame: MARGIN, loopFrames, lufs: -24, truePeakDb: -12, lra: 1 };
  };
  const cue = (land: string, name: "celebrate" | "reward", seconds: number) => ({
    files: encoded(land, name, sineWav(seconds, TONE[name].hz, TONE[name].amplitude)),
    channels: 2 as const,
    frames: seconds * SOURCE_RATE,
    shortTermMaxLufs: -22,
    truePeakDb: -12,
  });
  const lands = Object.fromEntries(
    SOUND_LANDS.map((id) => [
      id,
      {
        id,
        tonicMidi: 60,
        scale: [0, 2, 4, 7, 9],
        meter: "4/4",
        bpm: 60,
        loopBars: 2,
        areaBars: 1,
        activityProfile: QUIET.has(id) ? "quiet" : "music",
        bed: loop(id, "bed", LOOP_SECONDS, TONE.bed),
        motif: loop(id, "motif", LOOP_SECONDS, TONE.motif),
        ambience: loop(id, "ambience", LOOP_SECONDS + 1, TONE.ambience),
        areas: Object.fromEntries((AREAS[id] ?? []).map((place) => [place, loop(id, place, AREA_SECONDS, TONE.area)])),
        cues: { celebrate: cue(id, "celebrate", 1), reward: cue(id, "reward", 1) },
      },
    ]),
  );
  const totals = { webm: 0, m4a: 0 };
  for (const [path, wav] of files) totals[path.endsWith(".webm") ? "webm" : "m4a"] += wav.length;
  const manifest = musicManifestSchema.parse({
    version: 1,
    sourceRate: SOURCE_RATE,
    marginFrames: MARGIN,
    sheetsHash: "0".repeat(64),
    lands,
    totals,
    credits: ["e2e fixture tones"],
  });
  return { manifest, files };
}

/**
 * The greeting's two sprite clips ("Welcome back," with a name, "Welcome back!" without), 1 s each, keyed to the
 * greeting's own speaker (the narrator since no animal travels with the child, profile/nameLines.ts).
 */
function narrationFixture(): { manifest: Record<string, [number, number]>; audio: Buffer } {
  return {
    manifest: {
      [narrationLineId("Welcome back,", WELCOME_BACK.speaker)]: [0, 1000],
      [narrationLineId("Welcome back!", WELCOME_BACK.speaker)]: [0, 1000],
    },
    audio: sineWav(1.5, 300, 0.05),
  };
}

/**
 * Serve the fixture: the music manifest and files, and the narration sprite. Returns the paths the page asked for,
 * in order, so a test can see what was fetched.
 */
export async function routeSoundFixture(page: Page): Promise<string[]> {
  const { manifest, files } = buildMusicFixture();
  const narration = narrationFixture();
  const asked: string[] = [];
  const pathOf = (route: Route) => new URL(route.request().url()).pathname.replace(/^\//, "");
  await page.route("**/audio/music/**", async (route) => {
    const path = pathOf(route);
    asked.push(path);
    if (path === "audio/music/manifest.json") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(manifest) });
    const wav = files.get(path);
    return wav ? route.fulfill({ status: 200, contentType: "audio/wav", body: wav }) : route.fulfill({ status: 404, body: "" });
  });
  await page.route(/\/audio\/narration(-mouth)?\.(json|webm|mp3)$/, async (route) => {
    const path = pathOf(route);
    asked.push(path);
    if (path === "audio/narration.json") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(narration.manifest) });
    if (path === "audio/narration-mouth.json") return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    return route.fulfill({ status: 200, contentType: "audio/wav", body: narration.audio });
  });
  return asked;
}

/**
 * Count what the page does with sound, from before any app code runs: AudioContexts made and whether any is
 * running, buffer sources started, media play() calls and how they ended. Read back with readSoundCounters.
 */
export async function instrumentSound(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const counters = { contexts: [] as AudioContext[], starts: 0, playCalls: 0, playsResolved: 0, playsRejected: 0 };
    (window as unknown as { __sound: typeof counters }).__sound = counters;
    const Real = window.AudioContext;
    if (Real) {
      window.AudioContext = class extends Real {
        constructor(options?: AudioContextOptions) {
          super(options);
          counters.contexts.push(this);
        }
      };
    }
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof start>) {
      if (!(this.context instanceof OfflineAudioContext)) counters.starts += 1;
      return start.apply(this, args);
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      counters.playCalls += 1;
      const result = play.call(this);
      result.then(
        () => {
          counters.playsResolved += 1;
        },
        () => {
          counters.playsRejected += 1;
        },
      );
      return result;
    };
  });
}

export interface SoundCounters {
  contexts: number;
  running: number;
  starts: number;
  playCalls: number;
  playsResolved: number;
  playsRejected: number;
}

export function readSoundCounters(page: Page): Promise<SoundCounters> {
  return page.evaluate(() => {
    const c = (window as unknown as { __sound: { contexts: AudioContext[]; starts: number; playCalls: number; playsResolved: number; playsRejected: number } }).__sound;
    return {
      contexts: c.contexts.length,
      running: c.contexts.filter((ctx) => ctx.state === "running").length,
      starts: c.starts,
      playCalls: c.playCalls,
      playsResolved: c.playsResolved,
      playsRejected: c.playsRejected,
    };
  });
}
