// Tests for the extended sprite library: manifest parsing, variant rotation with core fallback, loading
// (a missing file means no extras), and the frame scheduler playing a variant.
import { afterEach, describe, expect, it, vi } from "vitest"; // test runner
import { clearExtrasCache, type Extra, extraFrames, loadExtras, parseManifest, pickVariant } from "./extras"; // under test
import { GESTURE_EVERY_MS, GESTURE_FIRST_MS, SEQUENCE_FRAMES, spriteAt } from "./sprites"; // core table and the scheduler

// A hand-written manifest fixture: two welcome variants and one gesture variant (test data only).
const EXTRAS: Extra[] = [
  { name: "big_wave", of: "welcome", frames: 6 }, // first welcome variant
  { name: "bow", of: "welcome", frames: 6 }, // second welcome variant
  { name: "stretch", of: "gesture", frames: 4 }, // an idle gesture variant
];

afterEach(() => {
  clearExtrasCache(); // each test loads afresh
  vi.restoreAllMocks(); // undo fetch and console spies
});

describe("parseManifest", () => {
  it("keeps well-formed rows in file order", () => {
    expect(parseManifest(EXTRAS, "pixel", SEQUENCE_FRAMES)).toEqual(EXTRAS); // nothing dropped
  });

  it("drops rows that shadow a core name, vary an unknown state or have no frames, and says so", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {}); // capture the complaints
    const rows = [
      { name: "welcome", of: "welcome", frames: 6 }, // shadows a core sequence
      { name: "fly", of: "flying", frames: 4 }, // no such core state
      { name: "nap", of: "gesture", frames: 0 }, // no frames
      { name: "ok_one", of: "hint", frames: 6 }, // good
    ];
    expect(parseManifest(rows, "pixel", SEQUENCE_FRAMES)).toEqual([{ name: "ok_one", of: "hint", frames: 6 }]); // only the good row
    expect(err).toHaveBeenCalledTimes(3); // one complaint per dropped row
  });

  it("treats a non-list as no extras", () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // expected complaint
    expect(parseManifest({ name: "x" }, "pixel", SEQUENCE_FRAMES)).toEqual([]); // nothing usable
  });
});

describe("pickVariant", () => {
  it("plays the core sequence when the animal has no variant of the state", () => {
    expect(pickVariant("hint", SEQUENCE_FRAMES.hint, 5, EXTRAS)).toEqual({ sequence: "hint", frames: 6 }); // core only
    expect(pickVariant("welcome", SEQUENCE_FRAMES.welcome, 3, [])).toEqual({ sequence: "welcome", frames: 6 }); // no extras at all
  });

  it("rotates core then each variant in catalogue order, by pulse", () => {
    const seen = [0, 1, 2, 3].map((p) => pickVariant("welcome", SEQUENCE_FRAMES.welcome, p, EXTRAS).sequence); // four entries
    expect(seen).toEqual(["welcome", "big_wave", "bow", "welcome"]); // a fixed cycle, never random
  });
});

describe("loadExtras", () => {
  it("reads a manifest once and caches it", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(EXTRAS), { status: 200 })); // a shipped file
    await expect(loadExtras("pixel", SEQUENCE_FRAMES)).resolves.toEqual(EXTRAS); // parsed
    await loadExtras("pixel", SEQUENCE_FRAMES); // asked again
    expect(fetchSpy).toHaveBeenCalledTimes(1); // fetched once
  });

  it("treats a missing file as no extras, quietly", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {}); // must stay silent
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 404 })); // not painted yet
    await expect(loadExtras("albert", SEQUENCE_FRAMES)).resolves.toEqual([]); // core only
    expect(err).not.toHaveBeenCalled(); // a 404 is expected, not an error
  });

  it("treats SPA HTML fallback responses quietly without parse errors", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<!doctype html><html></html>", { status: 200, headers: { "content-type": "text/html" } }),
    );
    await expect(loadExtras("beaker", SEQUENCE_FRAMES)).resolves.toEqual([]);
    expect(err).not.toHaveBeenCalled();
  });

  it("logs any other failure and still resolves to no extras", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {}); // capture it
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 500 })); // a server fault
    await expect(loadExtras("otto", SEQUENCE_FRAMES)).resolves.toEqual([]); // keeps playing
    expect(err).toHaveBeenCalled(); // loudly
  });
});

describe("spriteAt with extras", () => {
  it("plays the variant chosen by the pulse, spread over the state's time", () => {
    expect(spriteAt("welcome", 0, 0, false, 0, EXTRAS, 1)).toMatchObject({ sequence: "big_wave", n: 1 }); // first frame of the variant
    expect(spriteAt("welcome", 1999, 0, false, 0, EXTRAS, 2)).toMatchObject({ sequence: "bow", n: 6 }); // last frame near the end
  });

  it("keeps the core still pose under reduced motion", () => {
    expect(spriteAt("welcome", 500, 0, true, 0, EXTRAS, 1)).toMatchObject({ sequence: "welcome" }); // never a variant when still
  });

  it("rotates idle gesture slots through the gesture variants", () => {
    const at = (ms: number) => spriteAt("idle", ms, 0, false, 0, EXTRAS, 0).sequence; // sequence at a time in idle (age 0: no blink)
    expect(at(GESTURE_FIRST_MS + 100)).toBe("gesture"); // first slot: the core gesture
    expect(at(GESTURE_FIRST_MS + GESTURE_EVERY_MS + 100)).toBe("stretch"); // second slot: the variant
  });
});

describe("extraFrames", () => {
  it("lists every frame of every extra for preloading", () => {
    const urls = extraFrames("pixel", [EXTRAS[2]], (a, s, n) => `${a}/${s}_${n}`); // one 4-frame extra
    expect(urls).toEqual(["pixel/stretch_1", "pixel/stretch_2", "pixel/stretch_3", "pixel/stretch_4"]); // in order
  });
});
