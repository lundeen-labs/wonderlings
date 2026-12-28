// Toucan Treetops plays: Palette hosts pattern strips and sort bins in her own words and on her own board, every
// piece told apart by its shape as well as its colour, and every new item tagged with its place.
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import type { Activity, TreetopPiece } from "../core/types";
import { CONTENT, validateContent } from "../content/index";
import { SKILL_DAG } from "../mastery/dag";
import { CHARTED_SKILLS } from "../story/skills";
import { landById, openPlaceById } from "../story/lands";
import { boardThemeFor, guideFor, placeGuide } from "./guides";
import { pieceLabel, praiseFor, skinFor, storyFor } from "./story";
import { hintsFor } from "../content/hintLibrary";
import { PieceMark, PieceShape, PIECE_COLOUR } from "./treetops";
import { TREETOP_PIECES } from "../core/treetops";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

const treetops = CONTENT.filter((a) => a.place === "toucan_treetops");
const SKILLS = ["number_sense.match", "patterns.repeat", "patterns.extend_create", "patterns.growing", "data.sort_classify"];
const find = (id: string): Activity => {
  const item = CONTENT.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item;
};

describe("Toucan Treetops is open", () => {
  it("is a live place of the Jungle, hosted by Palette, with its five skills in the engine's graph", () => {
    const found = openPlaceById("toucan_treetops");
    expect(found?.land.id).toBe("jungle");
    expect(found?.place.charted).toBeUndefined();
    expect(found?.place.skills).toEqual(SKILLS);
    for (const id of SKILLS) {
      expect(SKILL_DAG[id], id).toBeDefined();
      expect(CHARTED_SKILLS.some((s) => s.id === id), id).toBe(false); // moved, not copied
      for (const pre of SKILL_DAG[id].prerequisites) expect(SKILL_DAG[pre], `${id} needs ${pre}`).toBeDefined(); // on live skills
      expect(SKILL_DAG[id].gateway, id).toBeUndefined(); // the warm-up still probes the Jungle's own gateways only
    }
    expect(SKILL_DAG["patterns.growing"].prerequisites).toContain("number_sense.count");
    for (const id of ["jaguar_rocks", "hammock_hollow"]) expect(landById("jungle")?.places.find((p) => p.id === id)?.charted, id).toBeUndefined(); // its neighbours play too, on their own boards
  });

  it("has items for every skill, every one tagged with its place and only these two kinds", () => {
    for (const id of SKILLS) expect(treetops.filter((a) => a.skills.includes(id)).length, id).toBeGreaterThanOrEqual(24);
    expect(new Set(treetops.map((a) => a.type))).toEqual(new Set(["pattern_strip", "sort_bins"]));
    expect(CONTENT.filter((a) => a.type === "pattern_strip" || a.type === "sort_bins").every((a) => a.place === "toucan_treetops")).toBe(true); // the Godot export (Jungle regions only) skips them
    for (const item of treetops) expect(item.misconceptionTags).toEqual(PRODUCIBLE_TAGS[item.type]);
  });

  it("is hosted by Palette on her own board, cheering in her own sound", () => {
    for (const item of treetops) {
      expect(guideFor(item), item.id).toBe("palette");
      expect(boardThemeFor(item), item.id).toBe("treetops");
    }
    expect(placeGuide(find("tt:copy:feather-berry"))?.sound).toBe("Kraa!");
    expect(praiseFor(find("tt:unit:feather-feather-berry"), true)).toBe("Kraa! You found the part that repeats: feather, feather, berry!");
    expect(praiseFor(find("tt:sort:mango2-berry3"), false)).toBe("You kept trying! You sorted every piece and counted: 2 mangoes and 3 berries!");
  });

  it("asks in Palette's words at every tier, saying the pattern aloud for a pre-reader", () => {
    const copy = find("tt:copy:feather-berry");
    expect(storyFor(copy).ask).toBe("Kraa! I painted a pattern: feather, berry, feather, berry. Make one just like it in your nests!");
    expect(storyFor(copy, "pictorial").ask).toBe("Kraa! I painted a pattern: triangle, circle, triangle, circle. Make one just like it in the empty spots!");
    expect(storyFor(copy, "abstract").ask).toBe("Kraa! I painted a pattern: A, B, A, B. Make one just like it in the empty spots!");
    expect(storyFor(find("tt:grow:feather-berry:1-2")).ask).toBe("Kraa! My pattern grows! Feather, berry. Feather, berry, berry. What comes next? Fill the 4 nests.");
    expect(storyFor(find("tt:match:berry:4+1")).ask).toBe("Kraa! 4 hungry chicks! Give each chick one berry. Then count: how many berries did you give?");
    expect(storyFor(find("tt:sort:mango1-berry2-flower3"), "abstract").ask).toBe(storyFor(find("tt:sort:mango1-berry2-flower3"), "pictorial").ask); // a sort's abstract tier is its drawing
    for (const item of treetops) expect(storyFor(item).ask, item.id).not.toMatch(/banana|monkey|frog|lily|coconut|shell|otter/i); // nothing from another place
  });

  it("names each piece by what it is at each tier", () => {
    const item = find("tt:copy:feather-berry");
    expect(skinFor(item, "counter")).toBe("tt-feather");
    expect(skinFor(item, "counter", "pictorial")).toBe("tt-feather");
    expect(pieceLabel("berry 2", "counter", "tt-berry")).toBe("berry 2");
  });

  it("gives every hint rung words, and points the narrowed rung at a spot the board has", () => {
    for (const item of treetops) {
      const h = hintsFor(item);
      expect(h.narrowed.highlight, item.id).toEqual({ kind: "pulse-snap", snapId: item.type === "pattern_strip" ? "slot-0" : "bin-0" });
      expect(h.worked.workedExample?.steps.at(-1)).toBe("Now you try.");
    }
  });

  it("refuses a pattern that breaks its own rule, and a sort that cannot be sorted", () => {
    const base = { skills: ["patterns.extend_create"], cpa: "concrete" as const, promptAudio: "a", misconceptionTags: PRODUCIBLE_TAGS.pattern_strip };
    const broken: Activity = { ...base, id: "x", type: "pattern_strip", mode: "extend", unit: ["feather", "berry"], shown: ["feather", "berry", "feather", "berry"], answer: ["berry"] };
    expect(() => validateContent([broken])).toThrow(/does not follow its extend rule/);
    const badGrow: Activity = { ...base, id: "g", type: "pattern_strip", mode: "grow", unit: ["feather", "berry"], shown: ["feather", "berry", "feather", "berry"], answer: ["feather", "berry"] };
    expect(() => validateContent([badGrow])).toThrow(/grow rule/);
    const sort: Activity = { ...base, misconceptionTags: PRODUCIBLE_TAGS.sort_bins, id: "s", type: "sort_bins", mode: "sort", items: ["mango", "leaf"], bins: ["mango", "berry"] };
    expect(() => validateContent([sort])).toThrow(/cannot be sorted/);
  });
});

describe("the treetops pieces", () => {
  it("each has its own colour AND its own shape, on both tiers (colour is never alone)", () => {
    expect(new Set(Object.values(PIECE_COLOUR)).size).toBe(TREETOP_PIECES.length);
    const shapes = new Set<string>();
    const marks = new Set<string>();
    for (const piece of TREETOP_PIECES as TreetopPiece[]) {
      const story = render(<svg aria-hidden="true"><PieceShape piece={piece} /></svg>);
      shapes.add(story.container.querySelector("g")?.innerHTML.replace(/fill="[^"]*"/g, "") ?? ""); // the drawing with its colours taken away
      story.unmount();
      const mark = render(<svg aria-hidden="true"><PieceMark piece={piece} /></svg>);
      marks.add(mark.container.querySelector("[data-mark]")?.getAttribute("data-mark") ?? "");
      mark.unmount();
    }
    expect(shapes.size).toBe(TREETOP_PIECES.length); // no two pieces differ only by colour
    expect([...marks].sort()).toEqual(["circle", "diamond", "square", "star", "triangle"]); // five plain marks, five shapes
  });
});
