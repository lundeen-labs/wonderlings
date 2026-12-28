import { describe, expect, it } from "vitest";
import { fitPhoneGuideSize, resolveStationLabels, type StationAnchor, toLabelOffset } from "./stationLabels";

function overlaps(a: { left: number; top: number; right: number; bottom: number }, b: { left: number; top: number; right: number; bottom: number }): boolean {
  const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return ox > 1 && oy > 1;
}

function assertClean(anchors: readonly StationAnchor[], stageW: number, stageH: number, name: string) {
  const labels = resolveStationLabels(anchors, stageW, stageH, 4);
  const boxes = anchors.map((a) => {
    const l = labels[a.id];
    expect(l, `${name} missing ${a.id}`).toBeDefined();
    expect(l.left, `${name} ${a.id} left`).toBeGreaterThanOrEqual(4);
    expect(l.top, `${name} ${a.id} top`).toBeGreaterThanOrEqual(4);
    expect(l.left + l.width, `${name} ${a.id} right`).toBeLessThanOrEqual(stageW - 4);
    expect(l.top + l.height, `${name} ${a.id} bottom`).toBeLessThanOrEqual(stageH - 4);
    return {
      id: a.id,
      label: { left: l.left, top: l.top, right: l.left + l.width, bottom: l.top + l.height },
      body: { left: a.x - a.guideSize * 0.48, top: a.y - a.guideSize, right: a.x + a.guideSize * 0.48, bottom: a.y },
    };
  });

  for (let i = 0; i < boxes.length; i++) {
    for (let j = 0; j < boxes.length; j++) {
      expect(overlaps(boxes[i].label, boxes[j].body), `${name} label ${boxes[i].id} x body ${boxes[j].id}`).toBe(false);
      if (i < j) {
        expect(overlaps(boxes[i].label, boxes[j].label), `${name} label ${boxes[i].id} x label ${boxes[j].id}`).toBe(false);
      }
    }
  }
}

describe("stationLabels", () => {
  it("scales guide size down cleanly when stations are close together and honors bounds", () => {
    expect(fitPhoneGuideSize([{ x: 0, y: 0 }, { x: 120, y: 0 }], 56, 32, 60)).toBe(56);
    expect(fitPhoneGuideSize([{ x: 0, y: 0 }, { x: 56, y: 0 }], 56, 32, 60)).toBe(40);
    expect(fitPhoneGuideSize([{ x: 0, y: 0 }, { x: 10, y: 0 }], 56, 32, 60)).toBe(32);
    expect(fitPhoneGuideSize([{ x: 0, y: 0 }], 120, 32, 58)).toBe(58);
  });

  it("keeps Jungle Trail labels clear on portrait (360x470) and landscape (667x245)", () => {
    const portrait: StationAnchor[] = [
      { id: "number_meadow", x: 180, y: 410, guideSize: 54, labelW: 112, labelH: 34 },
      { id: "fact_forest", x: 200, y: 245, guideSize: 54, labelW: 112, labelH: 34 },
      { id: "place_valley", x: 152, y: 126, guideSize: 54, labelW: 112, labelH: 34 },
      { id: "balance_bay", x: 315, y: 66, guideSize: 54, labelW: 112, labelH: 34 },
    ];
    assertClean(portrait, 360, 470, "jungle-trail-portrait");

    const landscape: StationAnchor[] = [
      { id: "number_meadow", x: 145, y: 208, guideSize: 42, labelW: 120, labelH: 30 },
      { id: "fact_forest", x: 168, y: 84, guideSize: 42, labelW: 120, labelH: 30 },
      { id: "place_valley", x: 432, y: 92, guideSize: 42, labelW: 120, labelH: 30 },
      { id: "balance_bay", x: 548, y: 202, guideSize: 42, labelW: 120, labelH: 30 },
    ];
    assertClean(landscape, 667, 245, "jungle-trail-landscape");
  });

  it("keeps Canopy & Glade labels clear on portrait (360x470) and landscape (667x245)", () => {
    const portrait: StationAnchor[] = [
      { id: "jaguar_rocks", x: 64, y: 266, guideSize: 52, labelW: 112, labelH: 34 },
      { id: "toucan_treetops", x: 180, y: 152, guideSize: 52, labelW: 112, labelH: 34 },
      { id: "hammock_hollow", x: 298, y: 344, guideSize: 52, labelW: 112, labelH: 34 },
    ];
    assertClean(portrait, 360, 470, "canopy-portrait");

    const landscape: StationAnchor[] = [
      { id: "jaguar_rocks", x: 200, y: 154, guideSize: 42, labelW: 120, labelH: 30 },
      { id: "toucan_treetops", x: 334, y: 76, guideSize: 42, labelW: 120, labelH: 30 },
      { id: "hammock_hollow", x: 468, y: 208, guideSize: 42, labelW: 120, labelH: 30 },
    ];
    assertClean(landscape, 667, 245, "canopy-landscape");
  });

  it("keeps Coral Reef labels clear on portrait (360x460) and landscape (667x235)", () => {
    const portrait: StationAnchor[] = [
      { id: "shell_beach", x: 62, y: 310, guideSize: 48, labelW: 110, labelH: 40 },
      { id: "kelp_forest", x: 148, y: 170, guideSize: 48, labelW: 110, labelH: 40 },
      { id: "coral_garden", x: 245, y: 295, guideSize: 48, labelW: 110, labelH: 40 },
      { id: "octopus_cave", x: 305, y: 185, guideSize: 48, labelW: 110, labelH: 40 },
    ];
    assertClean(portrait, 360, 460, "reef-portrait");

    const landscape: StationAnchor[] = [
      { id: "shell_beach", x: 142, y: 194, guideSize: 40, labelW: 118, labelH: 36 },
      { id: "kelp_forest", x: 248, y: 98, guideSize: 40, labelW: 118, labelH: 36 },
      { id: "coral_garden", x: 398, y: 188, guideSize: 40, labelW: 118, labelH: 36 },
      { id: "octopus_cave", x: 518, y: 108, guideSize: 40, labelW: 118, labelH: 36 },
    ];
    assertClean(landscape, 667, 235, "reef-landscape");
  });

  it("computes offsets relative to the station button's top-left corner (honoring 56px min button size)", () => {
    const anchor: StationAnchor = { id: "a", x: 100, y: 200, guideSize: 40, labelW: 80, labelH: 30 };
    const offset = toLabelOffset(anchor, { id: "a", left: 60, top: 120, width: 80, height: 30 });
    expect(offset).toEqual({ dx: -12, dy: -24, maxWidth: 80 });
    const big: StationAnchor = { id: "b", x: 100, y: 200, guideSize: 64, labelW: 80, labelH: 30 };
    expect(toLabelOffset(big, { id: "b", left: 60, top: 100, width: 80, height: 30 })).toEqual({ dx: -8, dy: -36, maxWidth: 80 });
  });
});
