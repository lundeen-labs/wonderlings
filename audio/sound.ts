/**
 * Music and sound effects: the small facade the app entry carries (docs/plans/specs/audio-music-sfx.md section
 * 6.4). The shell tells it the grown-up's levels and where the child is; the player and the shell ask for effects;
 * narration holds the duck while a line is spoken. Everything else (the mixer, the music loader, the effects
 * bridge, the tap sounds, the diagnostics) is the lazy engine, `audio/soundEngine.ts`, fetched on the first tap:
 * nothing can sound before a tap anyway, and the entry stays inside its byte budget (critique H4).
 *
 * The first tap anywhere (pointerup, touchend, keydown or click: the events that count as a user gesture on
 * touch screens too, critique M10) creates the AudioContext inside the gesture, sets iOS's audio session to
 * "playback" (so the ringer switch does not mute music while narration plays on), resumes it and plays one silent
 * frame (the classic iOS unlock). The listeners stay until the context reports "running". No context is made on
 * the name screens, where a grown-up may be recording the child's name (critique M11).
 *
 * Off entirely while AUDIO_FEATURE_ENABLED is false, and while SOUNDSCAPE_FEATURE_ENABLED is false unless a
 * grown-up asked for the listening preview with `?soundscape=1`; until then a correct answer and a try-again
 * still play the two chimes the app always played (audio/chimes.ts). Nothing here records, logs or sends anything.
 */
import { AUDIO_FEATURE_ENABLED, NARRATION_RATE, SOUNDSCAPE_FEATURE_ENABLED } from "../core/constants";
import { playRetryChime, playSuccessChime } from "./chimes";
import type { CastId } from "../game/characters/types";
import type { SfxEvent, SoundLandId } from "./soundIds";

/** What plays now (spec 6.4). */
export type AudioScene =
  | { kind: "silent" } // name screen: narration only
  | { kind: "quiet" } // grown-ups: effects only
  | { kind: "world" }
  | { kind: "land"; land: SoundLandId; aside?: boolean } // aside: journal, My Jungle, story moment (-3 dB)
  | { kind: "area"; land: SoundLandId; place: string };

/** The effective levels, 0..1 (0 = off), and calm mode. The shell works them out from the settings. */
export interface SoundPrefs {
  music: number;
  effects: number;
  calm: boolean;
}

/** Where the child is, in the shell's own terms; the engine turns it into an AudioScene (audio/scenes.ts). */
export interface AudioView {
  view: string;
  landId: string;
  regionId: string | null;
  gateOpen: boolean;
  storyMoment: boolean;
}

/** What an effect needs to know beyond its name (spec 6.4). */
export interface SfxOptions {
  count?: number;
  pan?: number;
  cast?: CastId;
  to?: SoundLandId;
}

/** What the lazy engine gives this facade. */
export interface SoundEngine {
  setPrefs(prefs: SoundPrefs): void;
  setView(view: AudioView): void;
  play(event: SfxEvent, opts: SfxOptions): void;
  /** Whether any line is being spoken, and whether the device's own voice is among them. */
  duck(active: boolean, deviceVoice: boolean): void;
  /** A line is about to be spoken: how many ms it should wait for the last effect's main energy. */
  beforeSpeech(text: string, speaker: string): number;
  /** Play a short preview at `level` (the level just chosen, which may not have reached setPrefs yet). */
  preview(kind: "music" | "effects", level: number): void;
  /** The context and the voice bus the child's name clip plays through, while the engine runs. */
  voiceOut(): { context: AudioContext; destination: AudioNode } | null;
  /** A fresh context made inside a later gesture (the old one was closed for the name screen's microphone). */
  adopt(ctx: AudioContext): void;
}

const PREVIEW_KEY = "wonderlings.soundscapePreview"; // this device's listening preview (no child data)
const GESTURES = ["pointerup", "touchend", "keydown", "click"] as const;

let enabledMemo: boolean | null = null; // soundscapeOn(), worked out once
let engine: SoundEngine | null = null; // the lazy engine, once loaded
let loading = false; // the engine's chunk is on its way
let context: AudioContext | null = null; // made inside the first gesture
let prefs: SoundPrefs = { music: 0, effects: 0, calm: false }; // silent until the shell says otherwise
let view: AudioView | null = null; // unknown until the shell says
let holds = 0; // lines being spoken
let deviceHolds = 0; // of which in the device's own voice
let fallbackChimeEndAt = 0; // epoch ms when the last fallback chime finishes its main energy
const FALLBACK_SUCCESS_OFFSET_MS = 450;
const FALLBACK_RETRY_OFFSET_MS = 360;
const releases = new Set<() => void>(); // every open hold's release

/**
 * Whether music and effects play at all on this device. Reads the kill switches and, while the soundscape is
 * not signed off, the grown-up's `?soundscape=1` preview (remembered on this device; `?soundscape=0` forgets it).
 */
export function soundscapeOn(): boolean {
  if (enabledMemo !== null) return enabledMemo;
  let on = AUDIO_FEATURE_ENABLED && SOUNDSCAPE_FEATURE_ENABLED;
  if (AUDIO_FEATURE_ENABLED && !on && typeof window !== "undefined") {
    try {
      const asked = new URLSearchParams(window.location.search).get("soundscape");
      if (asked === "1") localStorage.setItem(PREVIEW_KEY, "1");
      if (asked === "0") localStorage.removeItem(PREVIEW_KEY);
      on = localStorage.getItem(PREVIEW_KEY) === "1";
    } catch {
      on = false; // storage blocked: no preview
    }
  }
  enabledMemo = on;
  return on;
}

/** The shell's levels changed. Input: the effective levels and calm mode. */
export function setSoundPrefs(next: SoundPrefs): void {
  prefs = next;
  engine?.setPrefs(next);
}

/** The child moved. Input: the shell's view, land, region, gate and story moment. Installs the unlock once. */
export function setAudioView(next: AudioView): void {
  view = next;
  if (!soundscapeOn()) return;
  if (typeof document !== "undefined" && !document.documentElement.hasAttribute("data-sound-unlocked")) {
    document.documentElement.setAttribute("data-sound-unlocked", "false");
    armUnlock();
  }
  engine?.setView(next);
}

/**
 * Play an effect. Dropped before the first tap (nothing can sound yet). While the soundscape is off, a win and a
 * try-again play the app's two old chimes instead, so a family device keeps the answer sounds it always had.
 */
export function playSfx(event: SfxEvent, opts: SfxOptions = {}): void {
  if (!soundscapeOn()) {
    if (!AUDIO_FEATURE_ENABLED) return;
    if (event === "correct" || event === "celebrate") {
      fallbackChimeEndAt = Date.now() + FALLBACK_SUCCESS_OFFSET_MS;
      playSuccessChime();
    } else if (event === "tryAgain") {
      fallbackChimeEndAt = Date.now() + FALLBACK_RETRY_OFFSET_MS;
      playRetryChime();
    }
    return;
  }
  engine?.play(event, opts);
}

/**
 * How long a hold with no known end may last before it lets go by itself (a line that never reports its end),
 * in ms. Input: the line's text. A device voice says about 1.5 words a second at full speed and slower at
 * NARRATION_RATE: the guard is that estimate plus 3 s, at least 15 s and at most 60 s, so the duck never lifts
 * in the middle of a long line (Newton's 35-word first-launch prologue takes about 34 s; review 2026-11-29).
 */
export function speechGuardMs(text = ""): number {
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const estimate = (words / (1.5 * NARRATION_RATE)) * 1000 + 3000;
  return Math.round(Math.min(60_000, Math.max(15_000, estimate)));
}

/**
 * A line is being spoken: duck the music and effects under it now. Inputs: the line's known length in ms (its
 * hold then ends at most 1 s after it; unknown, speechGuardMs of its text), whether the device's own voice says
 * it, and its text. Returns the release, safe to call more than once. Holds nest: the duck lifts when the last
 * one is released.
 */
export function holdVoice(expectedMs?: number, opts: { deviceVoice?: boolean; text?: string } = {}): () => void {
  if (!soundscapeOn()) return () => {};
  const device = opts.deviceVoice === true;
  holds += 1;
  if (device) deviceHolds += 1;
  engine?.duck(true, deviceHolds > 0);
  let open = true;
  const release = () => {
    if (!open) return;
    open = false;
    clearTimeout(guard);
    releases.delete(release);
    holds -= 1;
    if (device) deviceHolds -= 1;
    engine?.duck(holds > 0, deviceHolds > 0);
  };
  const guard = setTimeout(release, expectedMs === undefined ? speechGuardMs(opts.text) : expectedMs + 1000); // a line that never reports its end
  releases.add(release);
  return release;
}

/** Every line stopped (stopSpeaking): release every hold. */
export function releaseAllVoice(): void {
  for (const release of [...releases]) release();
}

/** A line is about to start: the ms it should wait so it does not land on an effect or fallback chime. */
export function beforeSpeech(text: string, speaker: string): number {
  if (engine) return engine.beforeSpeech(text, speaker);
  if (fallbackChimeEndAt <= 0) return 0;
  return Math.max(0, Math.min(FALLBACK_SUCCESS_OFFSET_MS, fallbackChimeEndAt - Date.now()));
}

/** A grown-up changed a level in Settings: play a short preview at the new level (0..1, the effective level). */
export function previewSound(kind: "music" | "effects", level: number): void {
  if (level > 0) engine?.preview(kind, level);
}

/** The context and voice bus the child's name plays through while the engine runs, else null (audio/nameClip.ts). */
export function soundVoiceOut(): { context: AudioContext; destination: AudioNode } | null {
  return engine?.voiceOut() ?? null;
}

/** The AudioContext made inside the first gesture (the engine adopts it), or null before then. */
export function unlockedContext(): AudioContext | null {
  return context;
}

/** Listen for the next gesture again (the engine calls this when iOS interrupted the context or it was closed). */
export function armUnlock(): void {
  for (const type of GESTURES) document.addEventListener(type, onGesture, true);
}

/** A gesture: make or wake the context inside it, then load the engine (once). */
function onGesture(): void {
  if (view === null || view.view === "name" || view.view === "name-edit") return; // never while a name may be recorded
  try {
    if (context === null || context.state === "closed") {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      context = new Ctor({ latencyHint: "balanced" }); // "balanced": fewer underruns on low-end phones than "interactive"
    }
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback"; // Safari 16.4+: music obeys the media volume, not the ringer switch
    const ctx = context;
    engine?.adopt(ctx); // the engine already runs: it moves onto this context (a no-op when it is the same one)
    void ctx.resume().then(() => {
      if (ctx.state === "running") for (const type of GESTURES) document.removeEventListener(type, onGesture, true);
    }, () => {});
    const silence = ctx.createBufferSource(); // one silent frame, played inside the gesture
    silence.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    silence.connect(ctx.destination);
    silence.start();
  } catch {
    return; // no Web Audio here: stay silent
  }
  if (engine === null && !loading) {
    loading = true;
    void import("./soundEngine").then(
      (module) => {
        engine = module.startSoundEngine({ prefs, view, holds: holds > 0, deviceVoice: deviceHolds > 0 });
      },
      () => {
        loading = false; // the chunk did not load: the next tap tries again
      },
    );
  }
}

/** Tests only: forget everything this facade holds. */
export function resetSoundForTests(): void {
  for (const type of GESTURES) document.removeEventListener(type, onGesture, true);
  enabledMemo = null;
  engine = null;
  loading = false;
  context = null;
  prefs = { music: 0, effects: 0, calm: false };
  view = null;
  holds = 0;
  deviceHolds = 0;
  fallbackChimeEndAt = 0;
  releases.clear();
}
