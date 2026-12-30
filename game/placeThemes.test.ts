import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { DRAWN, JUNGLE_IDS, NATIVE_IDS, type CastId } from "./characters/types";
import { boardThemeFor, guideFor } from "./guides";
import { ALL_PLACE_THEME_IDS, placeThemeById, placeThemeFor } from "./placeThemes";
import { praiseFor, skinFor, storyFor } from "./story";
import { LANDS, livePlaces } from "../story/lands";

const base = { id: "t", cpa: "concrete" as const, promptAudio: "a", skills: [] };

describe("placeThemes — all 64 places & 67 cast animals", () => {
  it("registers a theme for every single open place across all 14 lands", () => {
    const openIds = LANDS.flatMap((l) => livePlaces(l).map((p) => p.id));
    expect(openIds.length).toBe(64);
    expect(new Set(ALL_PLACE_THEME_IDS)).toEqual(new Set(openIds));
    for (const id of openIds) {
      const theme = placeThemeById(id);
      expect(theme.placeId).toBe(id);
      expect(theme.cardBg).toMatch(/^rgba\(/);
    }
  });

  it("accounts for all 67 cast animals (64 place hosts + 3 companions)", () => {
    const allCast = new Set<string>([...JUNGLE_IDS, ...NATIVE_IDS]);
    expect(allCast.size).toBe(67);
    expect(DRAWN.length).toBe(67);
    const hosts = new Set<CastId>(LANDS.flatMap((l) => livePlaces(l).map((p) => p.guide.cast)));
    expect(hosts.size).toBe(64);
    const companions = [...allCast].filter((a) => !hosts.has(a as CastId)).sort();
    expect(companions).toEqual(["echo", "journey", "newton"]);
  });

  it("eliminates cross-place copy, theme, and skin hijacks", () => {
    const pixelBal: Activity = { ...base, type: "balance_equation", place: "balance_bay", left: { left: 1, op: "+", right: 1 }, right: 2, missing: "right" };
    expect(guideFor(pixelBal)).toBe("pixel");
    expect(boardThemeFor(pixelBal)).toBe("river");
    expect(skinFor(pixelBal, "weight")).toBe("stone");
    expect(storyFor(pixelBal).ask).not.toMatch(/clam|shell/i);
    expect(praiseFor(pixelBal, true)).not.toMatch(/clam/i);

    const lunaBal: Activity = { ...base, type: "balance_equation", place: "snow_lodge", left: 6, right: 6, missing: "right" };
    expect(boardThemeFor(lunaBal)).toBe("river");
    expect(skinFor(lunaBal, "weight")).toBe("snowball");
    expect(storyFor(lunaBal).ask).toMatch(/snow/i);
    expect(storyFor(lunaBal).ask).not.toMatch(/clam|shell/i);

    const leoBal: Activity = { ...base, type: "balance_equation", place: "baobab_bridge", left: 6, right: 6, missing: "right" };
    expect(skinFor(leoBal, "weight")).toBe("pod");
    expect(storyFor(leoBal).ask).toMatch(/baobab/i);
    expect(storyFor(leoBal).ask).not.toMatch(/clam|shell/i);

    const shellyFwd: Activity = { ...base, type: "number_line_jump", place: "shell_beach", start: 0, target: 5 };
    expect(storyFor(shellyFwd).ask).not.toMatch(/-\d+/);
    const shellyOne: Activity = { ...base, type: "balance_equation", place: "shell_beach", left: 1, right: 1, missing: "right" };
    expect(storyFor(shellyOne).ask).not.toMatch(/1 shells/i);

    const gigiMul: Activity = { ...base, type: "fact_recall", place: "waterhole", fact: [2, "*", 3] };
    expect(storyFor(gigiMul).ask).toMatch(/times/i);
    expect(storyFor(gigiMul).ask).not.toMatch(/minus/i);

    const albertLen: Activity = { ...base, type: "number_line_jump", place: "kite_ridge", start: 0, target: 4, unit: "length" };
    expect(storyFor(albertLen).ask).not.toMatch(/shell|-\d+/i);

    const boFrac: Activity = { ...base, type: "number_line_jump", place: "aurora_pond", start: 0, target: 0.5, unit: "decimals" };
    expect(storyFor(boFrac).ask).not.toMatch(/shell|-\d+/i);

    const hummy: Activity = { ...base, type: "add_three", place: "balloon_port", addends: [7, 3, 2] };
    expect(storyFor(hummy).ask).toMatch(/lantern/i);
    expect(storyFor(hummy).ask).not.toMatch(/fish|coral/i);

    const twinkle: Activity = { ...base, type: "pattern_strip", place: "star_bridge", mode: "copy", unit: ["berry", "leaf"], shown: ["berry", "leaf"], answer: ["berry", "leaf"] };
    expect(storyFor(twinkle).ask).toMatch(/star/i);
    expect(storyFor(twinkle).ask).not.toMatch(/nest/i);

    const bluebell: Activity = { ...base, type: "sort_bins", place: "cloud_meadow", mode: "match", bins: ["berry", "leaf"], items: ["berry", "leaf"] };
    expect(storyFor(bluebell).ask).toMatch(/cloud/i);
    expect(storyFor(bluebell).ask).not.toMatch(/chick/i);

    const cammie: Activity = { ...base, type: "compare_quantity", place: "oasis", a: 5, b: 3 };
    expect(storyFor(cammie).ask).toMatch(/date/i);
    expect(storyFor(cammie).ask).not.toMatch(/banana/i);

    const dabble: Activity = { ...base, type: "sound_sort", place: "digraph_docks", mode: "digraph", bins: [], items: [] };
    expect(storyFor(dabble).ask).toMatch(/dock/i);
    expect(storyFor(dabble).ask).not.toMatch(/pool/i);

    expect(placeThemeFor(pixelBal).surface).toBe("river");
  });
});
