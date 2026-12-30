import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Activity } from "../core/types";

// The sprite is mocked so these tests pin the decision logic in narration.ts:
// which path speaks a line, and when it falls back or stays silent.
const sprite = vi.hoisted(() => ({
  status: "idle" as "idle" | "loading" | "ready" | "failed",
  load: vi.fn(),
  play: vi.fn(),
  stop: vi.fn(),
  duration: vi.fn(),
}));
vi.mock("./sprite", () => ({
  spriteStatus: () => sprite.status,
  loadNarrationSprite: sprite.load,
  playSpriteLine: sprite.play,
  stopSprite: sprite.stop,
  spriteLineDurationMs: sprite.duration,
  spriteMouthCues: () => null,
  spritePositionMs: () => 0,
}));

import { narrationDurationMs, pickVoice, speakPrompt, speakText, stopSpeaking } from "./narration";
import { narrationLineId } from "./lineId";
import { storyFor } from "../game/story";

interface FakeVoice {
  name: string;
  lang: string;
  localService: boolean;
}
const LOCAL_VOICE: FakeVoice = { name: "Microsoft Zira", lang: "en-US", localService: true };
const REMOTE_VOICE: FakeVoice = { name: "Google US English", lang: "en-US", localService: false };

type FakeSynth = ReturnType<typeof installSpeech>;

function installSpeech(voices: FakeVoice[]) {
  const listeners = new Set<() => void>();
  const synth = {
    voices,
    getVoices: () => synth.voices,
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: (_type: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
    publishVoices(next: FakeVoice[]) {
      synth.voices = next;
      for (const fn of [...listeners]) fn();
    },
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      text: string;
      voice: FakeVoice | null = null;
      lang = "";
      rate = 1;
      pitch = 1;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
  return synth;
}

function spoken(synth: FakeSynth) {
  return synth.speak.mock.calls.map(([utterance]) => utterance as { text: string; voice: FakeVoice });
}

describe("speakText", () => {
  const LINE = "Almost! Count the empty spaces in the frame one more time.";

  beforeEach(() => {
    vi.useFakeTimers();
    sprite.status = "ready";
    sprite.load.mockReset().mockResolvedValue(true);
    sprite.play.mockReset().mockReturnValue(false);
    sprite.stop.mockReset();
    sprite.duration.mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, "speechSynthesis");
  });

  it("plays the line from the sprite by its id and uses no browser voice", async () => {
    const synth = installSpeech([LOCAL_VOICE]);
    sprite.play.mockReturnValue(true);

    await speakText(`  ${LINE}\n`);

    expect(sprite.play).toHaveBeenCalledWith(narrationLineId(LINE), expect.any(Object));
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("speaks a line the sprite lacks with an on-device voice", async () => {
    const synth = installSpeech([REMOTE_VOICE, LOCAL_VOICE]);

    await speakText(LINE);

    const [utterance] = spoken(synth);
    expect(utterance.text).toBe(LINE);
    expect(utterance.voice).toBe(LOCAL_VOICE);
  });

  it("prefers neural/natural local voices over legacy Zira and uses natural fallback rate and pitch", async () => {
    const zira: FakeVoice = { name: "Microsoft Zira Desktop", lang: "en-US", localService: true };
    const aria: FakeVoice = { name: "Microsoft Aria Online (Natural)", lang: "en-US", localService: true };
    const chosen = pickVoice([zira, aria] as unknown as SpeechSynthesisVoice[]);
    expect(chosen?.name).toBe(aria.name);

    const synth = installSpeech([zira]);
    await speakText(LINE);
    const [utterance] = spoken(synth) as unknown as Array<{ rate: number; pitch: number }>;
    expect(utterance.rate).toBeGreaterThanOrEqual(0.9);
    expect(utterance.pitch).toBeLessThanOrEqual(1.05);
  });

  it("never uses a remote voice: with only remote voices it stays silent", async () => {
    const synth = installSpeech([REMOTE_VOICE]);

    await speakText(LINE);

    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("stays silent when no on-device voice speaks English", async () => {
    const synth = installSpeech([{ name: "Microsoft Hedda", lang: "de-DE", localService: true }]);

    await speakText(LINE);

    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("falls back to an on-device voice when the sprite failed to load", async () => {
    sprite.status = "failed";
    const synth = installSpeech([LOCAL_VOICE]);

    await speakText(LINE);

    expect(sprite.play).not.toHaveBeenCalled();
    expect(spoken(synth)).toHaveLength(1);
  });

  it("stays silent when the sprite failed and the browser has no speech at all", async () => {
    sprite.status = "failed";
    await expect(speakText(LINE)).resolves.toBeUndefined();
  });

  it("waits for the browser to publish its voices, then uses an on-device one", async () => {
    const synth = installSpeech([]);

    const done = speakText(LINE);
    synth.publishVoices([REMOTE_VOICE, LOCAL_VOICE]);
    await done;

    expect(spoken(synth)[0].voice).toBe(LOCAL_VOICE);
  });

  it("gives up waiting for voices after half a second and stays silent", async () => {
    const synth = installSpeech([]);

    const done = speakText(LINE);
    await vi.advanceTimersByTimeAsync(500);
    await done;

    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("starts loading the sprite on first use and plays from it once loaded", async () => {
    sprite.status = "idle";
    let finishLoad: (ok: boolean) => void = () => {};
    sprite.load.mockImplementation(() => {
      sprite.status = "loading";
      return new Promise<boolean>((resolve) => {
        finishLoad = (ok) => {
          sprite.status = ok ? "ready" : "failed";
          resolve(ok);
        };
      });
    });
    sprite.play.mockReturnValue(true);
    const synth = installSpeech([LOCAL_VOICE]);

    const done = speakText(LINE);
    expect(sprite.load).toHaveBeenCalled();
    finishLoad(true);
    await done;

    expect(sprite.play).toHaveBeenCalledWith(narrationLineId(LINE), expect.any(Object));
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("does not wait on a slow sprite forever: after 1.2 seconds it uses the on-device voice", async () => {
    sprite.status = "loading";
    sprite.load.mockReturnValue(new Promise<boolean>(() => {}));
    const synth = installSpeech([LOCAL_VOICE]);

    const done = speakText(LINE);
    await vi.advanceTimersByTimeAsync(1199);
    expect(synth.speak).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await done;

    expect(spoken(synth)).toHaveLength(1);
  });

  it("a line stopped while the sprite is still loading is never spoken afterwards", async () => {
    sprite.status = "loading";
    let finishLoad: (ok: boolean) => void = () => {};
    sprite.load.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          finishLoad = (ok) => {
            sprite.status = "ready";
            resolve(ok);
          };
        }),
    );
    sprite.play.mockReturnValue(true);
    const synth = installSpeech([LOCAL_VOICE]);

    const done = speakText(LINE);
    stopSpeaking();
    finishLoad(true);
    await done;

    expect(sprite.play).not.toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("the newest line wins: a slower earlier line does not speak over it", async () => {
    sprite.status = "failed";
    const synth = installSpeech([]);

    const first = speakText("First line.");
    const second = speakText("Second line.");
    synth.publishVoices([LOCAL_VOICE]);
    await Promise.all([first, second]);

    expect(spoken(synth).map((u) => u.text)).toEqual(["Second line."]);
  });

  it("ignores empty text", async () => {
    const synth = installSpeech([LOCAL_VOICE]);
    await speakText("");
    expect(sprite.play).not.toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("stopSpeaking stops both the sprite and the browser voice", () => {
    const synth = installSpeech([LOCAL_VOICE]);
    stopSpeaking();
    expect(sprite.stop).toHaveBeenCalled();
    expect(synth.cancel).toHaveBeenCalled();
  });

  it("stopSpeaking is safe when the browser has no speech synthesis", () => {
    expect(() => stopSpeaking()).not.toThrow();
    expect(sprite.stop).toHaveBeenCalled();
  });

  it("speakPrompt says Pip's ask, the same words shown on screen", async () => {
    installSpeech([LOCAL_VOICE]);
    sprite.play.mockReturnValue(true);
    const activity: Activity = {
      id: "t1",
      type: "ten_frame_build",
      target: 7,
      frames: 1,
      skills: ["number_sense.count"],
      cpa: "concrete",
      promptAudio: "build.7",
    };

    speakPrompt(activity);
    await vi.advanceTimersByTimeAsync(0);

    // Banana Grove's guide asks, in his own voice.
    expect(sprite.play).toHaveBeenCalledWith(narrationLineId(storyFor(activity).ask, "beaker"), expect.any(Object));
  });
});

describe("narrationDurationMs", () => {
  it("is the sprite's length for the line, or null when the sprite has none", () => {
    sprite.duration.mockReset().mockReturnValueOnce(2100).mockReturnValueOnce(null);
    expect(narrationDurationMs("You hopped me to 6!")).toBe(2100);
    expect(sprite.duration).toHaveBeenCalledWith(narrationLineId("You hopped me to 6!"));
    expect(narrationDurationMs("Not in the sprite.")).toBeNull();
  });
});
