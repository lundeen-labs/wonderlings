import { describe, it, expect } from "vitest"; // test runner functions
// physics tables under test
import { cellWarmth, fartherPush, oneVariableChanged, picnicShaded, rollOutcome, shadedCells, visibleObjects, ROLL_STONES, type CaveObject } from "./physics";

describe("S1 Roll and Push outcome table (K-PS2-1)", () => { // push outcome table
  it("rolls farther for a bigger push and the way it is pushed", () => { // farther for bigger push
    expect(rollOutcome({ strength: "small", direction: "right" })).toBe(2); // two stones right
    expect(rollOutcome({ strength: "big", direction: "left" })).toBe(-6); // six stones left
    expect(ROLL_STONES.small < ROLL_STONES.medium && ROLL_STONES.medium < ROLL_STONES.big).toBe(true); // strictly ordered
  });

  it("calls a comparison fair only when exactly one variable changed", () => { // fair only when one variable changes
    const a = { strength: "small", direction: "right" } as const; // the first push
    expect(oneVariableChanged(a, { strength: "big", direction: "right" })).toBe("strength"); // only strength
    expect(oneVariableChanged(a, { strength: "small", direction: "left" })).toBe("direction"); // only direction
    expect(oneVariableChanged(a, { strength: "big", direction: "left" })).toBeNull(); // both: not fair
    expect(oneVariableChanged(a, a)).toBeNull(); // none: nothing to compare
  });

  it("names the push that rolls farther, whichever way it goes", () => { // farther push by distance
    expect(fartherPush({ strength: "big", direction: "left" }, { strength: "small", direction: "right" })).toBe("a"); // distance, not side
    expect(fartherPush({ strength: "medium", direction: "left" }, { strength: "medium", direction: "right" })).toBe("same"); // equal pushes
  });

  it("replays exactly: the same push always gives the same outcome", () => { // same push, same outcome
    const p = { strength: "medium", direction: "right" } as const; // any push
    expect(new Set(Array.from({ length: 20 }, () => rollOutcome(p))).size).toBe(1); // one outcome only
  });
});

describe("S3 Sun, Shade and Warm (K-PS3-1, K-PS3-2)", () => { // shade table
  // shadow shifts away from the sun
  it("casts the shadow one cell away from a low sun and drops cells off the ground", () => {
    expect(shadedCells(2, 3, "left")).toEqual([3, 4, 5]); // sun on the left: shadow shifts right
    expect(shadedCells(2, 3, "right")).toEqual([1, 2, 3]); // sun on the right: shadow shifts left
    expect(shadedCells(6, 3, "left")).toEqual([7]); // only the cell still on the ground
  });

  it("uses only warmer and cooler, never a number", () => { // only warmer or cooler
    const shade = shadedCells(0, 2, "left"); // cells 1 and 2
    expect(cellWarmth(1, shade)).toBe("cooler"); // in shade
    expect(cellWarmth(5, shade)).toBe("warmer"); // in sun
  });

  it("is solved only when every picnic cell is shaded", () => { // solved when every picnic cell is shaded
    expect(picnicShaded([3, 4], shadedCells(2, 3, "left"))).toBe(true); // covered
    expect(picnicShaded([3, 6], shadedCells(2, 3, "left"))).toBe(false); // cell 6 still in the sun
  });
});

describe("S5 Dark Cave Torch (1-PS4-2)", () => { // torch visibility
  const cave: CaveObject[] = [ // cave of three objects
    { id: "bat", angle: -60, glows: false }, // far left
    { id: "crystal", angle: 0, glows: false }, // straight ahead
    { id: "glowworm", angle: 70, glows: true }, // far right, makes its own light
  ];

  it("shows only lit objects and glowing ones", () => { // lit and glowing objects shown
    expect(visibleObjects(cave, null)).toEqual(["glowworm"]); // torch off: only the glow-worm
    expect(visibleObjects(cave, 0)).toEqual(["crystal", "glowworm"]); // pointed ahead
    expect(visibleObjects(cave, -50)).toEqual(["bat", "glowworm"]); // pointed left
  });
});
