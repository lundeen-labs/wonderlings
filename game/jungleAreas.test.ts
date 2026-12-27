// Jaguar Rocks and Hammock Hollow play: Sage's quick looks and Zen's number bonds, each item in its place, hosted
// and voiced by its own guide, with jungle pieces and numbers, never a timer, and hints that teach the groups.
import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { SKILL_DAG } from "../mastery/dag";
import { WARMUP_ITEMS } from "../placement/placement";
import { buildStoryExport } from "../scripts/godot-data";
import { boardThemeFor, guideFor } from "./guides";
import { numberLookFor } from "./padArt";
import { lookLayout } from "./rocksArt";
import { praiseFor, skinFor, storyFor } from "./story";
import { restingSpots, BOND_SPOTS, BOND_PIECE_R } from "../scenes/numberBondScene";

const hollow = CONTENT.filter((a) => a.place === "hammock_hollow");
const rocks = CONTENT.filter((a) => a.place === "jaguar_rocks");
const find = (id: string): Activity => {
  const item = CONTENT.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item;
};

describe("Hammock Hollow and Jaguar Rocks", () => {
  it("carry items for every skill they teach, each skill in the engine's graph", () => {
    for (const skill of ["operations.join_separate_10", "operations.story_problems_10", "operations.number_bonds_10", "fluency.within_5"]) {
      expect(SKILL_DAG[skill], skill).toBeDefined();
      expect(hollow.filter((a) => a.skills.includes(skill)).length, skill).toBeGreaterThanOrEqual(10);
    }
    expect(SKILL_DAG["number_sense.subitize"]).toBeDefined();
    expect(rocks.length).toBeGreaterThanOrEqual(40);
    expect(new Set(hollow.map((a) => a.type))).toEqual(new Set(["number_bond", "fact_recall"]));
    expect(new Set(rocks.map((a) => a.type))).toEqual(new Set(["quick_look"]));
  });

  it("are hosted by Zen and Sage, on their own boards, with coconuts and stone numbers", () => {
    for (const item of hollow) expect(guideFor(item), item.id).toBe("zen");
    for (const item of rocks) expect(guideFor(item), item.id).toBe("sage");
    const split = find("hollow:split:7-3");
    expect(boardThemeFor(split)).toBe("hammock");
    expect(skinFor(split, "counter")).toBe("coconut");
    expect(skinFor(split, "counter", "pictorial")).toBe("dot"); // the drawing keeps plain marks
    expect(boardThemeFor(find("rocks:dice:5"))).toBe("rocks");
    expect(numberLookFor(find("hollow:fact:2+3"))).toBe("coconut");
    expect(numberLookFor(find("rocks:dice:5"))).toBe("stone");
  });

  it("speak in Zen's and Sage's words and cheer in their sounds, naming the parts and the groups", () => {
    expect(storyFor(find("hollow:join:3-2")).ask).toBe("Mmm, slowly. 3 coconuts in this nest, 2 in that nest. They all drop into my hammock. How many in all?");
    expect(storyFor(find("hollow:roll:7-3")).ask).toBe("Mmm, slowly. I had 7 coconuts in my hammock. 3 rolled out into a nest. How many stayed? Fill the empty nest.");
    expect(storyFor(find("hollow:brings:4-3")).ask).toBe("Mmm, slowly. I had 4 coconuts. Beaker brought me some more. Now I have 7. How many did Beaker bring? Fill the empty nest.");
    expect(storyFor(find("hollow:shares:8-5")).ask).toBe("Mmm, slowly. I had 8 coconuts. I shared some with Rhythm. Now I have 5. How many did I share? Fill the empty nest.");
    expect(storyFor(find("hollow:split:7-3")).ask).toBe("Mmm, slowly. 7 coconuts in all, in two nests. 3 are in this nest. How many go in the other nest?");
    expect(praiseFor(find("hollow:split:7-3"), true)).toBe("Mmm, slowly. 3 and 4 make 7. You found the missing part!");
    expect(praiseFor(find("hollow:join:3-2"), false)).toBe("You kept trying! 3 and 2 make 5!");
    expect(storyFor(find("rocks:dice:5")).ask).toBe("Mrrr. One quick look! How many spots are on my rock? Tap the number.");
    expect(storyFor(find("rocks:dice:5"), "pictorial").ask).toBe("Mrrr. One quick look! How many dots do you see? Tap the number.");
    expect(praiseFor(find("rocks:dice:5"), true)).toBe("Mrrr. You saw 4 and 1. That makes 5!");
    expect(praiseFor(find("rocks:scatter:3"), true)).toBe("Mrrr. You saw 3 at one look!");
  });

  it("never asks a child to beat a clock: no timer, flash or hide in any quick-look line", () => {
    for (const item of rocks) {
      const words = [storyFor(item).ask, praiseFor(item, true), ...Object.values(hintsFor(item)).map((h) => h.speech)].join(" ");
      expect(words, item.id).not.toMatch(/quick(ly)?,? before|for a moment|disappear|hide|hidden|flash|timer|seconds|hurry|fast/i);
    }
  });

  it("lays every quick look out with one thing per count, in the groups the hint names", () => {
    for (const item of rocks) {
      if (item.type !== "quick_look") continue;
      const things = lookLayout(item);
      expect(things, item.id).toHaveLength(item.count);
      item.groups.forEach((g, i) => expect(things.filter((t) => t.group === i), `${item.id} group ${i}`).toHaveLength(g));
      for (const t of things) {
        expect(t.x, item.id).toBeGreaterThan(0);
        expect(t.x, item.id).toBeLessThan(360);
        expect(t.y, item.id).toBeGreaterThan(0);
        expect(t.y, item.id).toBeLessThan(220);
      }
    }
    const arrangements = new Set(rocks.map((a) => (a.type === "quick_look" ? a.arrangement : "")));
    expect(arrangements).toEqual(new Set(["dice", "scatter", "ten_frame", "fingers", "domino"])); // varied arrangements
    const fives = rocks.filter((a) => a.type === "quick_look" && a.count === 5);
    expect(new Set(fives.map((a) => (a.type === "quick_look" ? `${a.arrangement}:${a.groups.join("+")}` : ""))).size).toBeGreaterThanOrEqual(4); // one count, many looks
  });

  it("teaches the groups in the hints without saying the answer before the worked example", () => {
    const five = find("rocks:dice:5");
    const hints = hintsFor(five);
    expect(hints.narrowed.highlight).toEqual({ kind: "pulse-snap", snapId: "quicklook-groups" });
    expect(hints.worked.speech).toContain("4 and 1 make 5");
    for (const item of [...rocks, ...hollow.filter((a) => a.type === "number_bond")]) {
      const key = item.type === "quick_look" ? item.count : item.type === "number_bond" ? (item.missing === "whole" ? item.whole : item.parts[1]) : -1;
      const early = [hintsFor(item).nudge, hintsFor(item).strategy, hintsFor(item).narrowed].map((h) => `${h.speech} ${h.caption}`).join(" ");
      if (item.type === "number_bond" && item.missing === "part" && item.whole === key) continue; // a zero part cannot be avoided
      if (item.type === "number_bond" && item.missing === "part") {
        expect(early, item.id).not.toMatch(new RegExp(`other part is ${key}\\b`));
      } else {
        expect(early, item.id).not.toMatch(new RegExp(`(make|is|are|tap) ${key}\\b`));
      }
    }
  });

  it("rests a known circle's coconuts inside its own footprint", () => {
    for (const spot of ["whole", "left", "right"] as const) {
      const box = BOND_SPOTS[spot];
      for (const p of restingSpots(10, spot, BOND_PIECE_R)) {
        expect(p.x - BOND_PIECE_R).toBeGreaterThanOrEqual(box.x - box.w / 2);
        expect(p.x + BOND_PIECE_R).toBeLessThanOrEqual(box.x + box.w / 2);
        expect(p.y + BOND_PIECE_R).toBeLessThanOrEqual(box.y + box.h / 2);
      }
    }
  });

  it("keep the warm-up on the Jungle's first gateways and the Godot export on the original Jungle", () => {
    const warmup = Object.values(WARMUP_ITEMS).flat();
    for (const item of [...hollow, ...rocks]) expect(warmup).not.toContain(item.id);
    const exported = new Set(buildStoryExport().activities.map((a) => a.activity_id));
    for (const item of [...hollow, ...rocks]) expect(exported.has(item.id), item.id).toBe(false);
  });
});
