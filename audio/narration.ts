import type { Activity, CpaLevel } from "../core/types";
import { guideFor } from "../game/guides";
import { storyFor } from "../game/story";
import { narrationLineId } from "./lineId";
import { startMouth, stopMouth } from "./mouth";
import { masterVolume } from "./volume";
import { NARRATION_RATE } from "../core/constants";
import { stopNameClip } from "./nameClip"; // stops the child's name when any speech is stopped (a function-only cycle with nameClip, safe in ES modules)
import { beforeSpeech, holdVoice, releaseAllVoice } from "./sound"; // music and effects duck under every line (docs/plans/specs/audio-music-sfx.md 1.5)
import {
  loadNarrationSprite,
  playSpriteLine,
  spriteLineDurationMs,
  spriteMouthCues,
  spritePositionMs,
  spriteStatus,
  stopSprite,
} from "./sprite";

/** Translate an activity state into readable, spoken instructions. */
export function getActivityPromptText(activity: Activity): string {
  switch (activity.type) {
    case "ten_frame_build":
      return `Put ${activity.target} ${activity.target === 1 ? "dot" : "dots"} on the ten-frame.`;
    case "make_ten":
      return `${activity.addend} is on the frame. How many more dots make ten?`;
    case "compare_quantity":
      return `Which side has more? Or are they the same?`;
    case "base_ten_compose":
      return `Make the number ${activity.value} using tens and ones.`;
    case "number_line_jump":
      return `Help the mascot jump to ${activity.target} on the number line.`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      const opWord = op === "+" ? "plus" : "minus";
      return `What is ${a} ${opWord} ${b}?`;
    }
    case "balance_equation":
      return `Make both sides of the scale equal.`;
    default:
      return "";
  }
}

/** How long a spoken line waits for the sprite to finish loading before it falls back. */
const SPRITE_WAIT_MS = 1200;
/** How long the fallback waits for Chrome to publish its (asynchronously loaded) voices. */
const VOICES_WAIT_MS = 500;

/** Bumped by every speak/stop so a line that was waiting on a load never speaks late. */
let speechGeneration = 0;

function speechSynthesisAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && !!window.speechSynthesis;
}

/** Resolve after `ms`, or as soon as `settle` is called by the work being awaited. */
function waitFor(ms: number, subscribe: (done: () => void) => () => void): Promise<void> {
  return new Promise((resolve) => {
    let unsubscribe = () => {};
    const timer = setTimeout(() => {
      unsubscribe();
      resolve();
    }, ms);
    unsubscribe = subscribe(() => {
      clearTimeout(timer);
      unsubscribe();
      resolve();
    });
  });
}

/**
 * The voices that run on this device. A voice with `localService === false` streams
 * the text to a remote server, which this app never does (no data leaves the
 * device), so remote voices are never used. Chrome publishes its voice list
 * asynchronously, so an empty list waits briefly for `voiceschanged`.
 */
export async function onDeviceVoices(): Promise<SpeechSynthesisVoice[]> { // shared by narration and the child's name (audio/nameClip.ts): one privacy filter
  const synth = window.speechSynthesis;
  if (synth.getVoices().length === 0) {
    await waitFor(VOICES_WAIT_MS, (done) => {
      synth.addEventListener("voiceschanged", done);
      return () => synth.removeEventListener("voiceschanged", done);
    });
  }
  return synth.getVoices().filter((voice) => voice.localService);
}

/** Natural fallback prosody so legacy on-device voices stay warm and human-like instead of slow/metallic. */
const DEVICE_FALLBACK_RATE = Math.max(NARRATION_RATE, 0.92);
const DEVICE_FALLBACK_PITCH = 1.02;

/** Ranked natural/neural local voice preferences (strictly filtered to `localService` for COPPA). */
const PREFERRED_VOICE_TOKENS = [
  "Natural",
  "Aria",
  "Jenny",
  "Ana",
  "Guy",
  "Samantha",
  "Karen",
  "Daniel",
  "Google",
  "Zira",
] as const;

/** A warm, natural-sounding English voice among the on-device ones. */
export function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined { // shared voice choice
  const english = voices.filter((voice) => voice.lang.startsWith("en"));
  for (const token of PREFERRED_VOICE_TOKENS) {
    const match = english.find((v) => v.name.includes(token));
    if (match) return match;
  }
  return english[0];
}

/** Pause for some milliseconds. Input: the wait. */
function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * The duck held for the line being spoken now (audio/sound.ts holdVoice): taken when the line is asked for,
 * released when it ends, errs or is stopped. Music and effects sit under every line (spec section 1.5).
 */
let lineHold: (() => void) | null = null;

/** Hold the duck for the current line with a new hold (a known length, or the device voice), releasing the old. */
function setLineHold(next: (() => void) | null): void {
  const previous = lineHold;
  lineHold = next;
  previous?.();
}

/**
 * A line the browser refused to play because nobody has tapped yet (web autoplay rules: a rejected `play()`
 * or a device voice's "not-allowed" error, never a guess about the platform). Only the newest is kept, for
 * 30 s, and it is said right after the first tap unless anything else was said or stopped first (spec 2.6).
 */
let heldLine: { replay: () => void; generation: number; at: number } | null = null;
const HELD_LINE_MS = 30_000;
/** Gestures that let a page play sound (pointerdown is not one on touch screens). */
const UNLOCK_GESTURES = ["pointerup", "touchend", "keydown", "click"] as const;

function onUnlockGesture(): void {
  for (const type of UNLOCK_GESTURES) document.removeEventListener(type, onUnlockGesture, true);
  const held = heldLine;
  heldLine = null;
  if (held && held.generation === speechGeneration && Date.now() - held.at < HELD_LINE_MS) held.replay(); // inside the gesture
}

/** The browser blocked a line before the first tap: stop it here and keep it for that tap. */
function lineBlocked(generation: number, replay: () => void): void {
  if (generation !== speechGeneration || typeof document === "undefined") return; // something newer already took over
  speechGeneration += 1; // a chain of pieces (audio/speakWithName.ts) gives way; the replay says it whole
  setLineHold(null);
  stopMouth();
  heldLine = { replay, generation: speechGeneration, at: Date.now() };
  for (const type of UNLOCK_GESTURES) document.addEventListener(type, onUnlockGesture, true);
}

/** How a line is spoken: `replay` says it again whole after a blocked start (a line in pieces passes its whole). */
export interface SpeakOptions {
  replay?: () => void;
}

/**
 * Last-resort narration when the sprite has no clip for a line (or never loaded):
 * the browser's Web Speech API, restricted to on-device voices. With no on-device
 * voice the app stays silent rather than send text to a remote synthesiser. The
 * device voice's level is unknown, so it ducks the music deeper (audio/mixMath.ts).
 */
async function speakWithDeviceVoice(text: string, speaker: string, generation: number, replay: () => void): Promise<void> {
  if (!speechSynthesisAvailable()) {
    setLineHold(null);
    return;
  }
  const voice = pickVoice(await onDeviceVoices());
  if (generation !== speechGeneration) return;
  if (voice === undefined) {
    setLineHold(null); // nothing will be said: no duck
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  // Kid-friendly natural speech properties (avoid 0.7x/1.15 robotic distortion on OS fallback voices).
  utterance.rate = DEVICE_FALLBACK_RATE;
  utterance.pitch = DEVICE_FALLBACK_PITCH;
  utterance.volume = masterVolume(); // the player's volume, not the device's full speech volume
  const hold = holdVoice(undefined, { deviceVoice: true, text }); // released on end or error; else as long as its words take
  setLineHold(hold);
  // No mouth cues for a device voice: the speaker talks on a steady rhythm until the line ends.
  let startedAt = 0;
  let done = false;
  utterance.onstart = () => {
    startedAt = performance.now();
    startMouth(speaker, null, () => (done ? null : performance.now() - startedAt));
  };
  utterance.onend = () => {
    done = true;
    hold();
    stopMouth();
  };
  utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
    done = true;
    hold();
    if (event?.error === "not-allowed") lineBlocked(generation, replay); // no tap yet (Chrome): say it after the first
    else if (generation === speechGeneration) stopMouth();
  };
  window.speechSynthesis.speak(utterance);
}

/**
 * Speak arbitrary text aloud (prompts, hints, misconception corrections, praise).
 * The line is looked up by id in the pre-rendered Kokoro sprite; a line the sprite
 * lacks, or a sprite that fails to load, falls back to an on-device Web Speech
 * voice. Cancels anything already speaking first so the latest message wins. A
 * no-op where neither path is available (SSR/tests).
 *
 * Music and effects duck from the moment the line is asked for until it ends (audio/sound.ts). A line asked
 * for right after an effect (the praise after the correct-answer sound, a hint after try-again, a guide's line
 * after its sting) waits for that effect's main energy first, a few hundred ms at most, so they never overlap.
 */
export async function speakText(text: string, speaker = "narrator", opts: SpeakOptions = {}): Promise<void> {
  if (typeof window === "undefined" || !text) return;

  // Stop whatever is speaking so the newest line is the one heard.
  stopLine();
  const generation = speechGeneration;
  const id = narrationLineId(text, speaker);
  const replay = opts.replay ?? (() => void speakText(text, speaker));
  const wait = beforeSpeech(text, speaker); // 0 unless an effect is still sounding its main part
  setLineHold(holdVoice(undefined, { text })); // the duck starts now, before the first syllable

  if (wait > 0) {
    await pause(wait);
    if (generation !== speechGeneration) return;
  }
  if (spriteStatus() === "idle") void loadNarrationSprite();
  if (spriteStatus() === "loading") {
    await waitFor(SPRITE_WAIT_MS, (done) => {
      void loadNarrationSprite().then(done);
      return () => {};
    });
    if (generation !== speechGeneration) return;
  }

  if (spriteStatus() === "ready") {
    let hold: (() => void) | null = null;
    const played = playSpriteLine(id, {
      onEnd: () => {
        hold?.();
        if (generation === speechGeneration) stopMouth();
      },
      onBlocked: () => {
        hold?.();
        lineBlocked(generation, replay);
      },
    });
    if (played) {
      hold = holdVoice(spriteLineDurationMs(id) ?? undefined); // its known length bounds the duck
      setLineHold(hold);
      startMouth(speaker, spriteMouthCues(id), () => spritePositionMs(id));
      return;
    }
  }
  await speakWithDeviceVoice(text, speaker, generation, replay);
}

/**
 * How long the sprite takes to say this text, or null when the sprite is not
 * loaded or has no clip for it (the Web Speech fallback has no known length).
 * Lets the celebration beat stay up until the praise has been heard.
 */
export function narrationDurationMs(text: string, speaker = "narrator"): number | null {
  return spriteLineDurationMs(narrationLineId(text, speaker));
}

/** Speaks the activity prompt out loud in its guide's voice: the same words shown on screen. */
export function speakPrompt(activity: Activity, level: CpaLevel = "concrete", speaker: string = guideFor(activity)): void {
  void speakText(storyFor(activity, level).ask, speaker);
}

/** The stop counter: it rises every time speech is stopped or a new line starts (audio/speakWithName.ts gives way when it changes). */
export function speechGenerationNow(): number {
  return speechGeneration; // read-only view of the counter
}

/** Stop the line being spoken now (a new line is starting): its sprite clip or device voice, the name, its duck. */
function stopLine(): void {
  speechGeneration += 1;
  stopNameClip(); // the child's name, when it is playing (audio/nameClip.ts)
  stopSprite();
  stopMouth();
  setLineHold(null);
  if (speechSynthesisAvailable()) window.speechSynthesis.cancel();
}

/** Stop any current speech, from the sprite, the Web Speech fallback or the child's name clip, and lift every duck. */
export function stopSpeaking(): void {
  stopLine();
  releaseAllVoice(); // a line said in pieces (the greeting with the name) held its own duck too
}
