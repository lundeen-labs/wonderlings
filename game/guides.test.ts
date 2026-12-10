import { describe, expect, it } from "vitest";
import { CONTENT, isLiveItem, WAITING_CONTENT } from "../content";
import type { Activity } from "../core/types";
import { REGIONS } from "../rewards/catalog";
import * as guides from "./guides";
import { boardThemeFor, guideFor, hintVoiceFor, JUNGLE_REGIONS, placeOf, regionByType, regionOf } from "./guides";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const base = { id: "x", cpa: "concrete" as const, promptAudio: "a" };

describe("the jungle guides", () => {
  it("every region has its guide from the plan's cast table", () => {
    expect(JUNGLE_REGIONS.number_meadow).toMatchObject({ name: "Banana Grove", guide: "beaker" });
    expect(JUNGLE_REGIONS.fact_forest).toMatchObject({ name: "Lily Pond", guide: "rhythm" });
    expect(JUNGLE_REGIONS.place_valley).toMatchObject({ name: "Tower Cliffs", guide: "atlas" });
    expect(JUNGLE_REGIONS.balance_bay).toMatchObject({ name: "Seesaw River", guide: "pixel" });
    expect(Object.keys(JUNGLE_REGIONS).sort()).toEqual(REGIONS.map((r) => r.id).sort());
  });

  it("an activity is hosted by the guide of the region its skill belongs to", () => {
    const ten: Activity = { ...base, type: "ten_frame_build", target: 7, frames: 1, skills: ["number_sense.cardinality"] };
    const teen: Activity = { ...base, type: "ten_frame_build", target: 14, frames: 2, skills: ["place_value.teen"] };
    const fact: Activity = { ...base, type: "fact_recall", fact: [3, "+", 4], skills: ["fluency.add_within_20"] };
    const bal: Activity = {
      ...base,
      type: "balance_equation",
      left: 3,
      right: 3,
      missing: "right",
      skills: ["equality.relation"],
    };
    expect(guideFor(ten)).toBe("beaker");
    expect(guideFor(teen)).toBe("atlas");
    expect(guideFor(fact)).toBe("rhythm");
    expect(guideFor(bal)).toBe("pixel");
  });

  it("the type rule the story copy uses agrees with the skill tags for every item the session serves", () => {
    for (const activity of CONTENT) expect(regionByType(activity), activity.id).toBe(regionOf(activity));
  });

  it("routes a skill to its own land's place, never to the Jungle place that plays the same board", () => {
    const minus: Activity = { ...base, type: "fact_recall", fact: [5, "-", 3], skills: ["subtraction.within_20"] };
    expect(placeOf(minus)).toEqual({ land: "reef", place: "kelp_forest" }); // the Coral Reef's, not Lily Pond's
    expect(isLiveItem(minus)).toBe(false); // no place of its own: Kelp Forest serves its own items
    const bigHop: Activity = { ...base, type: "number_line_jump", start: 2, target: 5, step: 3, skills: ["operations.join_separate_10"] };
    expect(placeOf(bigHop)).toEqual({ land: "jungle", place: "hammock_hollow" }); // Zen's, not Beaker's
    expect(isLiveItem(bigHop)).toBe(false); // Hammock Hollow serves its own items
    const oneMore: Activity = { ...base, type: "number_line_jump", start: 2, target: 3, step: 1, skills: ["number_sense.one_more_less"] };
    expect(regionOf(oneMore)).toBe("number_meadow");
    const box: Activity = { ...base, type: "balance_equation", left: { left: 2, op: "+", right: 3 }, right: 5, missing: "left", unknown: "left", skills: ["equality.unknown_position"] };
    expect(regionOf(box)).toBe("balance_bay");
  });

  it("every waiting item belongs to a place other than the four Jungle regions", () => {
    expect(WAITING_CONTENT.length).toBeGreaterThan(0);
    for (const item of WAITING_CONTENT) expect(Object.keys(JUNGLE_REGIONS), item.id).not.toContain(placeOf(item).place);
  });

  it("an activity with no skill tag falls back to the type rule", () => {
    const make: Activity = { ...base, type: "make_ten", addend: 3, skills: [] };
    expect(regionOf(make)).toBe("fact_forest");
  });

  it("each activity is played on its region's board", () => {
    const at = (a: Record<string, unknown>) => boardThemeFor({ ...base, skills: [], ...a } as unknown as Activity);
    expect(at({ type: "ten_frame_build", target: 6, frames: 1 })).toBe("basket");
    expect(at({ type: "ten_frame_build", target: 16, frames: 2 })).toBe("crate");
    expect(at({ type: "make_ten", addend: 4 })).toBe("raft");
    expect(at({ type: "ten_frame_build", target: 6, frames: 1, layout: "chain" })).toBe("chain");
    expect(at({ type: "number_line_jump", start: 0, target: 5 })).toBe("vines");
    expect(at({ type: "number_line_jump", start: 6, target: 4, step: -2 })).toBe("bed");
    expect(at({ type: "number_line_jump", start: 7, target: 13, step: 6 })).toBe("pond");
    expect(at({ type: "base_ten_compose", value: 34 })).toBe("cliff");
    expect(at({ type: "balance_equation", left: 2, right: 2, missing: "left" })).toBe("river");
  });

  it("has no game-wide calmer or celebrator: the place's own guide breathes and celebrates", () => {
    expect("CALMER" in guides).toBe(false);
    expect("MILESTONE" in guides).toBe(false);
    for (const activity of CONTENT) {
      expect(hintVoiceFor(activity), activity.id).toBe(guideFor(activity)); // one animal per place
      if (guideFor(activity) === "zen") expect(activity.place, activity.id).toBe("hammock_hollow"); // Zen guides Hammock Hollow only
      expect(guideFor(activity), activity.id).not.toBe("journey"); // Butterfly Meadow is not open yet
    }
  });

  it("no source file brings back CALMER or MILESTONE", () => {
    for (const file of ["game/guides.ts", "player/ActivityPlayer.tsx", "rewards/FriendshipMoment.tsx"]) {
      const text = readFileSync(resolve(process.cwd(), file), "utf8"); // vitest runs from the repo root
      expect(text, file).not.toMatch(/\bCALMER\b|\bMILESTONE\b/);
    }
  });
});
