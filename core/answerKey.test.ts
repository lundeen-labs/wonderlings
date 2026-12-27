import { describe, expect, it } from "vitest";
import { bondAnswer, compareAnswer, composeParts, factAnswer, factNumbers, MAKE_TEN_WHOLE, missingPart } from "./answerKey";
import type { Activity } from "./types";
import { CONTENT } from "../content/index";
import { gradeAnswer, type Answer } from "../player/kernel";
import { correctEntry, isSpatialActivity } from "../manipulatives/abstractSentence";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "p" }; // the fields every item needs

describe("core/answerKey", () => {
  it("names the missing part of a make-ten item as ten minus the part shown", () => {
    expect(MAKE_TEN_WHOLE).toBe(10);
    expect(missingPart({ ...base, id: "m", type: "make_ten", addend: 7 })).toBe(3);
  });

  it("reads a fact's three numbers and its result, for adding and taking away", () => {
    const plus: Extract<Activity, { type: "fact_recall" }> = { ...base, id: "f", type: "fact_recall", fact: [8, "+", 5] };
    const minus: Extract<Activity, { type: "fact_recall" }> = { ...base, id: "g", type: "fact_recall", fact: [9, "-", 4] };
    expect(factNumbers(plus)).toEqual([8, 5, 13]);
    expect(factAnswer(minus)).toBe(5);
  });

  it("splits a base-ten number into tied tens and loose ones", () => {
    expect(composeParts({ ...base, id: "b", type: "base_ten_compose", value: 34 })).toEqual({ tens: 3, ones: 4 });
  });

  it("names the side with more, or equal", () => {
    const pair = (a: number, b: number) => compareAnswer({ ...base, id: "c", type: "compare_quantity", a, b });
    expect([pair(5, 2), pair(2, 5), pair(4, 4)]).toEqual(["a", "b", "equal"]);
  });

  it("gives a number bond's empty circle: the whole, or the second part", () => {
    expect(bondAnswer({ ...base, id: "w", type: "number_bond", whole: 7, parts: [3, 4], missing: "whole" })).toBe(7);
    expect(bondAnswer({ ...base, id: "p", type: "number_bond", whole: 7, parts: [3, 4], missing: "part" })).toBe(4);
  });

  it("agrees with the grader and the abstract sentence on every served item it keys", () => {
    for (const item of CONTENT) {
      let answer: Answer | null = null; // the answer the key says is right
      if (item.type === "make_ten") answer = { kind: "count", value: missingPart(item) };
      if (item.type === "fact_recall") answer = { kind: "count", value: factAnswer(item) };
      if (item.type === "compare_quantity") answer = { kind: "choice", value: compareAnswer(item) };
      if (item.type === "number_bond") answer = { kind: "count", value: bondAnswer(item) };
      if (item.type === "base_ten_compose") answer = { kind: "compose", ...composeParts(item) };
      if (answer === null) continue; // a board that keeps its key elsewhere
      expect(gradeAnswer(item, answer).correct, item.id).toBe(true);
      if (item.type === "make_ten" && isSpatialActivity(item)) expect(correctEntry(item), item.id).toBe(missingPart(item));
    }
  });
});
