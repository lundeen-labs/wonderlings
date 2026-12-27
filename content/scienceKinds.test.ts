import { describe, it, expect } from "vitest"; // test runner functions
import { gradeScience, scienceItems, workedAnswer, type ScienceItem } from "./scienceKinds"; // the science grader and items under test

const items = scienceItems(); // every Wave C item

describe("Wave C science kinds", () => { // suite: science kinds
  it("has all six kinds, unique ids, and enough items of each", () => { // test: all kinds, unique ids, enough items
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length); // no id twice
    const byType = new Map<string, number>(); // items per kind
    for (const i of items) byType.set(i.type, (byType.get(i.type) ?? 0) + 1); // count them
    expect([...byType.keys()].sort()).toEqual(["habitat_sort", "light_dark_see", "material_sort", "needs_provider", "push_pull", "sun_shade"]); // the six kinds
    for (const [type, n] of byType) expect(n, type).toBeGreaterThanOrEqual(3); // each kind has some range
  });

  it("is solvable: every item's worked answer grades correct, and replays the same", () => { // test: worked answers grade correct
    for (const item of items) { // each item
      const answer = workedAnswer(item); // one correct setup
      expect(gradeScience(item, answer), item.id).toBe(true); // it grades correct
      expect(gradeScience(item, answer), item.id).toBe(gradeScience(item, answer)); // and always the same way
    }
  });

  it("rejects the classic wrong answers", () => { // test: classic wrong answers are rejected
    const plant = items.find((i) => i.id === "needs_provider:sunflower")!; // a plant
    expect(gradeScience(plant, { kind: "given", items: ["water", "sunlight", "food"] })).toBe(false); // plants do not eat food (K-LS1-1)
    const push = items.find((i) => i.id === "push_pull:farther-small-right")! as Extract<ScienceItem, { type: "push_pull" }>; // a small push right
    expect(gradeScience(push, { kind: "push", push: { strength: "big", direction: "left" } })).toBe(false); // both variables changed: not fair (K-PS2-1)
    expect(gradeScience(push, { kind: "push", push: { strength: "medium", direction: "right" } })).toBe(true); // only stronger: fair and farther
    const torch = items.find((i) => i.type === "light_dark_see")! as Extract<ScienceItem, { type: "light_dark_see" }>; // a dark cave
    const elsewhere = torch.objects.find((o) => o.id !== torch.find && !o.glows)!.angle; // pointing at the other object
    expect(gradeScience(torch, { kind: "torch", angle: elsewhere })).toBe(false); // the thing asked for stays dark
  });

  it("never asks for a temperature number or both push variables at once", () => { // test: no temperature number, one push variable
    const text = JSON.stringify(items); // every item's data
    expect(text).not.toMatch(/degree|°|celsius|fahrenheit/i); // warmer and cooler only (K-PS3-1 boundary)
    for (const i of items) if (i.type === "push_pull") expect(["farther", "other_way"]).toContain(i.goal); // one variable per goal
  });
});
