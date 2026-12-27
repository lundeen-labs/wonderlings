import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { LANDS } from "../story/lands";
import { WORLD_LANDS, WORLD_PATHS } from "../world/graph";
import { landResidentBytes, STEADY_BUDGET_BYTES } from "./musicLoader";
import { musicManifestSchema, type LandMusic, type MusicManifest } from "./musicManifest";
import { AREAS_AWAITING_MUSIC } from "./musicFixture"; // places added since the last music render
import { SOUND_LANDS, type SoundLandId } from "./soundIds";

/*
 * MUSIC's rendered files and their manifest (docs/plans/specs/audio-music-sfx.md sections 3 and 4.1, with the
 * critique's changes). Nothing here can say whether the music is pleasant: Tyler must listen (spec 4.4).
 */

const root = process.cwd(); // vitest runs from the repo root (the single shared config lives there)
const MUSIC = resolve(root, "public/audio/music");
const SHEETS = resolve(root, "scripts/music/sheets");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

const manifest: MusicManifest = musicManifestSchema.parse(readJson(resolve(MUSIC, "manifest.json")));
interface StemReport {
  tickRuns: number;
  clippedSamples: number;
  cycleDiff: number;
  post: Record<"webm" | "m4a", { truePeakDb: number; clippedSamples: number; seamStepRatio?: number; seamResidualDb?: number; imageDb: number }>;
}
interface LandReport {
  failures: string[];
  stems: Record<string, StemReport>;
  mixes: Record<string, { lufs: number }>;
  parts: Record<string, { program: number; drum: boolean }[]>;
  fricativeSnrDb?: number;
}
const report = readJson<{
  sheetsHash: string;
  toolchain: { fluidsynth: string; soundfontSha256: string };
  bitratesKbps: Record<string, Record<"webm" | "m4a", number>>;
  thresholds: Record<string, number>;
  lands: Record<string, LandReport>;
}>(resolve(SHEETS, "..", "report.json")); // scripts/music/report.json: measurements, not shipped with the app
const lands = Object.values(manifest.lands) as LandMusic[];
const sheets = Object.fromEntries(
  readdirSync(SHEETS)
    .filter((f) => f.endsWith(".json"))
    .map((f) => [f.replace(/\.json$/, ""), readJson<Record<string, unknown>>(resolve(SHEETS, f))]),
);

/** The same hash build.py writes: each pipeline source's repo path and LF-normalised text (critique M13). */
function pipelineHash(): string {
  const dir = resolve(root, "scripts/music");
  const sheetFiles = readdirSync(SHEETS).filter((f) => f.endsWith(".json")).sort().map((f) => `scripts/music/sheets/${f}`);
  const pyFiles = readdirSync(dir).filter((f) => f.endsWith(".py") && !f.startsWith("test_")).sort().map((f) => `scripts/music/${f}`);
  const h = createHash("sha256");
  for (const rel of [...sheetFiles, ...pyFiles]) {
    h.update(`${rel}\n`);
    h.update(readFileSync(resolve(root, rel)).toString("latin1").replace(/\r\n/g, "\n"), "latin1");
    h.update("\n");
  }
  return h.digest("hex");
}

/** Every file of a land, with what it is. */
function filesOf(land: LandMusic) {
  const loops = [
    { kind: "bed", loop: land.bed },
    { kind: "motif", loop: land.motif },
    { kind: "ambience", loop: land.ambience },
    ...Object.values(land.areas).map((loop) => ({ kind: "area", loop })),
  ].map(({ kind, loop }) => ({ kind, files: loop.files, seconds: loop.fileFrames / manifest.sourceRate }));
  const cues = Object.values(land.cues).map((cue) => ({ kind: "cue", files: cue.files, seconds: cue.frames / manifest.sourceRate }));
  return [...loops, ...cues];
}

/** A tempo band: slow, medium, lively (6/8 counts dotted quarters). */
function tempoBand(bpm: number): string {
  return bpm < 70 ? "slow" : bpm < 90 ? "medium" : "lively";
}

describe("the music manifest", () => {
  it("has a soundscape for the World map and every land, and an area loop for every place, charted ones included", () => {
    for (const id of SOUND_LANDS) expect(manifest.lands[id], id).toBeDefined();
    for (const land of LANDS) {
      const music = manifest.lands[land.id as SoundLandId];
      expect(Object.keys(music?.areas ?? {}).sort(), land.id).toEqual(land.places.map((p) => p.id).filter((id) => !AREAS_AWAITING_MUSIC.has(id)).sort()); // a place added since the render waits for the next one
    }
    expect(manifest.lands.world?.areas).toEqual({});
  });

  it("makes every loop a whole number of seconds and every area loop divide its land's loop (critique H1)", () => {
    for (const land of lands) {
      for (const loop of [land.bed, land.motif, land.ambience, ...Object.values(land.areas)]) {
        expect(loop.loopFrames % manifest.sourceRate, land.id).toBe(0);
        expect(loop.loopFrames % 192, land.id).toBe(0);
        expect(loop.fileFrames, land.id).toBe(loop.loopFrames + 2 * manifest.marginFrames);
        expect(loop.loopStartFrame, land.id).toBe(manifest.marginFrames);
      }
      expect(land.motif.loopFrames, land.id).toBe(land.bed.loopFrames);
      for (const area of Object.values(land.areas)) expect(land.bed.loopFrames % area.loopFrames, land.id).toBe(0);
      expect(land.bed.channels, land.id).toBe(1);
      expect(land.ambience.channels, land.id).toBe(2);
    }
  });

  it("ships every file it lists, with the listed size and SHA-256, and nothing it does not list", () => {
    const listed = new Set<string>();
    for (const land of lands) {
      for (const { files } of filesOf(land)) {
        for (const file of [files.webm, files.m4a]) {
          const path = resolve(root, "public", file.path);
          expect(existsSync(path), file.path).toBe(true);
          expect(statSync(path).size, file.path).toBe(file.bytes);
          const bytes = readFileSync(path);
          expect(createHash("sha256").update(bytes).digest("hex"), file.path).toBe(file.sha256);
          expect(file.path, file.path).toContain(`.${file.sha256.slice(0, 8)}.`);
          listed.add(file.path);
        }
      }
    }
    for (const dir of readdirSync(MUSIC).filter((d) => statSync(resolve(MUSIC, d)).isDirectory())) {
      for (const f of readdirSync(resolve(MUSIC, dir))) expect(listed.has(`audio/music/${dir}/${f}`), f).toBe(true);
    }
  });

  it("keeps every land inside spec 3.3's bitrates per second of listed audio, and the whole set in budget (critique M7)", () => {
    // The budget rates (kbps) of spec 3.3. The encoder aims lower (report.bitratesKbps) and runs VBR, which spends
    // up to about 1.9x its target on a tonal mono melody: so a land is held to the spec's rates (plus 30% and the
    // container) per second of its listed audio, and any one file to 1.6x them (a runaway encode).
    const SPEC_KBPS: Record<string, Record<"webm" | "m4a", number>> = {
      bed: { webm: 32, m4a: 56 },
      motif: { webm: 32, m4a: 56 },
      area: { webm: 24, m4a: 48 },
      ambience: { webm: 24, m4a: 48 },
      cue: { webm: 48, m4a: 64 },
    };
    const perSecond = (kind: string, enc: "webm" | "m4a") => (SPEC_KBPS[kind][enc] * 1000) / 8;
    let webm = 0;
    let m4a = 0;
    for (const land of lands) {
      const landBudget = { webm: 0, m4a: 0 };
      const landBytes = { webm: 0, m4a: 0 };
      for (const f of filesOf(land)) {
        for (const enc of ["webm", "m4a"] as const) {
          expect(f.files[enc].bytes, `${land.id} ${f.kind} ${enc}`).toBeLessThanOrEqual(f.seconds * perSecond(f.kind, enc) * 1.6 + 4096);
          landBudget[enc] += f.seconds * perSecond(f.kind, enc) * 1.3 + 4096;
          landBytes[enc] += f.files[enc].bytes;
        }
      }
      expect(landBytes.webm, `${land.id} webm`).toBeLessThanOrEqual(landBudget.webm);
      expect(landBytes.m4a, `${land.id} m4a`).toBeLessThanOrEqual(landBudget.m4a);
      webm += landBytes.webm;
      m4a += landBytes.m4a;
    }
    expect(manifest.totals).toEqual({ webm, m4a });
    expect(webm).toBeLessThanOrEqual(10.5 * 1024 * 1024);
    expect(m4a).toBeLessThanOrEqual(16.5 * 1024 * 1024);
  });

  it("fits every land in the engine's steady memory budget at its 24 kHz decode (critique H2)", () => {
    for (const land of lands) {
      const biggestArea = Object.keys(land.areas).sort((a, b) => land.areas[b].fileFrames - land.areas[a].fileFrames)[0] ?? null;
      const bytes = landResidentBytes(land, biggestArea, manifest.sourceRate);
      expect(bytes, land.id).toBeLessThanOrEqual(STEADY_BUDGET_BYTES);
    }
  });

  it("keeps a mastery moment's two cues inside one shared 4 s (critique H3)", () => {
    for (const land of lands) {
      expect(land.cues.celebrate.frames + land.cues.reward.frames, land.id).toBeLessThanOrEqual(4 * manifest.sourceRate);
      expect(land.cues.celebrate.momentaryMaxLufs, land.id).toBeLessThanOrEqual(-21);
    }
  });

  it("sets every cue by its loudest 400 ms, -22 ±1 LUFS (a cue is shorter than the 3 s short-term window)", () => {
    // Spec 4.3 says "short-term max -22 ±1" and 1.7 says -24/-23 short-term, but a 2 s cue cannot fill a 3 s
    // window, so its short-term reading is 3-5 LU lower than what a listener hears; the pipeline normalises the
    // momentary maximum instead, and the engine's voice-first check counts -22 (audio review 2026-11-29).
    for (const land of lands) {
      for (const cue of [land.cues.celebrate, land.cues.reward]) {
        expect(cue.momentaryMaxLufs, land.id).toBeDefined();
        expect(cue.momentaryMaxLufs ?? 0, land.id).toBeGreaterThanOrEqual(-23);
        expect(cue.momentaryMaxLufs ?? 0, land.id).toBeLessThanOrEqual(-21);
      }
    }
  });

  it("names the soundfont, its author and its MIT licence", () => {
    expect(manifest.credits.join(" ")).toMatch(/Fluid R3/);
    const credits = readFileSync(resolve(MUSIC, "CREDITS.md"), "utf8");
    const licence = readFileSync(resolve(MUSIC, "LICENSE-FluidR3.txt"), "utf8");
    for (const text of [credits, licence]) {
      expect(text).toMatch(/FluidR3|Fluid R3/);
      expect(text).toMatch(/Frank Wen/);
      expect(text).toMatch(/MIT/);
    }
  });
});

describe("the music report", () => {
  it("is fresh: its sheets hash is the hash of today's sheets and pipeline (line endings normalised)", () => {
    expect(report.sheetsHash).toBe(pipelineHash());
    expect(manifest.sheetsHash).toBe(report.sheetsHash);
  });

  it("was made with FluidSynth 2.3.4 and the FluidR3_GM soundfont the files depend on (critique M13)", () => {
    expect(report.toolchain.fluidsynth).toBe("2.3.4");
    expect(report.toolchain.soundfontSha256).toBe("74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0");
  });

  it("passes every objective check of spec 4.3 for every land", () => {
    for (const id of SOUND_LANDS) {
      const land = report.lands[id];
      expect(land.failures, id).toEqual([]);
      for (const [name, stem] of Object.entries(land.stems)) {
        const loop = name !== "celebrate" && name !== "reward";
        expect(stem.tickRuns, `${id}/${name}`).toBe(0);
        expect(stem.clippedSamples, `${id}/${name}`).toBe(0);
        if (loop && name !== "ambience") expect(stem.cycleDiff, `${id}/${name}`).toBeLessThanOrEqual(1e-4);
        for (const enc of ["webm", "m4a"] as const) {
          const post = stem.post[enc];
          expect(post.truePeakDb, `${id}/${name}.${enc}`).toBeLessThanOrEqual(loop ? -3 : -1);
          expect(post.clippedSamples, `${id}/${name}.${enc}`).toBe(0);
          if (loop) expect(post.seamStepRatio ?? 99, `${id}/${name}.${enc}`).toBeLessThanOrEqual(2);
        }
      }
      expect(Math.abs(land.mixes.landMix.lufs - -24), id).toBeLessThanOrEqual(0.5);
    }
  });

  it("keeps reading lands' ambience far under the fricatives of speech (critique H5)", () => {
    for (const land of lands.filter((l) => l.activityProfile === "quiet")) {
      expect(report.lands[land.id].fricativeSnrDb ?? 0, land.id).toBeGreaterThanOrEqual(20);
    }
  });

  it("puts no voice-like pad in a bed that plays under activities (critique M12)", () => {
    const VOCAL = new Set([52, 53, 54, 85, 91, 94]); // choir aahs, voice oohs, synth voice, voice lead, choir pad, halo pad
    for (const land of lands) {
      for (const part of report.lands[land.id].parts.bed) if (!part.drum) expect(VOCAL.has(part.program), `${land.id} ${part.program}`).toBe(false);
    }
  });
});

describe("the lands sound like themselves", () => {
  it("gives reading lands the quiet activity profile and every other land music", () => {
    for (const land of WORLD_LANDS) {
      expect(manifest.lands[land.id as SoundLandId]?.activityProfile, land.id).toBe(land.subject === "reading" ? "quiet" : "music");
    }
  });

  it("makes neighbours differ in at least two of tonic, mode, tempo band, lead and bed core (critique M2)", () => {
    for (const path of WORLD_PATHS) {
      const a = manifest.lands[path.from as SoundLandId] as LandMusic;
      const b = manifest.lands[path.to as SoundLandId] as LandMusic;
      const differ = [
        a.tonicMidi !== b.tonicMidi,
        a.scaleName !== b.scaleName,
        tempoBand(a.bpm) !== tempoBand(b.bpm),
        a.leadProgram !== b.leadProgram,
        a.bedCoreProgram !== b.bedCoreProgram,
      ].filter(Boolean).length;
      expect(differ, `${path.from}-${path.to}`).toBeGreaterThanOrEqual(2);
      expect(a.tonicMidi === b.tonicMidi && a.leadProgram === b.leadProgram, `${path.from}-${path.to}`).toBe(false);
    }
  });

  it("gives every land its own motif head, read literally with no leap over 5 semitones (critique M2, M3)", () => {
    const openings = new Set<string>();
    for (const land of lands) {
      const head = land.motifHead ?? [];
      expect(head.length, land.id).toBeGreaterThanOrEqual(3);
      for (let i = 1; i < head.length; i++) expect(Math.abs(head[i] - head[i - 1]), land.id).toBeLessThanOrEqual(5);
      const opening = head.slice(0, 3).join(",");
      expect(openings.has(opening), `${land.id} ${opening}`).toBe(false);
      openings.add(opening);
    }
  });

  it("writes no wood block, claves or hi-hat into any sheet: nothing ticks (spec 1.8, critique M14)", () => {
    const TICKY = new Set([42, 44, 46, 75, 76, 77]);
    const text = JSON.stringify(sheets);
    for (const [land, sheet] of Object.entries(sheets)) {
      const perc = JSON.stringify(sheet).match(/\[\s*\d+(?:\.\d+)?\s*,\s*(\d+)\s*,\s*\d+\s*\]/g) ?? [];
      for (const hit of perc) expect(TICKY.has(Number(hit.split(",")[1])), `${land} ${hit}`).toBe(false);
      expect(JSON.stringify(sheet), land).not.toMatch(/"drum":\s*(42|44|46|75|76|77)\b/);
    }
    expect(text).not.toMatch(/"program":\s*115\b/); // the woodblock patch
  });
});
