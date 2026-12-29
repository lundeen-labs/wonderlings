import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { asContext, FakeAudioContext } from "./fakeAudio";
import type { AudioView, SoundPrefs } from "./sound";
import type { RecipeLike, SfxModule, SfxRequest } from "./soundEngine";
import type { SfxEvent } from "./soundIds";

vi.mock("./narration", () => ({ stopSpeaking: vi.fn() }));
// The loader's own fixture (audio/musicFixture.ts) has every land's places but not MUSIC's full schema: pass it through.
vi.mock("./musicManifest", () => ({ musicManifestSchema: { parse: (raw: unknown) => raw } }));
const { startSoundEngine } = await import("./soundEngine");
const { setSceneTap } = await import("../interaction/scene");

const PREFS: SoundPrefs = { music: 0.6, effects: 0.8, calm: false };
const view = (over: Partial<AudioView> = {}): AudioView => ({ view: "land", landId: "reef", regionId: null, gateOpen: false, storyMoment: false, ...over });

/** A recording effects module: every recipe lasts 0.5 s, every voice is handed back. */
function fakeSfx() {
  const asked: { event: SfxEvent; ctx: SfxRequest }[] = [];
  const played: { event: SfxEvent; out: unknown }[] = [];
  const module: SfxModule = {
    sfxFor: (event, ctx) => {
      asked.push({ event, ctx });
      return { lengthSec: 0.5, layers: [], event } as RecipeLike;
    },
    playRecipe: (_ac, out, recipe) => {
      played.push({ event: (recipe as RecipeLike & { event: SfxEvent }).event, out });
      return { endsAt: 0.5, stop: vi.fn() };
    },
  };
  return { module, asked, played };
}

async function start(over: { view?: AudioView; prefs?: SoundPrefs } = {}) {
  const sfx = fakeSfx();
  const engine = startSoundEngine({ prefs: over.prefs ?? PREFS, view: over.view ?? view(), holds: false, deviceVoice: false }, { sfx: async () => sfx.module });
  const fake = new FakeAudioContext();
  fake.state = "running";
  engine.adopt(asContext(fake));
  await new Promise((resolve) => setTimeout(resolve, 0)); // the effects module arrives
  return { engine, fake, sfx };
}

const attr = (name: string) => document.documentElement.getAttribute(`data-sound-${name}`);

/** Serve the fixture manifest and record every audio file asked for (decoding fails here: requests are what count). */
async function serveFixture(): Promise<string[]> {
  const { fixtureManifest } = await import("./musicFixture");
  const asked: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("manifest.json")) return new Response(JSON.stringify(fixtureManifest()), { status: 200 });
      asked.push(url.replace(/^.*audio\/music\//, ""));
      return new Response("x", { status: 200, headers: { "content-type": "audio/webm" } });
    }),
  );
  return asked;
}

const settle = async (ms = 0) => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, ms / 5));
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 }))); // no music manifest: effects only
});

afterEach(() => {
  setSceneTap(null);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the sound engine", () => {
  it("adopts the unlocked context, marks itself unlocked and plays an effect on the tonal bus in the scene's land", async () => {
    const { engine, sfx } = await start();
    expect(attr("unlocked")).toBe("true");
    expect(attr("scene")).toBe("land:reef");
    expect(attr("sfx-ready")).toBe("true");
    engine.play("correct", {});
    expect(sfx.asked.at(-1)).toMatchObject({ event: "correct", ctx: { land: "reef", calm: false, variant: 0 } });
    expect(sfx.played).toHaveLength(1);
    expect(attr("last-sfx")).toBe("correct");
  });

  it("plays nothing while the effects are off, and follows calm mode", async () => {
    const { engine, sfx } = await start({ prefs: { ...PREFS, effects: 0 } });
    engine.play("tap", {});
    expect(sfx.played).toHaveLength(0);
    engine.setPrefs({ music: 0.6, effects: 0.8, calm: true });
    engine.play("snap", { count: 3 });
    expect(sfx.asked.at(-1)?.ctx).toMatchObject({ calm: true, count: 3 });
  });

  it("gives the travel sound the destination's palette, and a guide's sting its own land", async () => {
    const { engine, sfx } = await start({ view: view({ view: "world" }) });
    engine.play("travel", { to: "orchard" });
    expect(sfx.asked.at(-1)?.ctx.land).toBe("orchard");
    engine.play("guide", { cast: "shelly" });
    expect(sfx.asked.at(-1)?.ctx).toMatchObject({ land: "reef", cast: "shelly" });
  });

  it("makes the praise wait for the correct-answer sound's first notes (sequenced, never on top)", async () => {
    const { engine } = await start({ view: view({ view: "activity", regionId: "shell_beach" }) });
    expect(engine.beforeSpeech("Nice counting!", "shelly")).toBe(0); // nothing sounding
    engine.play("correct", {});
    const wait = engine.beforeSpeech("Nice counting!", "shelly");
    expect(wait).toBeGreaterThan(250);
    expect(wait).toBeLessThanOrEqual(300);
  });

  it("skips a guide's sting when its line starts with the sound word itself; otherwise the line waits for the sting", async () => {
    const { engine, sfx } = await start();
    const button = document.createElement("button");
    button.setAttribute("data-animal", "shelly");
    document.body.append(button);
    button.click(); // the tap's sound is decided before the app speaks
    expect(engine.beforeSpeech("Click, clack! I am Shelly the Hermit Crab.", "shelly")).toBe(0);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(sfx.asked.filter((a) => a.event === "guide")).toHaveLength(0); // the voice says it: no sting, no echo
    await new Promise((resolve) => setTimeout(resolve, 650)); // past the same guide's 600 ms spam guard
    button.click();
    const wait = engine.beforeSpeech("Count the shells with me.", "shelly");
    expect(sfx.asked.filter((a) => a.event === "guide")).toHaveLength(1);
    expect(wait).toBe(500); // the sting's whole length (0.5 s here; at most 0.7 s)
    button.remove();
  });

  it("in a reading land plays no tone while a line is spoken, only the touch of a tap", async () => {
    const { engine, sfx } = await start({ view: view({ view: "activity", landId: "orchard", regionId: "letter_garden" }) });
    expect(attr("scene")).toBe("area:orchard/letter_garden");
    engine.duck(true, false);
    engine.play("snap", { count: 2 }); // a tonal note under a letter sound: not allowed
    engine.play("tap", {});
    expect(sfx.played.map((p) => p.event)).toEqual(["tap"]);
    engine.duck(false, false);
    engine.play("snap", { count: 2 });
    expect(sfx.played.map((p) => p.event)).toEqual(["tap", "snap"]);
  });

  it("hears every board through the scene tap: a drop into a slot is a snap with its count", async () => {
    const { sfx } = await start({ view: view({ view: "activity", regionId: "shell_beach" }) });
    const { createScene, beginDrag, endDrag } = await import("../interaction/scene");
    const scene = createScene({
      entities: new Map([["c", { id: "c", kind: "counter", pos: { x: 0, y: 0 }, shape: { type: "circle", r: 10 }, draggable: true, occupies: null, a11yLabel: "c", tabIndexOrder: 0 }]]),
      snaps: [{ id: "s", pos: { x: 100, y: 0 }, radius: 40, capacity: 1, occupants: [], accepts: ["counter"], a11yLabel: "s" }],
      allowPan: false,
      deriveAnswer: () => ({ kind: "count", value: 0 }),
    });
    beginDrag(scene, "c");
    scene.entities.get("c")!.pos = { x: 100, y: 0 };
    endDrag(scene, "c");
    expect(sfx.asked.map((a) => a.event)).toEqual(["pickup", "snap"]);
    expect(sfx.asked[1].ctx.count).toBe(1);
  });

  it("closes its context on the name screen (the microphone may be on) and marks the sound locked again", async () => {
    const { engine, fake } = await start();
    engine.setView(view({ view: "name-edit" }));
    expect(attr("scene")).toBe("silent");
    expect(fake.closes).toBe(1);
    expect(attr("context")).toBe("none");
    expect(attr("unlocked")).toBe("false");
    expect(engine.voiceOut()).toBeNull();
  });

  it("with Music off fetches, decodes and loops no music at all; turning it on starts the land's", async () => {
    const asked = await serveFixture();
    const { engine } = await start({ prefs: { ...PREFS, music: 0 } });
    await settle(20);
    expect(asked.filter((u) => !/(celebrate|reward)\./.test(u))).toEqual([]); // only the win cues (an effect) warm up
    expect(attr("music")).toBe("off");
    engine.setPrefs(PREFS);
    await settle(20);
    expect(asked.some((u) => u.startsWith("reef/ambience."))).toBe(true);
    expect(asked.some((u) => u.startsWith("reef/bed."))).toBe(true);
  });

  it("prefetches a land's area loops once, only for places that play, and not after the child has left", async () => {
    const asked = await serveFixture();
    // (The Jungle: the other tests' engines, still alive, sit on the reef.)
    const { engine } = await start({ view: view({ landId: "jungle" }) });
    engine.setView(view({ landId: "jungle", storyMoment: true })); // the prologue's aside opens and closes:
    engine.setView(view({ landId: "jungle" })); // two scene changes on one page
    await settle(2300);
    const areas = asked.filter((u) => /^jungle\/[a-z_]+\.0123abcd\./.test(u) && !/(bed|motif|ambience|celebrate|reward)\./.test(u));
    expect(areas.sort()).toEqual([...new Set(areas)].sort()); // each once
    expect(areas).toHaveLength(7); // the Jungle's seven places all play
    engine.setView(view({ landId: "sky" })); // left within 2 s: the sky's prefetch is cancelled
    engine.setView(view({ landId: "polar" })); // Polar Ice is now open; leaving within 2 s cancels its prefetch too
    engine.setView(view({ landId: "jungle" }));
    await settle(2300);
    expect(asked.filter((u) => /^(sky|polar)\/(cloud_meadow|kite_ridge|balloon_port|sundial_peak|igloo_village|puffin_cliffs|aurora_pond|whale_bay)\./.test(u))).toEqual([]);
  }, 10_000);

  it("previews at the level just chosen, before the saved settings arrive", async () => {
    const { engine, sfx } = await start({ prefs: { ...PREFS, effects: 0 }, view: view({ gateOpen: true }) });
    engine.preview("effects", 0.6); // the grown-up turned effects back on: prefs still say 0
    expect(sfx.played.map((p) => p.event)).toEqual(["correct"]);
  });

  it("turning Music back on starts the land's music even when the preview ran before the saved settings", async () => {
    const asked = await serveFixture();
    const { engine } = await start({ prefs: { ...PREFS, music: 0 } });
    await settle(20);
    engine.preview("music", 0.6); // SettingsView previews first; setPrefs follows after the next render
    engine.setPrefs(PREFS); // which now sees no switch from off to on
    await settle(20);
    expect(asked.some((u) => u.startsWith("reef/ambience."))).toBe(true);
    expect(asked.some((u) => u.startsWith("reef/bed."))).toBe(true);
  });

  it("goes quiet for the grown-ups: music fades out, effects still answer taps", async () => {
    const { engine, sfx } = await start();
    engine.setView(view({ gateOpen: true }));
    expect(attr("scene")).toBe("quiet");
    expect(attr("music")).toBe("off");
    engine.play("tap", {});
    expect(sfx.played).toHaveLength(1);
  });
});
