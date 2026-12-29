import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import type { Activity } from "../core/types";
import { REGIONS } from "../rewards/catalog";
import { boardThemeFor, guideFor, JUNGLE_REGIONS, regionByType, regionOf } from "./guides";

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
    expect(guideFor(teen)).toBe("atlas"); // `regionOf` checks REGIONS (`place_value.teen` -> place_valley)
    expect(guideFor(fact)).toBe("rhythm");
    expect(guideFor(bal)).toBe("pixel");
  });

  it("the type rule routes every item to a valid Jungle region (strict 1-animal = 1-activity-type keeps ten_frame_build in number_meadow)", () => {
    for (const activity of CONTENT) {
      if (activity.type === "ten_frame_build") expect(regionByType(activity), activity.id).toBe("number_meadow");
      else if (activity.place === undefined) expect(regionByType(activity), activity.id).toBe(regionOf(activity));
      else expect(["number_meadow", "fact_forest", "place_valley", "balance_bay"]).toContain(regionByType(activity));
    }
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
});
