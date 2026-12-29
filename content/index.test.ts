import { describe, it, expect } from "vitest";
import { CONTENT, validateContent, assertHintCoverage } from "./index";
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
        misconceptionTags: ["equality.operator-on-equals", "equality.off-by-one", "equality.false-judgment"],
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
