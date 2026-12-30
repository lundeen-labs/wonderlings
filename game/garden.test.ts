// Coral Garden plays its two new kinds in Clementine's garden: story problems on the bar model
// (bar_model, all three CCSS 1.OA.1 situations of joining and leaving) and three schools to add
// (add_three, make ten first). The numbers agree everywhere: grading, diagnosis, hints, copy and boards.
import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { SKILL_DAG } from "../mastery/dag";
import { CHARTED_SKILLS } from "../story/skills";
import { openPlaceById } from "../story/lands";
import { gradeAnswer } from "../player/kernel";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { addThreeTotal, barKey, barUnknownSlot, tenPair, type BarModel } from "../core/garden";
import { abstractSentence, correctEntry, sentenceText } from "../manipulatives/abstractSentence";
import { buildBarModelScene } from "../scenes/barModelScene";
import { buildAddThreeScene } from "../scenes/addThreeScene";
import { boardThemeFor, guideFor } from "./guides";
import { praiseFor, skinFor, storyFor } from "./story";
import { gardenFishSkin } from "./gardenStory";

const garden = CONTENT.filter((a) => a.place === "coral_garden");
const find = (id: string): Activity => {
  const item = CONTENT.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item;
};
const bar = (parts: [number, number], action: "join" | "leave", unknown: "result" | "change" | "start"): BarModel => ({
  id: "t",
  type: "bar_model",
  parts,
  action,
  unknown,
  skills: ["operations.story_problems_20"],
  cpa: "concrete",
  promptAudio: "t",
});

describe("Coral Garden's items", () => {
  it("open Clementine's place: strictly bar_model only, all three skills live and out of the charted list", () => {
    expect(openPlaceById("coral_garden")?.place.guide.cast).toBe("clementine");
    for (const skill of ["operations.story_problems_20", "operations.add_three", "operations.properties"]) {
      expect(SKILL_DAG[skill], skill).toBeDefined();
      expect(CHARTED_SKILLS.some((s) => s.id === skill), skill).toBe(false);
      for (const pre of SKILL_DAG[skill].prerequisites) expect(SKILL_DAG[pre], pre).toBeDefined(); // prerequisites are live skills
      expect(garden.filter((a) => a.skills.includes(skill)).length, skill).toBeGreaterThanOrEqual(8);
    }
    expect(new Set(garden.map((a) => a.type))).toEqual(new Set(["bar_model"])); // 1-animal = 1-activity-type (add_three moved to Sky Isles balloon_port)
    expect(garden.filter((a) => a.type === "bar_model").length).toBeGreaterThanOrEqual(236);
    expect(CONTENT.filter((a) => a.type === "add_three" && a.place === "balloon_port").length).toBeGreaterThan(0);
  });

  it("tell all three situations of joining, leaving, and compare bar models within 20", () => {
    const kinds = new Set(garden.flatMap((a) => (a.type === "bar_model" ? [`${a.action}-${a.unknown}`] : [])));
    expect(kinds).toEqual(
      new Set([
        "join-result",
        "join-change",
        "join-start",
        "join-larger",
        "leave-result",
        "leave-change",
        "leave-start",
        "leave-difference",
        "leave-smaller",
      ]),
    );
    const wholes = garden.flatMap((a) => (a.type === "bar_model" ? [a.parts[0] + a.parts[1]] : []));
    expect(Math.max(...wholes)).toBeGreaterThanOrEqual(20); // compare variants reach 12+9=21 while standard join/leave stay <= 20
  });

  it("make the ten-first items need a turn-around: the pair that makes ten sits at the two ends", () => {
    for (const a of garden) {
      if (a.type !== "add_three" || !a.skills.includes("operations.properties")) continue;
      expect(tenPair(a.addends), a.id).toEqual([0, 2]);
    }
    for (const a of garden) if (a.type === "add_three" && a.skills.includes("operations.add_three")) expect(tenPair(a.addends), a.id).toBeNull();
  });
});

describe("the bar model's numbers", () => {
  it("find the unknown of each situation", () => {
    expect(barKey(bar([5, 3], "join", "result"))).toBe(8); // 5 + 3 = ?
    expect(barKey(bar([5, 3], "join", "change"))).toBe(3); // 5 + ? = 8
    expect(barKey(bar([5, 3], "join", "start"))).toBe(5); // ? + 3 = 8
    expect(barKey(bar([5, 3], "leave", "result"))).toBe(5); // 8 - 3 = ?
    expect(barKey(bar([5, 3], "leave", "change"))).toBe(3); // 8 - ? = 5
    expect(barKey(bar([5, 3], "leave", "start"))).toBe(8); // ? - 3 = 5
    expect(barUnknownSlot(bar([5, 3], "leave", "start"))).toBe("whole");
  });

  it("write each situation as its own number sentence on the pad", () => {
    expect(sentenceText(abstractSentence(bar([5, 3], "join", "change")))).toBe("5 + ? = 8");
    expect(sentenceText(abstractSentence(bar([5, 3], "join", "start")))).toBe("? + 3 = 8");
    expect(sentenceText(abstractSentence(bar([5, 3], "leave", "result")))).toBe("8 − 3 = ?");
    expect(sentenceText(abstractSentence(bar([5, 3], "leave", "start")))).toBe("? − 3 = 5");
    expect(sentenceText(abstractSentence(find("garden:three:7-5-3")))).toBe("7 + 5 + 3 = ?");
    for (const a of garden) expect(gradeAnswer(a, { kind: "count", value: correctEntry(a) }).correct, a.id).toBe(true);
  });

  it("grade the key and name the slip of a wrong answer", () => {
    const change = bar([5, 3], "join", "change"); // 5 + ? = 8
    expect(gradeAnswer(change, { kind: "count", value: 3 })).toEqual({ correct: true });
    expect(gradeAnswer(change, { kind: "count", value: 13 }).misconceptionTag).toBe("barmodel.added-the-numbers"); // 5 + 8
    expect(gradeAnswer(change, { kind: "count", value: 8 }).misconceptionTag).toBe("barmodel.gave-the-whole");
    expect(gradeAnswer(change, { kind: "count", value: 4 }).misconceptionTag).toBe("barmodel.off-by-one");
    const whole = bar([5, 3], "join", "result");
    expect(gradeAnswer(whole, { kind: "count", value: 5 }).misconceptionTag).toBe("barmodel.one-part-only");
    const three = find("garden:three:7-5-3");
    expect(gradeAnswer(three, { kind: "count", value: 15 })).toEqual({ correct: true });
    expect(gradeAnswer(three, { kind: "count", value: 10 }).misconceptionTag).toBe("addthree.missed-a-school"); // 7 + 3
    expect(gradeAnswer(three, { kind: "count", value: 14 }).misconceptionTag).toBe("addthree.off-by-one");
    for (const tag of ["barmodel.one-part-only", "barmodel.added-the-numbers", "barmodel.gave-the-whole", "barmodel.off-by-one", "addthree.missed-a-school", "addthree.off-by-one"]) {
      expect(CORRECTIONS[tag]?.speech, tag).toBeTruthy();
    }
  });

  it("hint up the ladder without saying the answer before the worked example", () => {
    for (const a of garden) {
      const key = String(a.type === "bar_model" ? barKey(a) : a.type === "add_three" ? addThreeTotal(a) : 0);
      const ladder = hintsFor(a);
      for (const step of ["nudge", "strategy"] as const) {
        expect(ladder[step].caption.split(/[^0-9]+/).includes(key) && !shown(a).includes(key), `${a.id} ${step}`).toBe(false);
      }
      expect(ladder.worked.caption, a.id).toContain(key);
    }
    expect(hintsFor(find("garden:three:7-5-3")).narrowed.caption).toBe("7 + 3 = 10. Fill the glowing ten first.");
  });
});

/** The numbers a garden item already shows on its board (a hint may repeat these). */
function shown(a: Activity): string[] {
  if (a.type === "add_three") return a.addends.map(String);
  if (a.type !== "bar_model") return [];
  const slot = barUnknownSlot(a);
  return [slot === "whole" ? "" : String(a.parts[0] + a.parts[1]), slot === 0 ? "" : String(a.parts[0]), slot === 1 ? "" : String(a.parts[1])];
}

describe("Clementine's garden", () => {
  it("hosts every item, on the garden board, with fish that differ by school", () => {
    for (const item of garden) expect(guideFor(item)).toBe("clementine");
    for (const item of garden) expect(boardThemeFor(item)).toBe("garden");
    const scene = buildAddThreeScene(find("garden:three:7-5-3"), "concrete");
    const skins = new Set([...scene.entities.values()].map((e) => gardenFishSkin(e, "concrete")));
    expect(skins).toEqual(new Set(["clownfish", "tang", "puffer"])); // three schools, three shapes
    expect(new Set([...scene.entities.values()].map((e) => gardenFishSkin(e, "pictorial")))).toEqual(new Set(["clownfish", "tang", "puffer"]));
    expect(skinFor(find("garden:three:7-5-3"), "counter", "pictorial")).toBe("clownfish");
  });

  it("asks in Clementine's words and praises the work", () => {
    expect(storyFor(find("garden:bar:join-change:5-3")).ask).toBe("Bloop! 5 fish swim in my garden. Some more swim in. Now there are 8. How many joined? Swim them into the empty room!");
    expect(storyFor(find("garden:bar:leave-result:5-3")).ask).toBe("Bloop! 8 fish swim in my garden. 3 swim home. How many stay? Swim them into the empty room!");
    expect(storyFor(find("garden:bar:join-change:5-3"), "pictorial").ask).toBe("Bloop! 5 fish swim in my garden. Some more swim in. Now there are 8. How many joined? Swim them into the empty room!");
    expect(storyFor(find("garden:three:7-5-3")).ask).toBe("Hmmmmm! Three balloon baskets hold 7, 5 and 3 sky lanterns. Put them in the sky frames. How many lanterns in all?");
    expect(praiseFor(find("garden:three:7-5-3"), true)).toBe("Hmmmmm! 7 and 3 made a ten, and ten and 5 is 15!"); // add_three moved to Hummy at Balloon Port (Sky Isles)
    expect(praiseFor(find("garden:bar:join-change:5-3"), false)).toBe("You kept trying! 5 and 3 make 8. You found the missing part!");
    expect(praiseFor(find("garden:bar:leave-result:5-3"), true)).toBe("Bloop! 8 take away 3 is 5. 5 fish stay!");
    for (const item of garden) expect(storyFor(item).ask, item.id).toMatch(/^Bloop!/);
  });

  it("draws the bar with the known schools home and a tray that never gives the answer away", () => {
    const a = find("garden:bar:join-change:5-3");
    const scene = buildBarModelScene(a, "concrete");
    const open = scene.snaps.filter((s) => s.accepts.length > 0);
    expect(open.map((s) => s.id)).toEqual(["bar-part-1"]); // only the unknown room takes fish
    expect(scene.snaps.find((s) => s.id === "bar-part-0")?.occupants).toHaveLength(5); // the first school is home
    const tray = [...scene.entities.values()].filter((e) => e.draggable);
    expect(tray.length).toBeGreaterThan(3); // more fish than the 3 that answer
  });
});
