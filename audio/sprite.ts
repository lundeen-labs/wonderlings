/**
 * The offline narration sprite: every spoken line, pre-rendered by Chatterbox from one human
 * reference voice per speaker (`scripts/narration/render.py --engine chatterbox`, run by
 * `npm run narration:build`) and packed into one audio file plus a manifest of
 * `id -> [startMs, durationMs]`. Howler plays a clip by seeking to its offset.
 *
 * Loading is lazy (nothing is fetched until the first line is spoken) and entirely
 * same-origin static files, which the service worker precaches so narration works
 * offline. The audio is fetched into a Blob and handed to Howler's HTML5 mode as an
 * object URL: Web Audio mode would decode hours of speech into a multi-gigabyte
 * PCM buffer, and a plain URL would need the service worker to answer Range
 * requests, which a Blob URL gets from the browser for free.
 */

import { z } from "zod/mini";
import type { Howl as HowlInstance } from "howler";
import { type MouthCue, parseCues } from "./mouth";
import { masterVolume, onMasterVolume } from "./volume";

const SPRITE_BASENAME = "audio/narration";

const manifestSchema = z.record(z.string(), z.tuple([z.int().check(z.nonnegative()), z.int().check(z.positive())]));

/** `id -> [startMs, durationMs]`, the shape Howler's `sprite` option takes. */
type SpriteManifest = z.infer<typeof manifestSchema>;

type SpriteStatus = "idle" | "loading" | "ready" | "failed";

/**
 * A failed load is not final: once this long has passed the next caller tries again,
 * so one dropped connection does not silence the sprite for the rest of the session.
 */
const RETRY_AFTER_MS = 30_000;

interface LoadedSprite {
  howl: HowlInstance;
  manifest: SpriteManifest;
  objectUrl: string;
  /** Each clip's mouth shapes for lip sync (`narration-mouth.json`); empty when it failed to load. */
  mouths: Record<string, string>;
}

/** The clip playing now: its line id and Howler's sound id, for its position. */
let playing: { id: string; sound: number; ended: boolean } | null = null;
const parsedCues = new Map<string, MouthCue[]>();

let status: SpriteStatus = "idle";
let loaded: LoadedSprite | null = null;
let loading: Promise<boolean> | null = null;
let failedAt = 0;

function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}${file}`;
}

/**
 * The encodings shipped, best first. WebM/Opus is the small one; MP3 covers
 * browsers that cannot play Opus in WebM.
 */
type Encoding = { extension: "webm" | "mp3"; mime: string };
const WEBM: Encoding = { extension: "webm", mime: "audio/webm" };
const MP3: Encoding = { extension: "mp3", mime: "audio/mpeg" };

/** Encodings this device can play, best first. Every browser plays MP3, so it is always last. */
function playableEncodings(): Encoding[] {
  try {
    if (new Audio().canPlayType('audio/webm; codecs="opus"') !== "") return [WEBM, MP3];
  } catch {
    // No media support probe available: MP3 only.
  }
  return [MP3];
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`narration asset ${url} failed with HTTP ${response.status}`);
  return response;
}

/**
 * The web build ships both encodings; each native app ships only the one its WebView needs
 * (scripts/mobile/prune-native-audio.mjs). So a missing file moves on to the next playable
 * encoding instead of silencing the narration.
 */
async function fetchAudio(): Promise<{ encoding: Encoding; response: Response }> {
  let lastError: unknown = new Error("no playable narration encoding");
  for (const encoding of playableEncodings()) {
    try {
      return { encoding, response: await fetchOk(assetUrl(`${SPRITE_BASENAME}.${encoding.extension}`)) };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function loadSprite(): Promise<boolean> {
  let objectUrl: string | null = null;
  try {
    const [manifestResponse, { encoding, response: audioResponse }, howlerModule, mouths] = await Promise.all([
      fetchOk(assetUrl(`${SPRITE_BASENAME}.json`)),
      fetchAudio(),
      import("howler"),
      // Lip sync is extra: without it the voices still play and mouths use the talking rhythm.
      fetchOk(assetUrl(`${SPRITE_BASENAME}-mouth.json`))
        .then((r) => r.json() as Promise<Record<string, string>>)
        .catch(() => ({}) as Record<string, string>),
    ]);
    const manifest = manifestSchema.parse(await manifestResponse.json());
    objectUrl = URL.createObjectURL(await audioResponse.blob());
    const src = objectUrl;
    const { Howl } = howlerModule;

    const totalDurationMs = Math.max(1, ...Object.values(manifest).map(([s, d]) => s + d));
    const howlSprite: SpriteManifest = { ...manifest };
    // Howler 2.2.4 HTML5 _endListener reads `_sprite.__default[1]` when a WebM Blob reports Infinity duration;
    // attach a non-enumerable writable entry so it never throws while keeping manifest keys clean.
    Object.defineProperty(howlSprite, "__default", {
      value: [0, totalDurationMs],
      writable: true,
      configurable: true,
      enumerable: false,
    });

    const howl = await new Promise<HowlInstance>((resolve, reject) => {
      const instance: HowlInstance = new Howl({
        src: [src],
        format: [encoding.extension],
        html5: true,
        preload: true,
        // No rate: every clip is recorded at the slow speaking speed already (scripts/narration/toon.py), so it plays as
        // recorded. Slowing it here too stretched it twice and sounded echoey (2026-11-03).
        sprite: howlSprite,
        onload: () => resolve(instance),
        onloaderror: (_id, error) => reject(new Error(`narration sprite failed to decode: ${String(error)}`)),
      });
    });

    howl.volume(masterVolume()); // start at the player's chosen volume
    onMasterVolume((v) => howl.volume(v)); // and follow the quieter/louder buttons, even mid-line
    loaded = { howl, manifest, objectUrl, mouths }; // publish only once nothing above can throw
    status = "ready";
    return true;
  } catch {
    // The blob holds the whole audio file (tens of MiB); do not keep it alive.
    if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
    status = "failed";
    failedAt = Date.now();
    return false;
  }
}

/** Where the sprite is in its lifecycle. A failed load reads `failed` until the retry delay passes, then `idle`. */
export function spriteStatus(): SpriteStatus {
  if (status === "failed" && Date.now() - failedAt >= RETRY_AFTER_MS) {
    status = "idle";
    loading = null;
  }
  return status;
}

/** Start loading the sprite once; every caller shares the same promise. */
export function loadNarrationSprite(): Promise<boolean> {
  spriteStatus(); // lets a failure older than the retry delay clear itself
  if (loading === null) {
    status = "loading";
    loading = loadSprite();
  }
  return loading;
}

/** True only when the sprite is loaded and holds a clip for this line id. */
export function spriteHasLine(id: string): boolean {
  return loaded !== null && Object.hasOwn(loaded.manifest, id);
}

/**
 * How long a clip takes to say, in real milliseconds, or null when it is not in the loaded sprite.
 * The manifest stores the recorded length, and clips play as recorded (the slow speaking speed is baked into
 * them), so that length is what callers wait for.
 */
export function spriteLineDurationMs(id: string): number | null {
  if (loaded === null || !Object.hasOwn(loaded.manifest, id)) return null; // unknown line: no length
  return loaded.manifest[id][1]; // the recorded length, which is how long it plays
}

/** What a playing clip tells its caller: it ended, or the browser refused to start it (no tap yet). */
export interface SpriteLineHandlers {
  onEnd?: () => void;
  onBlocked?: () => void;
}

/**
 * Play a clip from the sprite; false when it is not loaded or has no such line. Inputs: the line id and,
 * optionally, what to do when the clip ends (the narration lifts the music's duck) and when the browser refuses
 * to start it because nobody has tapped yet (Howler's `playerror`: the rejected `play()`).
 */
export function playSpriteLine(id: string, handlers: SpriteLineHandlers = {}): boolean {
  if (loaded === null || !Object.hasOwn(loaded.manifest, id)) return false;
  loaded.howl.stop();
  const sound = loaded.howl.play(id);
  const now = { id, sound, ended: false };
  playing = now;
  let settled = false; // end and playerror report once between them
  loaded.howl.once("end", () => {
    now.ended = true;
    if (settled) return;
    settled = true;
    handlers.onEnd?.();
  }, sound);
  loaded.howl.once("playerror", () => {
    now.ended = true;
    if (settled) return;
    settled = true;
    handlers.onBlocked?.();
  }, sound);
  return true;
}

/**
 * Milliseconds into the clip `id` that is playing now, read from the audio element itself; null
 * when it is not the clip playing or it has finished.
 */
export function spritePositionMs(id: string): number | null {
  if (loaded === null || playing === null || playing.id !== id || playing.ended) return null;
  // Before the audio element has started, its position is still the clip's start: 0 ms in.
  const seconds = loaded.howl.seek(playing.sound);
  if (typeof seconds !== "number") return 0;
  const [start, length] = loaded.manifest[id];
  const ms = seconds * 1000 - start;
  return ms > length ? null : Math.max(0, ms);
}

/** The clip's mouth shapes, or null when the sprite has none for it. */
export function spriteMouthCues(id: string): MouthCue[] | null {
  if (loaded === null) return null;
  const compact = loaded.mouths[id];
  if (compact === undefined) return null;
  let cues = parsedCues.get(id);
  if (cues === undefined) {
    cues = parseCues(compact);
    parsedCues.set(id, cues);
  }
  return cues;
}

/** Stop any clip that is playing. */
export function stopSprite(): void {
  loaded?.howl.stop();
  playing = null;
}

/** Drop the loaded sprite and its object URL (tests, and a hard reset). */
export function resetNarrationSprite(): void {
  if (loaded !== null) {
    loaded.howl.unload();
    URL.revokeObjectURL(loaded.objectUrl);
  }
  loaded = null;
  loading = null;
  status = "idle";
}
