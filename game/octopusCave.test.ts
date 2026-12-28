// Octopus Cave opens: Inky's pearl path to 120 (`number_path`) plays counting on and back across the
// decades and 100 (1.NBT.1) and ten more, ten less (1.NBT.5), in Inky's words, graded and diagnosed by
// the engine like every other kind.
import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { SKILL_DAG } from "../mastery/dag";
import { gradeAnswer } from "../player/kernel";
import { CHARTED_SKILLS } from "../story/skills";
import { openPlaceById } from "../story/lands";
import { asNumberPath, stringOf, windowNumbers } from "../manipulatives/numberPathLayout";
import { abstractSentence, sentenceText } from "../manipulatives/abstractSentence";
import { boardThemeFor, guideFor } from "./guides";
import { praiseFor, storyFor } from "./story";

const cave = CONTENT.filter((a): a is Extract<Activity, { type: "number_path" }> => a.type === "number_path");
const find = (id: string) => {
  const item = cave.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item;
};
const at = (a: Activity, value: number) => gradeAnswer(a, { kind: "position", value });

describe("Octopus Cave's items", () => {
  it("are open, live in Octopus Cave only, and carry both skills, now in the engine's graph", () => {
    expect(openPlaceById("octopus_cave")?.place.guide.cast).toBe("inky");
    expect(cave.length).toBeGreaterThan(100);
    for (const a of cave) expect(a.place, a.id).toBe("octopus_cave");
    for (const skill of ["number_sense.count_120", "place_value.ten_more_less"]) {
      expect(SKILL_DAG[skill], skill).toBeDefined();
      expect(CHARTED_SKILLS.some((s) => s.id === skill), skill).toBe(false); // moved, not copied
      for (const pre of SKILL_DAG[skill].prerequisites) expect(SKILL_DAG[pre], `${skill} needs ${pre}`).toBeDefined();
      expect(cave.filter((a) => a.skills.includes(skill)).length, skill).toBeGreaterThan(40);
    }
  });

  it("count across every string end and across 100, and find ten more and ten less across 100", () => {
    const counts = cave.filter((a) => a.step === 1);
    const crossings = new Set(counts.filter((a) => stringOf(a.start) !== stringOf(a.target)).map((a) => Math.max(stringOf(a.start), stringOf(a.target))));
    expect([...crossings].sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // every string from 11-20 to 111-120 is entered
    expect(counts.some((a) => a.start < 100 && a.target > 100)).toBe(true); // on across 100
    expect(counts.some((a) => a.start > 100 && a.target < 100)).toBe(true); // back across 100
    for (const a of counts) expect(Math.abs(a.target - a.start), a.id).toBeLessThanOrEqual(5);
    const tens = cave.filter((a) => a.step === 10);
    for (const a of tens) expect(Math.abs(a.target - a.start), a.id).toBe(10);
    expect(tens.some((a) => a.start < 100 && a.target > 100)).toBe(true);
    expect(tens.some((a) => a.target < a.start)).toBe(true);
    for (const a of cave) {
      expect(a.start).toBeGreaterThanOrEqual(1);
      expect(Math.max(a.start, a.target)).toBeLessThanOrEqual(120);
    }
  });

  it("show a window of three strings holding the start and the target; ten more or less keeps both ways open", () => {
    for (const a of cave) {
      const shown = windowNumbers(asNumberPath(a));
      expect(shown, a.id).toHaveLength(30);
      expect(shown, a.id).toContain(a.start);
      expect(shown, a.id).toContain(a.target);
    }
    const mid = asNumberPath(find("reef:octopus_cave:tens:46-56"));
    expect(windowNumbers(mid)).toContain(36); // ten less is on screen too, so the way is the child's to find
    expect(asNumberPath(find("reef:octopus_cave:count:98-102")).firstString).toBe(9); // 91-120: the strings it crosses
  });

  it("are hosted by Inky on his pearl board", () => {
    for (const a of cave) {
      expect(guideFor(a)).toBe("inky");
      expect(boardThemeFor(a)).toBe("pearls");
    }
  });
});

describe("Octopus Cave's grading and diagnosis", () => {
  it("grades the pearl Inky ends on", () => {
    const a = find("reef:octopus_cave:count:98-102");
    expect(at(a, 102)).toEqual({ correct: true });
    expect(at(a, 98).misconceptionTag).toBe("pearlpath.didnt-move");
    expect(at(a, 101).misconceptionTag).toBe("pearlpath.off-by-one");
    expect(at(a, 94).misconceptionTag).toBe("pearlpath.wrong-direction");
    expect(at(a, 112).misconceptionTag).toBe("pearlpath.wrong-string"); // the right ones digit on the wrong string
    const tens = find("reef:octopus_cave:tens:46-56");
    expect(at(tens, 47).misconceptionTag).toBe("pearlpath.one-not-ten"); // one pearl on, not one string down
    expect(at(tens, 36).misconceptionTag).toBe("pearlpath.wrong-direction"); // ten less, not ten more
  });
});

describe("Octopus Cave's words", () => {
  it("speak in Inky's sound and name the moves", () => {
    expect(storyFor(find("reef:octopus_cave:count:38-41")).ask).toBe("Wiggle, wiggle! I'm on pearl 38. Count on 3 pearls with me. Where do I stop?");
    expect(storyFor(find("reef:octopus_cave:tens:46-56")).ask).toBe("Wiggle, wiggle! I'm on pearl 46. Swim me to the pearl that is 10 more!");
    expect(storyFor(find("reef:octopus_cave:count:41-38"), "pictorial").ask).toBe("Wiggle, wiggle! I'm on pearl 41. Count back 3 pearls with me. Where do I stop?");
    expect(praiseFor(find("reef:octopus_cave:count:38-41"), true)).toBe("Wiggle, wiggle! You counted on from 38 to 41, pearl by pearl!");
    expect(praiseFor(find("reef:octopus_cave:tens:46-36"), false)).toBe("You kept trying! 36 is 10 less than 46: one whole string up!");
    expect(sentenceText(abstractSentence(find("reef:octopus_cave:tens:96-106")))).toBe("96 + 10 = ?");
    expect(praiseFor(find("reef:octopus_cave:tens:96-106"), true, "abstract")).toBe("Wiggle, wiggle! You found the missing number: 96 + 10 = 106!");
    for (const a of cave) expect(storyFor(a).ask, a.id).not.toMatch(/banana|monkey|frog|lily|Ribbit|coconut/i); // nothing from the Jungle
  });

  it("keep the answer out of every hint rung but the worked one", () => {
    for (const a of cave) {
      const h = hintsFor(a);
      for (const rung of ["nudge", "strategy"] as const) {
        expect(`${h[rung].speech} ${h[rung].caption}`, `${a.id} ${rung}`).not.toMatch(new RegExp(`\\b${a.target}\\b`));
      }
      expect(h.worked.speech).toContain(String(a.target));
    }
  });
});
