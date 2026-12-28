/**
 * Frame-by-frame sprite animation, the method Tyler's BrainBuddies spec chose: every animal is a set
 * of illustrated frames per sequence (`monkey_breathing_01.png` ... `_04.png` in the spec's words),
 * and the app cycles through them in order. The frames are rendered by `scripts/sprites/` and shipped
 * as WebP under `public/sprites/<animal>/<sequence>_NN.webp`.
 *
 * This module is the pure schedule: given the state and how long it has been playing, which frame is
 * on screen. Time is quantised to whole 1/60 s steps and every schedule (blink, gesture) is a fixed
 * table, so the same clock reading always gives the same frame.
 */

import { type CharacterState, IDLE_LOOP_MS, STATE_DURATION_MS } from "./types";
import type { AnimalId } from "./types";
import { type Extra, pickVariant } from "./extras"; // the extended library: variants of each core state

/** Every sequence each animal has, with its frame count (mirrors `scripts/sprites/cast.py`). */
export const SEQUENCE_FRAMES = {
  idle: 4,
  blink: 1,
  gesture: 4,
  welcome: 6,
  demonstrate: 6,
  celebrate1: 4,
  celebrate2: 6,
  celebrate3: 8,
  encourage: 4,
  hint: 6,
  support: 8,
  attention: 4,
} as const;

export type Sequence = keyof typeof SEQUENCE_FRAMES;

/** First personality gesture this long into an idle stretch, then one every GESTURE_EVERY_MS. */
export const GESTURE_FIRST_MS = 14_000;
export const GESTURE_EVERY_MS = 28_000;
export const GESTURE_MS = 2000;

/** Gaps between blinks: a fixed cycle inside the spec's "subtle eye blinks every 3-4 seconds". */
export const BLINK_GAPS_MS = [4200, 5100, 4600, 5600] as const;
export const BLINK_MS = 180;

const STEP_MS = 1000 / 60;

export function quantise(ms: number): number {
  return Math.floor(Math.max(0, ms) / STEP_MS) * STEP_MS;
}

/** Whether the eyes are shut at `ms` since the character appeared. */
export function blinking(ms: number): boolean {
  const cycle = BLINK_GAPS_MS.reduce((a, b) => a + b, 0);
  let local = ms % cycle;
  for (const gap of BLINK_GAPS_MS) {
    if (local < gap) return local >= gap - BLINK_MS;
    local -= gap;
  }
  return false;
}

/**
 * A fixed per-animal delay for its blinks and gestures, so a screen of animals does not blink or
 * wave on the same frame. Derived from the id (not a random draw), so every run is reproducible.
 */
export function staggerMs(animal: string): number {
  let h = 0;
  for (const ch of animal) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return (h % 9) * 700;
}

/** Sequences shipped on this trimmed AI Studio preview branch (21 frames per playable animal). */
const SHIPPED_PREVIEW_FRAMES = {
  idle: 4,
  blink: 1,
  gesture: 4,
  welcome: 6,
  celebrate1: 4,
} as const;

const PREVIEW_SEQUENCE_ALIAS: Record<string, keyof typeof SHIPPED_PREVIEW_FRAMES> = {
  idle: "idle",
  blink: "blink",
  gesture: "gesture",
  welcome: "welcome",
  celebrate1: "celebrate1",
  demonstrate: "welcome",
  hint: "welcome",
  attention: "welcome",
  celebrate2: "celebrate1",
  celebrate3: "celebrate1",
  encourage: "idle",
  support: "idle",
};

const SHIPPED_PREVIEW_MOUTHS = ["B", "E"] as const;

/** The URL of one frame of a core sequence or an extra, aliased to the 21 frames shipped on this preview branch. */
export function frameUrl(animal: AnimalId, sequence: string, n: number): string {
  const mapped = PREVIEW_SEQUENCE_ALIAS[sequence] ?? "idle";
  const clamped = Math.min(SHIPPED_PREVIEW_FRAMES[mapped], Math.max(1, n));
  return `${import.meta.env.BASE_URL}sprites/${animal}/${mapped}_${String(clamped).padStart(2, "0")}.webp`;
}

/**
 * A talking frame: maps Rhubarb mouth shapes onto the 2 shipped preview mouths (`B`, `E`) or `idle_01` (`X`).
 */
export function mouthUrl(animal: AnimalId, shape: string): string {
  if (shape === "X") return frameUrl(animal, "idle", 1);
  const mapped = shape === "E" || shape === "F" ? "E" : "B";
  return `${import.meta.env.BASE_URL}sprites/${animal}/mouth_${mapped}.webp`;
}

export const MOUTH_FRAMES = ["A", "B", "C", "D", "E", "F"] as const;

/** Every frame shipped on this preview branch (21 URLs per animal), preventing 404s during idle prefetch. */
export function allFrames(animal: AnimalId): string[] {
  const urls: string[] = [];
  for (const [seq, count] of Object.entries(SHIPPED_PREVIEW_FRAMES) as [keyof typeof SHIPPED_PREVIEW_FRAMES, number][]) {
    for (let n = 1; n <= count; n++) urls.push(frameUrl(animal, seq, n));
  }
  for (const shape of SHIPPED_PREVIEW_MOUTHS) urls.push(mouthUrl(animal, shape));
  return urls;
}

/** The still frame shown for a state under reduced motion or calm mode: its peak pose. */
export function stillFrame(sequence: Sequence): number {
  return Math.ceil(SEQUENCE_FRAMES[sequence] / 2);
}

export interface SpriteFrame {
  /** A core sequence, or the name of a shipped extra standing in for one (`extras.ts`). */
  sequence: string;
  /** Counts from 1. */
  n: number;
  /** Whether the level 3 confetti is on screen. */
  confetti: boolean;
}

/**
 * Which frame shows. `t` is the time into the current state, `age` the time since the character
 * appeared (for blinks). Each active state spreads its frames evenly over the spec's duration; idle
 * cycles its 4 breathing frames over the 2 s loop, with the personality gesture every 9 s and the
 * blink frame in place for 180 ms every 3.2 to 3.9 s.
 *
 * `extras` (the animal's shipped extended library) and `pulse` (how many states it has entered) choose a
 * variant: each new entry of a state plays the next of {core, its variants}, and each idle gesture slot the
 * next of {gesture, its variants}. With no extras every state plays its core sequence, as before. Reduced
 * motion and calm mode keep the core still frame, so the still pose never depends on what has shipped.
 */
export function spriteAt(
  state: CharacterState, // what the character is doing
  t: number, // ms into the current state
  age: number, // ms since the character appeared (blinks)
  still: boolean, // reduced motion or calm mode: hold one pose
  stagger = 0, // this animal's fixed offset, so a screen of animals does not move in step
  extras: readonly Extra[] = [], // the animal's shipped extras (none: core sequences only)
  pulse = 0, // entries of states so far: picks the variant
): SpriteFrame {
  const q = quantise(t); // time in whole 1/60 s steps
  if (state === "idle") {
    if (blinking(quantise(age + stagger))) return { sequence: "blink", n: 1, confetti: false }; // eyes shut
    if (still) return { sequence: "idle", n: 1, confetti: false }; // the resting pose
    const phase = q - GESTURE_FIRST_MS - stagger; // time since the first gesture was due
    if (phase >= 0) {
      const within = phase % GESTURE_EVERY_MS; // time into this gesture slot
      if (within < GESTURE_MS) {
        const slot = Math.floor(phase / GESTURE_EVERY_MS); // which gesture of this idle stretch
        const g = pickVariant("gesture", SEQUENCE_FRAMES.gesture, slot, extras); // its gesture or a variant
        return { sequence: g.sequence, n: 1 + Math.floor((within / GESTURE_MS) * g.frames), confetti: false }; // its frame
      }
    }
    const loop = q % IDLE_LOOP_MS; // time into the breathing loop
    return { sequence: "idle", n: 1 + Math.floor((loop / IDLE_LOOP_MS) * SEQUENCE_FRAMES.idle), confetti: false }; // breathing
  }
  const confetti = state === "celebrate3"; // the level 3 celebration throws confetti
  if (still) return { sequence: state, n: stillFrame(state), confetti }; // the core peak pose
  const v = pickVariant(state, SEQUENCE_FRAMES[state], pulse, extras); // core or a variant this time
  const n = Math.min(v.frames, 1 + Math.floor((q / STATE_DURATION_MS[state]) * v.frames)); // frames spread over the state's time
  return { sequence: v.sequence, n, confetti }; // the frame on screen
}
