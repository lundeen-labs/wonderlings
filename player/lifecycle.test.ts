import { describe, it, expect } from "vitest";
import {
  initialPhase,
  reduceActivity,
  ladderStep,
  type ActivityPhase,
} from "./lifecycle";
import { WORKED_EXAMPLE_THRESHOLD } from "../core/constants";
import type { Grade } from "./kernel";

const RIGHT: Grade = { correct: true };
const WRONG: Grade = { correct: false, misconceptionTag: "off_by_one" };

describe("activity lifecycle", () => {
  it("starts in presenting", () => {
    expect(initialPhase()).toEqual({ name: "presenting" });
  });

  it("happy path: present -> attempt -> celebrate(firstTry) -> advance", () => {
    let phase: ActivityPhase = initialPhase();
    phase = reduceActivity(phase, { type: "PROMPT_DONE" });
    expect(phase).toEqual({ name: "awaitingAttempt", missCount: 0 });

    phase = reduceActivity(phase, { type: "COMMIT", grade: RIGHT });
    expect(phase).toEqual({ name: "celebrating", grade: RIGHT, firstTry: true });

    phase = reduceActivity(phase, { type: "BEAT_DONE" });
    expect(phase).toEqual({ name: "advancing", grade: RIGHT, firstTry: true });
  });

  it("a wrong commit increments missCount and enters hinting at nudge, carrying the tag", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG });
    expect(phase).toEqual({
      name: "hinting",
      step: "nudge",
      misconceptionTag: "off_by_one",
      missCount: 1,
    });
  });

  it("a second wrong commit works a similar question (changed on purpose in step 3) and increments again", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // miss 1 -> nudge
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // miss 2 -> worked (on a near twin)
    expect(phase).toEqual({
      name: "hinting",
      step: "worked",
      misconceptionTag: "off_by_one",
      missCount: 2,
    });
  });

  it("INVARIANT: the first miss never yields a worked example", () => {
    expect(ladderStep(1)).not.toBe("worked");
    expect(ladderStep(1)).toBe("nudge");

    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG });
    expect(phase.name).toBe("hinting");
    if (phase.name === "hinting") expect(phase.step).not.toBe("worked");
  });

  it("ladderStep maps 1->nudge, 2 (the threshold)->worked twin, 3+->narrowed (step 3)", () => {
    expect(WORKED_EXAMPLE_THRESHOLD).toBe(2);
    expect(ladderStep(0)).toBe("nudge");
    expect(ladderStep(1)).toBe("nudge");
    expect(ladderStep(2)).toBe("worked");
    expect(ladderStep(3)).toBe("narrowed");
    expect(ladderStep(8)).toBe("narrowed");
  });

  it("HINT_REQUESTED does not count as a miss", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "HINT_REQUESTED" });
    expect(phase).toEqual({ name: "hinting", step: "nudge", missCount: 0 });
  });

  it("answering correctly after pure help (no miss) still counts firstTry", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "HINT_REQUESTED" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: RIGHT });
    expect(phase).toEqual({ name: "celebrating", grade: RIGHT, firstTry: true });
  });

  it("hinting + RETRY returns to awaitingAttempt with missCount unchanged", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // missCount 1, hinting
    phase = reduceActivity(phase, { type: "RETRY" });
    expect(phase).toEqual({ name: "awaitingAttempt", missCount: 1 });
  });

  it("answering correctly after a wrong answer is not firstTry", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // missCount 1
    phase = reduceActivity(phase, { type: "COMMIT", grade: RIGHT });
    expect(phase).toEqual({ name: "celebrating", grade: RIGHT, firstTry: false });
  });

  it("a wrong commit from hinting escalates the ladder and increments missCount", () => {
    let phase: ActivityPhase = reduceActivity(initialPhase(), { type: "PROMPT_DONE" });
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // miss 1 -> nudge
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // miss 2 -> worked twin
    phase = reduceActivity(phase, { type: "COMMIT", grade: WRONG }); // miss 3 -> narrowed
    expect(phase).toEqual({
      name: "hinting",
      step: "narrowed",
      misconceptionTag: "off_by_one",
      missCount: 3,
    });
  });

  it("celebrating only advances on BEAT_DONE; unrelated events are no-ops", () => {
    const celebrating: ActivityPhase = { name: "celebrating", grade: RIGHT, firstTry: true };
    expect(reduceActivity(celebrating, { type: "PROMPT_DONE" })).toBe(celebrating);
    expect(reduceActivity(celebrating, { type: "RETRY" })).toBe(celebrating);
    expect(reduceActivity(celebrating, { type: "COMMIT", grade: WRONG })).toBe(celebrating);
    expect(reduceActivity(celebrating, { type: "BEAT_DONE" })).toEqual({
      name: "advancing",
      grade: RIGHT,
      firstTry: true,
    });
  });

  it("advancing is terminal — every event is a no-op", () => {
    const advancing: ActivityPhase = { name: "advancing", grade: RIGHT, firstTry: true };
    for (const ev of [
      { type: "PROMPT_DONE" },
      { type: "BEAT_DONE" },
      { type: "RETRY" },
      { type: "HINT_REQUESTED" },
      { type: "COMMIT", grade: RIGHT },
    ] as const) {
      expect(reduceActivity(advancing, ev)).toBe(advancing);
    }
  });

  it("irrelevant events in a phase return the phase unchanged (no throw)", () => {
    const presenting = initialPhase();
    expect(reduceActivity(presenting, { type: "COMMIT", grade: RIGHT })).toBe(presenting);
    expect(reduceActivity(presenting, { type: "BEAT_DONE" })).toBe(presenting);

    const awaiting: ActivityPhase = { name: "awaitingAttempt", missCount: 0 };
    expect(reduceActivity(awaiting, { type: "PROMPT_DONE" })).toBe(awaiting);
    expect(reduceActivity(awaiting, { type: "BEAT_DONE" })).toBe(awaiting);
  });
});
