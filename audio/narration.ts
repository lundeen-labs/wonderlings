import type { Activity, CpaLevel } from "../core/types";
import { guideFor } from "../game/guides";
import { storyFor } from "../game/story";
import { narrationLineId } from "./lineId";
import { startMouth, stopMouth } from "./mouth";
import { masterVolume } from "./volume";
import { NARRATION_RATE } from "../core/constants";
import { stopNameClip } from "./nameClip"; // stops the child's name when any speech is stopped (a function-only cycle with nameClip, safe in ES modules)
import {
  loadNarrationSprite,
  playSpriteLine,
  spriteLineDurationMs,
  spriteMouthCues,
  spritePositionMs,
  spriteStatus,
  stopSprite,
} from "./sprite";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      // Older Safari ships only the prefixed constructor.
      const legacy = window as Window & { webkitAudioContext?: typeof AudioContext };
      audioCtx = new (window.AudioContext || legacy.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/** Synthesize a happy arpeggio using the Web Audio API (C5 -> E5 -> G5 -> C6). */
export function playSuccessChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  const duration = 0.15;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Soft, sweet triangle wave
    osc.type = "triangle";
    osc.frequency.value = freq;

    // Soft envelope to avoid clicks
    gain.gain.setValueAtTime(0, now + index * 0.1);
    gain.gain.linearRampToValueAtTime(0.12 * masterVolume(), now + index * 0.1 + 0.02); // peak scaled by the player's volume
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.1 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + index * 0.1);
    osc.stop(now + index * 0.1 + duration);
  });
}

/** Synthesize an encouraging double-tone chime (A4 -> F4). */
export function playRetryChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [440.0, 349.23]; // A4, F4
  const duration = 0.25;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, now + index * 0.15);
    gain.gain.linearRampToValueAtTime(0.1 * masterVolume(), now + index * 0.15 + 0.03); // peak scaled by the player's volume
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.15 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + index * 0.15);
    osc.stop(now + index * 0.15 + duration);
  });
}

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
      return activity.missing === "neither" ? "Do both sides of the scale weigh the same?" : `Make both sides of the scale equal.`;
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

/** A warm, natural-sounding English voice among the on-device ones. */
export function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined { // shared voice choice
  const english = voices.filter((voice) => voice.lang.startsWith("en"));
  return (
    english.find((v) => v.name.includes("Natural") || v.name.includes("Zira") || v.name.includes("Google")) ??
    english[0]
  );
}

/**
 * Last-resort narration when the sprite has no clip for a line (or never loaded):
 * the browser's Web Speech API, restricted to on-device voices. With no on-device
 * voice the app stays silent rather than send text to a remote synthesiser.
 */
async function speakWithDeviceVoice(text: string, speaker: string, generation: number): Promise<void> {
  if (!speechSynthesisAvailable()) return;
  const voice = pickVoice(await onDeviceVoices());
  if (voice === undefined || generation !== speechGeneration) return;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  // Kid-friendly speech properties.
  utterance.rate = NARRATION_RATE; // the same slow speed as the recorded voices (NARRATION_RATE)
  utterance.pitch = 1.15; // Slightly higher pitch, friendly
  utterance.volume = masterVolume(); // the player's volume, not the device's full speech volume
  // No mouth cues for a device voice: the speaker talks on a steady rhythm until the line ends.
  let startedAt = 0;
  let done = false;
  utterance.onstart = () => {
    startedAt = performance.now();
    startMouth(speaker, null, () => (done ? null : performance.now() - startedAt));
  };
  utterance.onend = () => {
    done = true;
    stopMouth();
  };
  window.speechSynthesis.speak(utterance);
}

/**
 * Speak arbitrary text aloud (prompts, hints, misconception corrections, praise).
 * The line is looked up by id in the pre-rendered Kokoro sprite; a line the sprite
 * lacks, or a sprite that fails to load, falls back to an on-device Web Speech
 * voice. Cancels anything already speaking first so the latest message wins. A
 * no-op where neither path is available (SSR/tests).
 */
export async function speakText(text: string, speaker = "narrator"): Promise<void> {
  if (typeof window === "undefined" || !text) return;

  // Stop whatever is speaking so the newest line is the one heard.
  stopSpeaking();
  const generation = speechGeneration;
  const id = narrationLineId(text, speaker);

  if (spriteStatus() === "idle") void loadNarrationSprite();
  if (spriteStatus() === "loading") {
    await waitFor(SPRITE_WAIT_MS, (done) => {
      void loadNarrationSprite().then(done);
      return () => {};
    });
    if (generation !== speechGeneration) return;
  }

  if (spriteStatus() === "ready" && playSpriteLine(id)) {
    startMouth(speaker, spriteMouthCues(id), () => spritePositionMs(id));
    return;
  }
  await speakWithDeviceVoice(text, speaker, generation);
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

/** Stop any current speech, from the sprite, the Web Speech fallback or the child's name clip. */
export function stopSpeaking(): void {
  speechGeneration += 1;
  stopNameClip(); // the child's name, when it is playing (audio/nameClip.ts)
  stopSprite();
  stopMouth();
  if (speechSynthesisAvailable()) window.speechSynthesis.cancel();
}
