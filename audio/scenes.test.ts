import { describe, it, expect } from "vitest";
import { activityProfile, mixKind, sceneForView, sceneLand, sceneName } from "./scenes";
import type { AudioView } from "./sound";

const at = (view: string, extra: Partial<AudioView> = {}): AudioView => ({
  view, landId: "jungle", regionId: null, gateOpen: false, storyMoment: false, ...extra,
});

describe("sceneForView (spec 2.5)", () => {
  it("is silent on both name screens, where a grown-up may be recording the name", () => {
    expect(sceneForView(at("name"))).toEqual({ kind: "silent" });
    expect(sceneForView(at("name-edit"))).toEqual({ kind: "silent" });
    expect(sceneForView(at("addChild"))).toEqual({ kind: "silent" }); // adding a child records a name too
  });

  it("is quiet on the grade question and on \"who is playing?\"", () => {
    expect(sceneForView(at("grade"))).toEqual({ kind: "quiet" });
    expect(sceneForView(at("who"))).toEqual({ kind: "quiet" });
  });

  it("is quiet for the grown-ups: the gate, the hub and settings", () => {
    expect(sceneForView(at("home", { gateOpen: true }))).toEqual({ kind: "quiet" });
    expect(sceneForView(at("parent"))).toEqual({ kind: "quiet" });
    expect(sceneForView(at("settings"))).toEqual({ kind: "quiet" });
  });

  it("is quiet while the app is still opening (a tap then wakes nothing that must be closed again)", () => {
    expect(sceneForView(at("loading"))).toEqual({ kind: "quiet" });
  });

  it("plays the World theme on the World map and each land's own theme on its map and page", () => {
    expect(sceneForView(at("world", { landId: "reef" }))).toEqual({ kind: "world" });
    expect(sceneForView(at("home"))).toEqual({ kind: "land", land: "jungle" });
    expect(sceneForView(at("land", { landId: "orchard" }))).toEqual({ kind: "land", land: "orchard" });
  });

  it("lowers the scene as an aside under a story moment, the journal and My Jungle", () => {
    expect(sceneForView(at("home", { storyMoment: true }))).toEqual({ kind: "land", land: "jungle", aside: true });
    expect(sceneForView(at("journal", { landId: "reef" }))).toEqual({ kind: "land", land: "reef", aside: true });
    expect(sceneForView(at("collection"))).toEqual({ kind: "land", land: "jungle", aside: true });
  });

  it("plays an activity in its region's own land, whatever land the child last travelled to (critique M4)", () => {
    expect(sceneForView(at("activity", { regionId: "shell_beach", landId: "jungle" }))).toEqual({ kind: "area", land: "reef", place: "shell_beach" });
    expect(sceneForView(at("activity", { regionId: "number_meadow", landId: "reef" }))).toEqual({ kind: "area", land: "jungle", place: "number_meadow" });
  });

  it("hears free play and the warm-up as a Jungle activity", () => {
    expect(sceneForView(at("sandbox"))).toEqual({ kind: "area", land: "jungle", place: "number_meadow" });
    expect(sceneForView(at("placement"))).toEqual({ kind: "area", land: "jungle", place: "number_meadow" });
  });
});

describe("a scene's mix", () => {
  it("keeps the reading lands' activities quiet and every other land musical", () => {
    for (const land of ["waterfall", "orchard", "town"] as const) expect(activityProfile(land)).toBe("quiet");
    for (const land of ["jungle", "reef", "grove", "world"] as const) expect(activityProfile(land)).toBe("music");
    expect(mixKind({ kind: "area", land: "orchard", place: "letter_garden" })).toBe("reading");
    expect(mixKind({ kind: "area", land: "reef", place: "shell_beach" })).toBe("activity");
    expect(mixKind({ kind: "land", land: "orchard" })).toBe("land");
  });

  it("names the scene for the diagnostics and knows whose music it plays", () => {
    expect(sceneName({ kind: "area", land: "reef", place: "shell_beach" })).toBe("area:reef/shell_beach");
    expect(sceneName({ kind: "land", land: "reef" })).toBe("land:reef");
    expect(sceneName({ kind: "silent" })).toBe("silent");
    expect(sceneLand({ kind: "world" })).toBe("world");
    expect(sceneLand({ kind: "quiet" })).toBeNull();
  });
});
