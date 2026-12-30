import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { FakeAudioContext } from "./fakeAudio";
import type { AudioView, SoundEngine } from "./sound";

// The lazy engine, replaced by a recorder: the facade's job is only to gate, queue and hand over.
const engine = {
  setPrefs: vi.fn(),
  setView: vi.fn(),
  play: vi.fn(),
  duck: vi.fn(),
  beforeSpeech: vi.fn(() => 0),
  preview: vi.fn(),
  voiceOut: vi.fn(() => null),
  adopt: vi.fn(),
} satisfies SoundEngine;
const startSoundEngine = vi.fn((_init: unknown) => engine);
vi.mock("./soundEngine", () => ({ startSoundEngine: (init: unknown) => startSoundEngine(init) }));
const chimes = { success: vi.fn(), retry: vi.fn() };
vi.mock("./chimes", () => ({ playSuccessChime: () => chimes.success(), playRetryChime: () => chimes.retry() }));

const sound = await import("./sound");

const LAND: AudioView = { view: "land", landId: "reef", regionId: null, gateOpen: false, storyMoment: false };
const NAME: AudioView = { ...LAND, view: "name" };

let contexts: FakeAudioContext[] = [];
const session = { type: "auto" };

function installAudio(): void {
  contexts = [];
  // A constructor the facade can call with `new`: each one a recording fake.
  (window as unknown as { AudioContext: unknown }).AudioContext = vi.fn(function make() {
    const fake = new FakeAudioContext();
    contexts.push(fake);
    return fake;
  });
  Object.defineProperty(navigator, "audioSession", { configurable: true, value: session });
}

function preview(on: boolean): void {
  window.history.replaceState({}, "", on ? "/?soundscape=1" : "/");
}

async function tap(type: "pointerup" | "click" | "keydown" = "pointerup"): Promise<void> {
  document.dispatchEvent(new Event(type, { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0)); // let resume() and the lazy import settle
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  sound.resetSoundForTests();
  localStorage.clear();
  document.documentElement.removeAttribute("data-sound-unlocked");
  session.type = "auto";
  for (const fn of Object.values(engine)) fn.mockClear();
  chimes.success.mockClear();
  chimes.retry.mockClear();
  startSoundEngine.mockClear();
  installAudio();
});

afterEach(() => {
  sound.resetSoundForTests();
  preview(false);
  vi.useRealTimers();
});

describe("the sound facade", () => {
  it("does nothing at all while the soundscape is not signed off and no preview was asked for", async () => {
    preview(false);
    expect(sound.soundscapeOn()).toBe(false);
    sound.setAudioView(LAND);
    sound.setSoundPrefs({ music: 0.6, effects: 0.8, calm: false });
    await tap();
    expect(contexts).toHaveLength(0); // no AudioContext, so nothing can sound
    expect(startSoundEngine).not.toHaveBeenCalled();
    expect(document.documentElement.hasAttribute("data-sound-unlocked")).toBe(false);
    const release = sound.holdVoice(1000);
    release();
    expect(sound.beforeSpeech("Hello", "newton")).toBe(0);
  });

  it("keeps the app's two old answer chimes while the soundscape is off, and only those", async () => {
    preview(false);
    sound.playSfx("correct");
    sound.playSfx("celebrate");
    sound.playSfx("tryAgain");
    sound.playSfx("snap", { count: 2 });
    sound.playSfx("travel");
    expect(chimes.success).toHaveBeenCalledTimes(2); // a win, mastered or not
    expect(chimes.retry).toHaveBeenCalledTimes(1);
    expect(engine.play).not.toHaveBeenCalled();
    preview(true);
    sound.resetSoundForTests();
    sound.setAudioView(LAND);
    await tap();
    sound.playSfx("correct");
    expect(chimes.success).toHaveBeenCalledTimes(2); // the soundscape plays the land's own effect instead
    expect(engine.play).toHaveBeenLastCalledWith("correct", {});
  });

  it("sizes the guard of a line with no known end from its words, so a long device-voice line keeps its duck", () => {
    // Newton's first-launch prologue: 35 words, the longest line (scales inversely with NARRATION_RATE; ~29.5 s at 88%).
    const prologue =
      "Hello, explorer! I'm Newton. A big storm blew the Wonderlings out of the sky. They are hiding all over the jungle. Atlas needs help. Then a Wonderling can come home! Tap Tower Cliffs to help!";
    expect(prologue.split(/\s+/)).toHaveLength(35);
    expect(sound.speechGuardMs(prologue)).toBeGreaterThan(25_000); // well past the 15 s it used to let go at
    expect(sound.speechGuardMs(prologue)).toBeLessThanOrEqual(60_000);
    expect(sound.speechGuardMs("Hi!")).toBe(15_000); // a short line keeps the old floor
    expect(sound.speechGuardMs("word ".repeat(400))).toBe(60_000); // capped
  });

  it("turns the grown-up's ?soundscape=1 preview on for this device and ?soundscape=0 off", () => {
    preview(true);
    expect(sound.soundscapeOn()).toBe(true);
    expect(localStorage.getItem("wonderlings.soundscapePreview")).toBe("1");
    sound.resetSoundForTests();
    preview(false);
    localStorage.setItem("wonderlings.soundscapePreview", "1");
    expect(sound.soundscapeOn()).toBe(true); // remembered without the parameter
    sound.resetSoundForTests();
    window.history.replaceState({}, "", "/?soundscape=0");
    expect(sound.soundscapeOn()).toBe(false);
    expect(localStorage.getItem("wonderlings.soundscapePreview")).toBeNull();
  });

  it("makes no context and loads nothing before the first tap", async () => {
    preview(true);
    sound.setAudioView(LAND);
    sound.setSoundPrefs({ music: 0.6, effects: 0.8, calm: true });
    sound.playSfx("tap"); // dropped: nothing can sound yet
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(contexts).toHaveLength(0);
    expect(startSoundEngine).not.toHaveBeenCalled();
    expect(document.documentElement.getAttribute("data-sound-unlocked")).toBe("false");
  });

  it("unlocks inside the first gesture: context, playback session, resume, one silent frame, then the engine with what it was told", async () => {
    preview(true);
    sound.setSoundPrefs({ music: 0.6, effects: 0.8, calm: true });
    sound.setAudioView(LAND);
    const release = sound.holdVoice(2000); // a line already being spoken before the tap
    await tap("pointerup");
    expect(contexts).toHaveLength(1);
    const ctx = contexts[0];
    expect(session.type).toBe("playback");
    expect(ctx.resumes).toBe(1);
    expect(ctx.state).toBe("running");
    expect(ctx.sourcesStarted).toBe(1); // the silent frame
    expect(startSoundEngine).toHaveBeenCalledTimes(1);
    expect(startSoundEngine.mock.calls[0][0]).toEqual({ prefs: { music: 0.6, effects: 0.8, calm: true }, view: LAND, holds: true, deviceVoice: false });
    expect(sound.unlockedContext()).toBe(ctx);
    // Once running, the unlock listeners are gone: another tap makes no second context.
    await tap("click");
    expect(contexts).toHaveLength(1);
    expect(startSoundEngine).toHaveBeenCalledTimes(1);
    release();
    expect(engine.duck).toHaveBeenLastCalledWith(false, false);
  });

  it("never makes a context on the name screens, where a grown-up may be recording", async () => {
    preview(true);
    sound.setAudioView(NAME);
    await tap("pointerup");
    await tap("touchend" as "click");
    expect(contexts).toHaveLength(0);
    sound.setAudioView(LAND); // left the name screen
    await tap("keydown");
    expect(contexts).toHaveLength(1);
  });

  it("hands everything to the engine once it runs, and gives a fresh context to it after the old one was closed", async () => {
    preview(true);
    sound.setAudioView(LAND);
    await tap();
    sound.setSoundPrefs({ music: 0, effects: 0.8, calm: false });
    expect(engine.setPrefs).toHaveBeenLastCalledWith({ music: 0, effects: 0.8, calm: false });
    sound.setAudioView({ ...LAND, view: "world" });
    expect(engine.setView).toHaveBeenLastCalledWith({ ...LAND, view: "world" });
    sound.playSfx("snap", { count: 3, pan: 0.2 });
    expect(engine.play).toHaveBeenLastCalledWith("snap", { count: 3, pan: 0.2 });
    sound.previewSound("music", 0.6);
    expect(engine.preview).toHaveBeenCalledWith("music", 0.6); // the new level travels with it (settings arrive later)
    engine.preview.mockClear();
    sound.previewSound("effects", 0);
    expect(engine.preview).not.toHaveBeenCalled(); // switched off: nothing to hear
    // The engine closed its context for the name screen and re-armed the unlock: the next tap makes a new one.
    contexts[0].setState("closed");
    sound.armUnlock();
    await tap();
    expect(contexts).toHaveLength(2);
    expect(engine.adopt).toHaveBeenLastCalledWith(contexts[1]);
    expect(startSoundEngine).toHaveBeenCalledTimes(1); // the same engine
  });

  it("nests voice holds: the duck lifts only when the last line is released, and a release is idempotent", async () => {
    preview(true);
    sound.setAudioView(LAND);
    await tap();
    engine.duck.mockClear();
    const line = sound.holdVoice(3000);
    const name = sound.holdVoice(800, { deviceVoice: true });
    expect(engine.duck).toHaveBeenLastCalledWith(true, true);
    name();
    name();
    expect(engine.duck).toHaveBeenLastCalledWith(true, false); // the line still holds
    line();
    expect(engine.duck).toHaveBeenLastCalledWith(false, false);
    expect(engine.duck).toHaveBeenCalledTimes(4);
  });

  it("releases a hold that never reports its end: the known length + 1 s, or 15 s when unknown", async () => {
    preview(true);
    sound.setAudioView(LAND);
    await tap();
    vi.useFakeTimers();
    engine.duck.mockClear();
    sound.holdVoice(2000);
    vi.advanceTimersByTime(2999);
    expect(engine.duck).toHaveBeenLastCalledWith(true, false);
    vi.advanceTimersByTime(2);
    expect(engine.duck).toHaveBeenLastCalledWith(false, false);
    sound.holdVoice(undefined, { deviceVoice: true });
    vi.advanceTimersByTime(14_999);
    expect(engine.duck).toHaveBeenLastCalledWith(true, true);
    vi.advanceTimersByTime(2);
    expect(engine.duck).toHaveBeenLastCalledWith(false, false);
    // With its text, the guard waits as long as the words take to say (a 35-word device-voice line: over 25 s at 0.88x).
    const words = Array.from({ length: 35 }, (_, i) => `word${i}`).join(" ");
    sound.holdVoice(undefined, { deviceVoice: true, text: words });
    vi.advanceTimersByTime(25_000);
    expect(engine.duck).toHaveBeenLastCalledWith(true, true);
    vi.advanceTimersByTime(sound.speechGuardMs(words) - 25_000 + 1);
    expect(engine.duck).toHaveBeenLastCalledWith(false, false);
  });

  it("releaseAllVoice (stopSpeaking) releases every open hold at once", async () => {
    preview(true);
    sound.setAudioView(LAND);
    await tap();
    sound.holdVoice(5000);
    sound.holdVoice(5000);
    sound.releaseAllVoice();
    expect(engine.duck).toHaveBeenLastCalledWith(false, false);
  });

  it("asks the engine how long a line waits for an effect", async () => {
    preview(true);
    sound.setAudioView(LAND);
    await tap();
    engine.beforeSpeech.mockReturnValueOnce(300);
    expect(sound.beforeSpeech("Great counting!", "beaker")).toBe(300);
    expect(engine.beforeSpeech).toHaveBeenCalledWith("Great counting!", "beaker");
  });
});
