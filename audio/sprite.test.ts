import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Howler is mocked: the real library needs a browser audio stack. The mock records
// the options each Howl was built with and lets a test choose how loading ends.
interface HowlOptions {
  src: string[];
  format: string[];
  html5: boolean;
  sprite: Record<string, [number, number]>;
  rate?: number; // the playback rate passed at construction
  onload: () => void;
  onloaderror: (id: number, error: unknown) => void;
}
const howlState = vi.hoisted(() => ({
  instances: [] as Array<{ options: HowlOptions; play: unknown; stop: unknown; unload: unknown }>,
  outcome: "load" as "load" | "error",
}));

vi.mock("howler", () => {
  class Howl {
    options: HowlOptions;
    play = vi.fn(() => 1);
    stop = vi.fn();
    unload = vi.fn();
    once = vi.fn();
    seek = vi.fn(() => 0);
    volume = vi.fn(); // the sprite sets the master volume on load and on every change
    constructor(options: HowlOptions) {
      this.options = options;
      howlState.instances.push(this);
      queueMicrotask(() => {
        if (howlState.outcome === "load") options.onload();
        else options.onloaderror(1, "decode failed");
      });
    }
  }
  return { Howl };
});

import {
  loadNarrationSprite,
  playSpriteLine,
  resetNarrationSprite,
  spriteHasLine,
  spriteLineDurationMs,
  spriteStatus,
  stopSprite,
} from "./sprite";

const MANIFEST = { n0000000000000a: [0, 1500], n0000000000000b: [1650, 2000] };

function response(body: string, ok = true, status = 200): Response {
  return { ok, status, json: async () => JSON.parse(body), blob: async () => new Blob([body]) } as Response;
}

function stubNetwork(options: { manifestOk?: boolean; audioOk?: boolean; manifest?: unknown } = {}) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith("-mouth.json")) return response(JSON.stringify({ n0000000000000a: "X0,B40,D120" }));
    if (url.endsWith(".json")) {
      return options.manifestOk === false
        ? response("", false, 404)
        : response(JSON.stringify(options.manifest ?? MANIFEST));
    }
    return options.audioOk === false ? response("", false, 404) : response("audio-bytes");
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubCodecs(canPlayWebm: boolean) {
  vi.stubGlobal(
    "Audio",
    class {
      canPlayType(type: string) {
        return type.includes("webm") && canPlayWebm ? "probably" : "";
      }
    },
  );
}

describe("narration sprite", () => {
  beforeEach(() => {
    resetNarrationSprite();
    howlState.instances.length = 0;
    howlState.outcome = "load";
    stubCodecs(true);
    URL.createObjectURL = vi.fn(() => "blob:narration");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts idle and fetches nothing until asked to load", () => {
    const fetchMock = stubNetwork();
    expect(spriteStatus()).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(spriteHasLine("n0000000000000a")).toBe(false);
    expect(playSpriteLine("n0000000000000a")).toBe(false);
  });

  it("loads the WebM sprite and manifest from same-origin static paths into an HTML5 Howl", async () => {
    const fetchMock = stubNetwork();
    expect(await loadNarrationSprite()).toBe(true);

    expect(spriteStatus()).toBe("ready");
    expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual([
      "/audio/narration-mouth.json",
      "/audio/narration.json",
      "/audio/narration.webm",
    ]);
    const { options } = howlState.instances[0];
    expect(options.src).toEqual(["blob:narration"]);
    expect(options.format).toEqual(["webm"]);
    expect(options.html5).toBe(true);
    expect(options.sprite).toEqual(MANIFEST);
  });

  it("falls back to the MP3 encoding when the browser cannot play Opus in WebM", async () => {
    stubCodecs(false);
    const fetchMock = stubNetwork();
    await loadNarrationSprite();

    expect(fetchMock.mock.calls.map(([url]) => url)).toContain("/audio/narration.mp3");
    expect(howlState.instances[0].options.format).toEqual(["mp3"]);
  });

  it("plays the MP3 when the WebM is not bundled (the iOS app ships MP3 only)", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith("-mouth.json")) return response("{}");
      if (url.endsWith(".json")) return response(JSON.stringify(MANIFEST));
      return url.endsWith(".webm") ? response("", false, 404) : response("audio-bytes");
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await loadNarrationSprite()).toBe(true);
    const urls = fetchMock.mock.calls.map(([url]) => url);
    expect(urls.indexOf("/audio/narration.webm")).toBeLessThan(urls.indexOf("/audio/narration.mp3"));
    expect(howlState.instances[0].options.format).toEqual(["mp3"]);
  });

  it("shares one load between concurrent callers", async () => {
    const fetchMock = stubNetwork();
    await Promise.all([loadNarrationSprite(), loadNarrationSprite()]);
    expect(fetchMock).toHaveBeenCalledTimes(3); // manifest + audio + mouth cues, once
    expect(howlState.instances).toHaveLength(1);
  });

  it("plays a clip by id, stopping the one before it", async () => {
    stubNetwork();
    await loadNarrationSprite();
    const howl = howlState.instances[0];

    expect(spriteHasLine("n0000000000000b")).toBe(true);
    expect(playSpriteLine("n0000000000000b")).toBe(true);
    expect(howl.stop).toHaveBeenCalled();
    expect(howl.play).toHaveBeenCalledWith("n0000000000000b");
  });

  it("tells its caller once when a clip ends, or when the browser refused to start it (no tap yet)", async () => {
    stubNetwork();
    await loadNarrationSprite();
    const howl = howlState.instances[0] as unknown as { once: ReturnType<typeof vi.fn> };
    const onEnd = vi.fn();
    const onBlocked = vi.fn();
    expect(playSpriteLine("n0000000000000a", { onEnd, onBlocked })).toBe(true);
    const handler = (event: string) => howl.once.mock.calls.find(([name]) => name === event)?.[1] as () => void;
    expect(howl.once.mock.calls.map(([name, , sound]) => [name, sound])).toEqual([
      ["end", 1],
      ["playerror", 1],
    ]); // both bound to this clip's sound id
    handler("playerror")();
    handler("end")(); // Howler's sprite timer still fires end after a refused start: reported once only
    expect(onBlocked).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("reports false for an id the manifest lacks, without playing", async () => {
    stubNetwork();
    await loadNarrationSprite();

    expect(spriteHasLine("nffffffffffffff")).toBe(false);
    expect(playSpriteLine("nffffffffffffff")).toBe(false);
    expect(howlState.instances[0].play).not.toHaveBeenCalled();
  });

  it("does not treat inherited object keys as lines", async () => {
    stubNetwork();
    await loadNarrationSprite();
    expect(spriteHasLine("toString")).toBe(false);
    expect(spriteLineDurationMs("constructor")).toBeNull();
  });

  it("attaches a non-enumerable writable __default sprite entry so Howler HTML5 never throws on Infinity duration", async () => {
    stubNetwork();
    await loadNarrationSprite();
    const sprite = howlState.instances[0].options.sprite as Record<string, [number, number]>;
    expect(sprite.__default).toEqual([0, 3650]);
    expect(Object.keys(sprite)).toEqual(["n0000000000000a", "n0000000000000b"]);
    expect(spriteHasLine("__default")).toBe(false);
    sprite.__default[1] = 4000;
    expect(sprite.__default[1]).toBe(4000);
  });

  it("reports a clip's real length: the recorded length, played as recorded (the slow speed is baked in)", async () => {
    stubNetwork();
    await loadNarrationSprite();
    expect(spriteLineDurationMs("n0000000000000b")).toBe(2000); // 2 s recorded plays for 2 s
    expect(howlState.instances[0].options.rate).toBeUndefined(); // no second slow-down in the browser
    expect(spriteLineDurationMs("nffffffffffffff")).toBeNull();
  });

  it("stopSprite stops the Howl, and is safe before anything has loaded", async () => {
    expect(() => stopSprite()).not.toThrow();
    stubNetwork();
    await loadNarrationSprite();
    stopSprite();
    expect(howlState.instances[0].stop).toHaveBeenCalled();
  });

  it.each([
    ["the manifest is missing", { manifestOk: false }],
    ["the audio file is missing", { audioOk: false }],
    ["the manifest is malformed", { manifest: { n1: [0] } }],
    ["a clip has no length", { manifest: { n1: [0, 0] } }],
  ])("fails (and stays failed) when %s", async (_name, options) => {
    stubNetwork(options);
    expect(await loadNarrationSprite()).toBe(false);
    expect(spriteStatus()).toBe("failed");
    expect(playSpriteLine("n0000000000000a")).toBe(false);
    expect(await loadNarrationSprite()).toBe(false);
  });

  it("fails when Howler cannot decode the audio", async () => {
    stubNetwork();
    howlState.outcome = "error";
    expect(await loadNarrationSprite()).toBe(false);
    expect(spriteStatus()).toBe("failed");
  });

  it("releases the object URL when Howler cannot decode the audio", async () => {
    stubNetwork();
    howlState.outcome = "error";
    await loadNarrationSprite();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:narration");
  });

  it("tries again once the retry delay has passed, and not before", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); // only the clock; promises and microtasks stay real
    try {
      const fetchMock = stubNetwork();
      howlState.outcome = "error";
      expect(await loadNarrationSprite()).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(3); // manifest + audio + mouth cues

      vi.advanceTimersByTime(29_000);
      expect(spriteStatus()).toBe("failed");
      expect(await loadNarrationSprite()).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(3); // no new request inside the delay

      vi.advanceTimersByTime(2_000);
      expect(spriteStatus()).toBe("idle");
      howlState.outcome = "load";
      expect(await loadNarrationSprite()).toBe(true);
      expect(spriteStatus()).toBe("ready");
      expect(fetchMock).toHaveBeenCalledTimes(6);
    } finally {
      vi.useRealTimers();
    }
  });

  it("fails when the network is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    expect(await loadNarrationSprite()).toBe(false);
    expect(spriteStatus()).toBe("failed");
  });

  it("reset unloads the Howl, releases the object URL and returns to idle", async () => {
    stubNetwork();
    await loadNarrationSprite();
    resetNarrationSprite();

    expect(howlState.instances[0].unload).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:narration");
    expect(spriteStatus()).toBe("idle");
  });
});
