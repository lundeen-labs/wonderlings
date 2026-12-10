/**
 * The music manifest: what `scripts/music/build.py` rendered into `public/audio/music/`, and the Zod schema
 * the sound engine reads it with (docs/plans/specs/audio-music-sfx.md section 6.3, with the critique's changes).
 *
 * Every loop file holds `marginFrames` of the loop's own wrap-around on each side, so a decoder's priming
 * offset never reaches the loop points. Every loop is a whole number of seconds at 48 kHz (FluidSynth's
 * reverb only repeats exactly then, critique H1), which also makes it a whole number of frames at 24 and 32 kHz.
 *
 * Bed, land motif and area motifs are mono files (the engine keeps them mono in memory, critique H2; a mono
 * file also decodes into half the memory). Ambience and cues are stereo. Loudness figures are as played: a
 * mono file sounds on both speakers, so its LUFS is that of the same signal on two channels.
 */
import { z } from "zod/mini";
import { SOUND_LANDS } from "./soundIds";

/** One encoded file. `path` is relative to `public/` and to the app's BASE_URL. */
const encodedFile = z.object({
  path: z.string().check(z.regex(/^audio\/music\/[a-z]+\/[a-z0-9_]+\.[0-9a-f]{8}\.(webm|m4a)$/)), // the hash is the file's own SHA-256 prefix
  bytes: z.int().check(z.positive()), // the file's size
  sha256: z.string().check(z.regex(/^[0-9a-f]{64}$/)), // the file's full SHA-256
});
/** The same audio in both encodings: Opus in WebM (web, Android) and AAC in M4A (iOS, older Safari). */
const files = z.object({ webm: encodedFile, m4a: encodedFile });

/** A seamless loop: [loopStartFrame, loopStartFrame + loopFrames) at 48 kHz, with marginFrames either side in the file. */
export const loopSchema = z.object({
  files, // both encodings
  channels: z.union([z.literal(1), z.literal(2)]), // 1: bed and motifs (mono); 2: ambience
  fileFrames: z.int().check(z.positive()), // = loopFrames + 2 x marginFrames
  loopStartFrame: z.int().check(z.positive()), // = marginFrames
  loopFrames: z.int().check(z.positive(), z.refine((n) => n % 192 === 0, "loopFrames must be a multiple of 192")), // whole seconds in practice
  lufs: z.number(), // integrated loudness of the loop alone, as played (BS.1770)
  truePeakDb: z.number(), // dBTP after decoding (the worse of the two encodings)
  lra: z.number(), // loudness range, LU
});
/** A one-shot cue (celebration, reward), the land's own instruments. */
export const cueSchema = z.object({
  files, // both encodings
  channels: z.literal(2), // stereo
  frames: z.int().check(z.positive()), // 48 kHz frames, the ring and its fade included
  shortTermMaxLufs: z.number(), // the loudest 3 s window (the whole cue, it is shorter than 3 s)
  momentaryMaxLufs: z.optional(z.number()), // the loudest 400 ms: what the voice-first check should use (critique H3)
  truePeakDb: z.number(), // dBTP after decoding
});
/** One soundscape: a land's (or the World map's) bed, motif, ambience, area motifs and cues. */
export const landMusicSchema = z.object({
  id: z.enum(SOUND_LANDS), // which soundscape
  tonicMidi: z.int().check(z.minimum(60), z.maximum(71)), // the tonic in octave 4 (C4 = 60)
  scale: z.array(z.int().check(z.minimum(0), z.maximum(11))).check(z.minLength(5)), // semitones above the tonic
  scaleName: z.optional(z.enum(["major", "majorPentatonic", "lydian", "dorian", "mixolydian"])), // the mode
  meter: z.enum(["4/4", "3/4", "6/8"]), // time signature
  bpm: z.number().check(z.minimum(60), z.maximum(100)), // per beat; 6/8 counts dotted quarters
  loopBars: z.int().check(z.positive()), // bars in the bed and the land motif
  areaBars: z.int().check(z.positive()), // bars in an area motif (the bed's chord progression repeats this often)
  activityProfile: z.enum(["music", "quiet"]), // quiet = a reading land: ambience only under its activities
  bed: loopSchema, // the harmony, shared by the land page and every area
  motif: loopSchema, // the land page's tune, same length as the bed
  ambience: loopSchema, // nature sounds; its own length, so it drifts against the music
  areas: z.record(z.string(), loopSchema), // place id -> area motif loop; {} for "world"
  cues: z.object({ celebrate: cueSchema, reward: cueSchema }), // the keys are CUES from ./soundIds
  motifHead: z.optional(z.array(z.int()).check(z.minLength(3), z.maxLength(6))), // the land's motif head, semitones above the tonic (SFX "arrival")
  leadProgram: z.optional(z.int().check(z.minimum(0), z.maximum(127))), // GM program (0-based) of the land motif's lead
  bedCoreProgram: z.optional(z.int().check(z.minimum(0), z.maximum(127))), // GM program of the bed's defining instrument
  mixLufs: z.optional(z.object({ land: z.number(), areas: z.record(z.string(), z.number()) })), // measured integrated loudness of bed + motif, and of bed + each area motif
});
export const musicManifestSchema = z.object({
  version: z.literal(1), // schema version
  sourceRate: z.literal(48000), // every frame count is at this rate
  marginFrames: z.literal(24000), // 0.5 s of wrap-around either side of every loop
  sheetsHash: z.string().check(z.regex(/^[0-9a-f]{64}$/)), // SHA-256 of the sheets and pipeline sources (scripts/music/PIPELINE.md)
  lands: z.partialRecord(z.enum(SOUND_LANDS), landMusicSchema), // every soundscape (partial, as Zod 3's enum-keyed record was)
  totals: z.object({ webm: z.int(), m4a: z.int() }), // bytes per encoding
  credits: z.array(z.string()).check(z.minLength(1)), // shown to grown-ups (CREDITS.md has the full text)
});
export type MusicManifest = z.infer<typeof musicManifestSchema>;
export type LandMusic = z.infer<typeof landMusicSchema>;
export type LoopFile = z.infer<typeof loopSchema>;
