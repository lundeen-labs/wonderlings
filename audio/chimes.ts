/**
 * The two answer chimes the app played before music and sound effects existed, kept for while the soundscape
 * is switched off (SOUNDSCAPE_FEATURE_ENABLED false and no `?soundscape=1` preview). Without them a family
 * device would hear no answer sound at all until Tyler signs the soundscape off, less than it heard before
 * (review 2026-11-29). They are the exact chimes that shipped (git history of audio/narration.ts): nothing new
 * reaches a child before it has been listened to. Once the soundscape is on, audio/sound.ts plays the land's
 * own effects instead and these are never called.
 *
 * Each plays on its own small AudioContext, made on the first chime (a chime always follows a tap or a key),
 * at the player's master volume (0 when the grown-up muted sound).
 */
import { masterVolume } from "./volume";

let chimeCtx: AudioContext | null = null;

/** The chimes' context, made or woken on demand; null where there is no Web Audio. */
function chimeContext(): AudioContext | null {
  try {
    if (!chimeCtx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      chimeCtx = new Ctor();
    }
    if (chimeCtx.state === "suspended") void chimeCtx.resume().catch(() => {});
    return chimeCtx;
  } catch {
    return null;
  }
}

/** Play notes one after another. Inputs: the notes (Hz), the wave, the gap and length of each (s), the peak. */
function notes(freqs: readonly number[], type: OscillatorType, step: number, length: number, attack: number, peak: number): void {
  const volume = masterVolume();
  if (volume === 0) return; // muted: no sound, and no context woken for nothing
  const ctx = chimeContext();
  if (!ctx) return;
  try {
    schedule(ctx, freqs, type, step, length, attack, peak * volume);
  } catch {
    // a context that cannot make these nodes: stay silent
  }
}

function schedule(ctx: AudioContext, freqs: readonly number[], type: OscillatorType, step: number, length: number, attack: number, peak: number): void {
  const now = ctx.currentTime;
  freqs.forEach((freq, index) => {
    const at = now + index * step;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at); // a soft envelope: no click
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length);
    osc.onended = () => gain.disconnect();
  });
}

/** A happy arpeggio, C5 E5 G5 C6 on a soft triangle wave: a correct answer. */
export function playSuccessChime(): void {
  notes([523.25, 659.25, 783.99, 1046.5], "triangle", 0.1, 0.15, 0.02, 0.12);
}

/** A warm, curious rising two-tone chime (G4 then A4 on a sine, 6 dB under success): a gentle try-again (spec §1.7). */
export function playRetryChime(): void {
  notes([392.0, 440.0], "sine", 0.14, 0.22, 0.025, 0.06);
}
