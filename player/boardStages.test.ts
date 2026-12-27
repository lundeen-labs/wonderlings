import { describe, it, expect } from "vitest";
import { CONTENT } from "../content/index";
import { isSpatialActivity } from "../manipulatives/abstractSentence";
import { canShowWorked, renderableStages, WIDE_BOARDS } from "./boardStages";

describe("the stages and worked rounds a board can show", () => {
  it("the spatial boards and the fact pad draw objects, pictures and numbers; every other board its authored stage", () => {
    const tenFrame = CONTENT.find((c) => c.type === "ten_frame_build")!;
    const pad = CONTENT.find((c) => c.type === "fact_recall")!;
    const bonds = CONTENT.find((c) => !isSpatialActivity(c) && c.type !== "fact_recall")!; // a board drawn one way
    expect(renderableStages(tenFrame)).toEqual(["concrete", "pictorial", "abstract"]);
    expect(renderableStages(pad)).toEqual(["concrete", "pictorial", "abstract"]);
    expect(renderableStages(bonds)).toEqual([bonds.cpa]);
  });

  it("shows worked rounds only where the worked hint has steps and the board leaves room (never the full-width boards)", () => {
    for (const type of WIDE_BOARDS) {
      const item = CONTENT.find((c) => c.type === type);
      if (item) expect(canShowWorked(item), type).toBe(false);
    }
    expect(CONTENT.some((c) => canShowWorked(c))).toBe(true);
  });
});
