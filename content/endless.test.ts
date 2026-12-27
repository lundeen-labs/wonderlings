// Tests for content/endless.ts and its two helpers: every place's kinds of board play endlessly, inside
// the place's own range, with valid items, and the ladder's tier moves through the place's numbers.
import { describe, it, expect } from "vitest";
import { buildEndless, generateEndlessActivity, slotForItem } from "./endless";
import { ENDLESS_SLOTS, homeOf, kindSlug, magnitude, slotsFor, templatesAtTier } from "./endlessSlots";
import { facesOf } from "./endlessVary";
import { CONTENT, validateContent } from "./index";
import { activitySchema } from "./schema";
import { guideFor } from "../game/guides";
import { praiseFor, storyFor } from "../game/story";
import { isSpatialActivity } from "../manipulatives/abstractSentence";
import { initElo, updateElo } from "../mastery/calibration";
import { computeLadderState, cpaForTier, MAX_ENDLESS_TIER, parseEndlessId, type LadderState } from "../mastery/ladder";

/** A seeded random source, so every run draws the same items. */
function lcg(seed = 13) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A ladder at a tier for a place, with nothing played yet. */
function ladderAt(regionId: string, tier: number, recent: Partial<Pick<LadderState, "recentSlots" | "recentSigs">> = {}): LadderState {
  const base = computeLadderState(regionId, [], [], {});
  return { ...base, effectiveTier: tier, baseTier: tier, recentSlots: recent.recentSlots ?? [], recentSigs: recent.recentSigs ?? [] };
}

describe("content/endless slots", () => {
  it("has a slot for every place and kind of board the served pool holds, and only those", () => {
    const pairs = new Set(CONTENT.map((item) => `${homeOf(item)}/${kindSlug(item)}`));
    expect(new Set(ENDLESS_SLOTS.map((s) => s.slotKey))).toEqual(pairs);
    for (const slot of ENDLESS_SLOTS) {
      expect(slot.slotKey).toMatch(/^[a-z_]+\/[a-z_]+$/); // it sits inside an endless id, split on ":" and "/"
      expect(slot.templates.length, slot.slotKey).toBeGreaterThan(0);
    }
  });

  it("covers all fourteen boards and every place that serves items", () => {
    expect(new Set(ENDLESS_SLOTS.map((s) => s.templates[0].type)).size).toBe(new Set(CONTENT.map((c) => c.type)).size);
    for (const place of new Set(CONTENT.map(homeOf))) expect(slotsFor(place).length, place).toBeGreaterThan(0);
    expect(slotsFor("no_such_place")).toEqual([]);
  });

  it("keeps template ids free of the characters an endless signature uses", () => {
    for (const item of CONTENT) expect(item.id, item.id).not.toMatch(/[~@]/);
  });

  it("sorts templates easiest first, so a higher tier draws bigger numbers", () => {
    for (const slot of ENDLESS_SLOTS) {
      const sizes = slot.templates.map(magnitude);
      expect([...sizes].sort((a, b) => a - b), slot.slotKey).toEqual(sizes);
      const low = templatesAtTier(slot, 1);
      const high = templatesAtTier(slot, MAX_ENDLESS_TIER);
      expect(low.length).toBeGreaterThan(0);
      expect(Math.max(...high.map(magnitude))).toBeGreaterThanOrEqual(Math.max(...low.map(magnitude)));
    }
  });
});

describe("content/endless items", () => {
  it("builds valid items for every slot at every tier, in the slot's own place and kind", () => {
    const rand = lcg(42);
    for (const slot of ENDLESS_SLOTS) {
      for (let tier = 1; tier <= MAX_ENDLESS_TIER; tier++) {
        for (let sample = 0; sample < 3; sample++) {
          const item = buildEndless(slot, tier, rand);
          activitySchema.parse(item);
          expect(() => validateContent([item]), item.id).not.toThrow();
          expect(homeOf(item), item.id).toBe(slot.placeId);
          expect(kindSlug(item), item.id).toBe(slot.kind);
          expect(slotForItem(item)?.slotKey, item.id).toBe(slot.slotKey);
          expect(parseEndlessId(item.id)).toMatchObject({ slotKey: slot.slotKey, regionId: slot.placeId, tier });
          expect(item.cpa, item.id).toBe(isSpatialActivity(item) ? cpaForTier(tier) : item.cpa);
          expect(guideFor(item)).toBeDefined();
          expect(storyFor(item, item.cpa).ask.length).toBeGreaterThan(0);
          expect(praiseFor(item, true, item.cpa).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("serves the template's skills, so an endless answer is evidence for the place's own skills", () => {
    const rand = lcg(7);
    for (const slot of ENDLESS_SLOTS) {
      const skills = new Set(slot.templates.flatMap((t) => t.skills));
      for (const s of buildEndless(slot, 4, rand).skills) expect(skills.has(s), slot.slotKey).toBe(true);
    }
  });

  it("gives every face the same answer: turnarounds, traded sides, swapped parts and mirrored pans", () => {
    for (const item of CONTENT) {
      for (const face of facesOf(item)) {
        expect(() => validateContent([{ ...face.item, id: `${item.id}~${face.tag}` }]), `${item.id} ${face.tag}`).not.toThrow();
      }
    }
    const fact = CONTENT.find((c) => c.type === "fact_recall" && c.fact[1] === "+" && c.fact[0] !== c.fact[2]);
    expect(facesOf(fact!).map((f) => f.tag)).toEqual(["as", "turn"]);
  });
});

describe("content/endless generateEndlessActivity", () => {
  it("returns null for a place with no served items", () => {
    expect(generateEndlessActivity(ladderAt("no_such_place", 3))).toBeNull();
  });

  it("turns away from the slots played last, so every kind gets its turn", () => {
    const slots = slotsFor("number_meadow");
    expect(slots.length).toBeGreaterThan(1);
    const recentSlots = slots.slice(0, Math.min(slots.length - 1, 3)).map((s) => s.slotKey);
    const rand = lcg(3);
    for (let i = 0; i < 20; i++) {
      const item = generateEndlessActivity(ladderAt("number_meadow", 4, { recentSlots }), undefined, rand);
      expect(recentSlots).not.toContain(parseEndlessId(item!.id)?.slotKey);
    }
  });

  it("does not repeat a recent item when another is free", () => {
    const slot = slotsFor("jaguar_rocks")[0];
    const rand = lcg(5);
    const first = buildEndless(slot, 4, rand);
    const sig = parseEndlessId(first.id)!.signature;
    for (let i = 0; i < 20; i++) {
      const next = generateEndlessActivity(ladderAt("jaguar_rocks", 4, { recentSigs: [sig] }), undefined, rand);
      const nextSig = parseEndlessId(next!.id)!.signature;
      if (parseEndlessId(next!.id)!.slotKey === slot.slotKey) expect(nextSig.split("@")[0]).not.toBe(sig.split("@")[0]);
    }
  });

  it("steps a tier down where the slot has measured harder than the learner", () => {
    const slot = slotsFor("balance_bay")[0];
    let elo = initElo();
    for (let i = 0; i < 6; i++) elo = updateElo(elo, `endless:${slot.slotKey}:t5:x${i}`, false);
    const only = { ...ladderAt("balance_bay", 5), recentSlots: slotsFor("balance_bay").filter((s) => s !== slot).map((s) => s.slotKey) };
    const item = generateEndlessActivity(only, elo, lcg(1));
    expect(parseEndlessId(item!.id)?.slotKey).toBe(slot.slotKey);
    expect(parseEndlessId(item!.id)?.tier).toBe(4);
  });
});
