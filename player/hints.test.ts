import { describe, it, expect } from "vitest";
import { selectHint, ladderStep } from "./hints";
import type { Activity } from "../core/types";

const item: Activity = {
  id: "tf-1",
  skills: ["count-10"],
  cpa: "pictorial",
  promptAudio: "a",
  type: "ten_frame_build",
  target: 7,
  frames: 1,
};

describe("selectHint", () => {
  it("returns the rung matching the requested step", () => {
    expect(selectHint(item, "nudge").step).toBe("nudge");
    expect(selectHint(item, "strategy").step).toBe("strategy");
    expect(selectHint(item, "narrowed").step).toBe("narrowed");
    expect(selectHint(item, "worked").step).toBe("worked");
  });

  it("the worked rung carries a workedExample; lighter rungs do not", () => {
    expect(selectHint(item, "nudge").workedExample).toBeUndefined();
    expect(selectHint(item, "worked").workedExample).toBeDefined();
  });

  it("merges authored hintOverrides when present (forward-compatible seam)", () => {
    // Activity does not declare hintOverrides today; simulate a future item that
    // carries one to prove the merge point wins over generated copy.
    const overridden = {
      ...item,
      hintOverrides: { nudge: { caption: "Custom nudge", speech: "Custom" } },
    } as Activity;
    const h = selectHint(overridden, "nudge");
    expect(h.caption).toBe("Custom nudge");
    expect(h.speech).toBe("Custom");
    expect(h.step).toBe("nudge");
    // a non-overridden step still uses generated copy
    expect(selectHint(overridden, "strategy").caption).not.toBe("Custom nudge");
  });
});

describe("ladderStep (re-exported from lifecycle)", () => {
  it("maps miss count to the right rung", () => {
    expect(ladderStep(1)).toBe("nudge");
    expect(ladderStep(2)).toBe("worked"); // step 3: the second miss works a similar question
    expect(ladderStep(3)).toBe("narrowed");
    expect(ladderStep(7)).toBe("narrowed");
  });

  it("never auto-solves the first miss (spec §8 hard invariant)", () => {
    expect(ladderStep(1)).not.toBe("worked");
  });
});
