import { describe, it, expect } from "vitest";
import { CONTENT, WAITING_CONTENT, isLiveItem, validateContent, assertHintCoverage } from "./index";
import { balanceKey, exprValue } from "../content/balance";
import { placeOf } from "../game/guides";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { hintsFor } from "./hintLibrary";

describe("content registry", () => {
  it("is non-empty", () => {
    expect(CONTENT.length).toBeGreaterThan(0);
  });

  it("passes schema + uniqueness validation", () => {
    expect(() => validateContent(CONTENT)).not.toThrow();
  });

  it("validateContent throws on a duplicate id", () => {
    const dup = [CONTENT[0], CONTENT[0]];
    expect(() => validateContent(dup)).toThrow(/Duplicate/);
  });

  it("validateContent throws on a schema-invalid item", () => {
    const bad = [{ id: "x", type: "make_ten", addend: 999, skills: ["s"], cpa: "concrete", promptAudio: "a" }] as never;
    expect(() => validateContent(bad)).toThrow();
  });

  it("validateContent throws on an unbalanced balance_equation", () => {
    const bad = [
      {
        id: "balance:bad",
        type: "balance_equation",
        left: { left: 3, op: "+", right: 4 },
        right: 99,
        missing: "right",
        skills: ["equality.relation"],
        cpa: "pictorial",
        promptAudio: "balance.bad",
      },
    ] as never;
    expect(() => validateContent(bad)).toThrow(/balance/i);
  });

  it("validateContent accepts a balanced balance_equation", () => {
    const good = [
      {
        id: "balance:ok",
        type: "balance_equation",
        left: { left: 3, op: "+", right: 4 },
        right: 7,
        missing: "right",
        skills: ["equality.relation"],
        cpa: "pictorial",
        promptAudio: "balance.ok",
        misconceptionTags: ["equality.operator-on-equals", "equality.added-all", "equality.off-by-one", "equality.missed-unequal"],
      },
    ] as never;
    expect(() => validateContent(good)).not.toThrow();
  });

  it("the real CONTENT passes the full invariant suite (misconception closure + hint coverage)", () => {
    expect(() => validateContent(CONTENT)).not.toThrow();
    // Every item carries a non-empty misconceptionTags array.
    for (const item of CONTENT) {
      expect(item.misconceptionTags).toBeDefined();
      expect(item.misconceptionTags!.length).toBeGreaterThan(0);
    }
  });

  it("throws when a misconceptionTag has no CORRECTIONS entry", () => {
    const bad = [
      {
        id: "ten_frame_build:99",
        type: "ten_frame_build",
        target: 5,
        frames: 1,
        skills: ["number_sense.count"],
        cpa: "concrete",
        promptAudio: "build.5",
        // a tag with no correction mapping
        misconceptionTags: ["tenframe.off-by-one", "tenframe.frame-confusion", "tenframe.nonexistent"],
      },
    ] as never;
    expect(() => validateContent(bad)).toThrow(/correction|CORRECTIONS|tenframe\.nonexistent/i);
  });

  it("throws when an item omits a producible tag (diagnoser could emit an undeclared tag)", () => {
    const bad = [
      {
        id: "ten_frame_build:98",
        type: "ten_frame_build",
        target: 5,
        frames: 1,
        skills: ["number_sense.count"],
        cpa: "concrete",
        promptAudio: "build.5",
        // missing "tenframe.frame-confusion" from the producible set
        misconceptionTags: ["tenframe.off-by-one"],
      },
    ] as never;
    expect(() => validateContent(bad)).toThrow(/producible|missing|tenframe\.frame-confusion/i);
  });

  it("every real CONTENT item resolves all four hint rungs with non-empty speech + caption", () => {
    // Direct positive coverage of the hint-coverage invariant over real content.
    for (const item of CONTENT) {
      const hints = hintsFor(item);
      for (const rung of ["nudge", "strategy", "narrowed", "worked"] as const) {
        expect(hints[rung].speech.trim().length).toBeGreaterThan(0);
        expect(hints[rung].caption.trim().length).toBeGreaterThan(0);
      }
      expect(() => assertHintCoverage(hints, item.id)).not.toThrow();
    }
  });

  it("assertHintCoverage throws when a rung has empty speech", () => {
    const hints = hintsFor(CONTENT[0]);
    const broken = { ...hints, strategy: { ...hints.strategy, speech: "" } };
    expect(() => assertHintCoverage(broken, "broken")).toThrow(/hint coverage/i);
  });

  it("assertHintCoverage throws when a rung has whitespace-only caption", () => {
    const hints = hintsFor(CONTENT[0]);
    const broken = { ...hints, worked: { ...hints.worked, caption: "   " } };
    expect(() => assertHintCoverage(broken, "broken")).toThrow(/hint coverage/i);
  });
});

// Each idea lives in exactly one place (docs/curriculum/land-alignment.md, 2026-12-10).
describe("one idea, one place", () => {
  const poolOf = (regionId: string) => {
    const skills = new Set(REGIONS.find((r) => r.id === regionId)?.skills ?? []);
    return CONTENT.filter((item) => item.skills.some((s) => skills.has(s)));
  };

  it("serves no item tagged with a skill of an unopened land or place", () => {
    const live = new Set(REGIONS.flatMap((r) => r.skills));
    for (const item of CONTENT.filter((i) => i.place === undefined)) { // a placed item plays at its own place
      expect(isLiveItem(item), item.id).toBe(true);
      for (const skill of item.skills) {
        expect(skill in SKILL_DAG, `${item.id}: ${skill}`).toBe(true);
        expect(live.has(skill), `${item.id}: ${skill} is taught at an open Jungle place`).toBe(true);
      }
      const home = placeOf(item);
      expect(home.land, item.id).toBe("jungle");
      expect(REGIONS.map((r) => r.id), item.id).toContain(home.place);
    }
  });

  it("serves main's old subtraction facts at Kelp Forest, under their ids", () => {
    const facts = CONTENT.filter((item) => /^fact:\d+-\d+$/.test(item.id));
    expect(facts).toHaveLength(176);
    for (const item of facts) {
      expect(item.place, item.id).toBe("kelp_forest");
      expect(item.skills, item.id).toEqual(["subtraction.within_20"]);
    }
  });

  it("keeps the moved hops waiting for a number line of their own place, out of the session", () => {
    const waitingSkills = new Set(WAITING_CONTENT.flatMap((item) => item.skills));
    expect([...waitingSkills].sort()).toEqual(["operations.join_separate_10"]);
    expect(WAITING_CONTENT.filter((item) => item.skills.includes("operations.join_separate_10"))).toHaveLength(38);
    const live = new Set(CONTENT.map((item) => item.id));
    for (const item of WAITING_CONTENT) {
      expect(live.has(item.id), item.id).toBe(false);
      expect(isLiveItem(item), item.id).toBe(false);
    }
  });

  it("Lily Pond serves addition facts only", () => {
    const facts = poolOf("fact_forest").filter((item) => item.type === "fact_recall");
    expect(facts).toHaveLength(121);
    for (const item of facts) if (item.type === "fact_recall") expect(item.fact[1], item.id).toBe("+");
  });

  it("Seesaw River serves no plain a + b = ?, and has true-or-false and both-sides equations", () => {
    const pool = poolOf("balance_bay").filter((item) => item.type === "balance_equation");
    const plainSum = pool.filter(
      (item) => item.type === "balance_equation" && item.missing !== "neither" && item.unknown === undefined,
    );
    expect(plainSum.map((item) => item.id)).toEqual([]);
    const judge = pool.filter((item) => item.type === "balance_equation" && item.missing === "neither");
    expect(judge).toHaveLength(31);
    expect(judge.some((item) => item.type === "balance_equation" && exprValue(item.left) === exprValue(item.right))).toBe(true); // some true
    expect(judge.some((item) => item.type === "balance_equation" && exprValue(item.left) !== exprValue(item.right))).toBe(true); // some false
    const bothSides = pool.filter(
      (item) =>
        item.type === "balance_equation" &&
        item.missing !== "neither" &&
        typeof item.left !== "number" &&
        typeof item.right !== "number",
    );
    expect(bothSides).toHaveLength(16);
    expect(pool.map((item) => item.id)).toContain("balance:tf:7=8-1"); // "7 = 8 - 1"
    expect(pool.map((item) => item.id)).toContain("balance:tf:5+2=2+5"); // "5 + 2 = 2 + 5"
    expect(pool.map((item) => item.id)).toContain("balance:tf:4+1=3+3"); // "4 + 1 = 3 + 3" is false
    expect(pool.map((item) => item.id)).toContain("balance:tf:5+2=2+6"); // "5 + 2 = 2 + 6": the turn-around's false look-alike
    expect(pool.map((item) => item.id)).toContain("balance:4+3=?+5"); // "4 + 3 = ? + 5"
    // The gateway, equality.relation, is true-or-false only; every box is equality.unknown_position.
    for (const item of pool) {
      if (item.type !== "balance_equation") continue;
      expect(item.skills, item.id).toEqual([item.missing === "neither" ? "equality.relation" : "equality.unknown_position"]);
    }
    // The box beside a known number on both sides is never the same "one less than the first number".
    const boxes = new Set(bothSides.map((item) => (item.type === "balance_equation" ? balanceKey(item) : -1)));
    expect(boxes.size).toBeGreaterThan(3);
  });

  it("Banana Grove serves only hops from 0 and hops of exactly one", () => {
    const hops = poolOf("number_meadow").filter((item) => item.type === "number_line_jump");
    expect(hops).toHaveLength(29); // 10 counting hops from 0, one more from 1-9, one less from 10-1
    for (const item of hops) {
      if (item.type !== "number_line_jump") continue;
      expect(item.start === 0 || Math.abs(item.target - item.start) === 1, item.id).toBe(true);
      expect(item.skills, item.id).toEqual([item.start === 0 ? "number_sense.count" : "number_sense.one_more_less"]);
    }
  });
});
