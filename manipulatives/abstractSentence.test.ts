import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { gradeAnswer } from "../player/kernel";
import { CONTENT } from "../content";
import { selectHint } from "../player/hints";
import {
  abstractHint,
  abstractSentence,
  answerFromEntry,
  correctEntry,
  filledSentence,
  isSpatialActivity,
  spokenSentence,
  type SentenceToken,
} from "./abstractSentence";

const base = { skills: ["s"], promptAudio: "a", cpa: "abstract" as const };

/** Render tokens as plain text ("5 + 2 = ?") for compact assertions. */
function text(tokens: SentenceToken[]): string {
  return tokens
    .map((t) => (t.kind === "number" ? String(t.value) : t.kind === "operator" ? t.symbol : "?"))
    .join(" ");
}

const tf = (target: number): Activity => ({
  ...base,
  id: `tf${target}`,
  type: "ten_frame_build",
  target,
  frames: target > 10 ? 2 : 1,
});

describe("abstractSentence", () => {
  it("ten_frame_build anchors to 5 and 10: (t-1)+1 up to 5, 5+(t-5) to 10, 10+(t-10) for teens", () => {
    expect(text(abstractSentence(tf(1)).tokens)).toBe("0 + 1 = ?");
    expect(text(abstractSentence(tf(4)).tokens)).toBe("3 + 1 = ?");
    expect(text(abstractSentence(tf(5)).tokens)).toBe("4 + 1 = ?");
    expect(text(abstractSentence(tf(6)).tokens)).toBe("5 + 1 = ?");
    expect(text(abstractSentence(tf(10)).tokens)).toBe("5 + 5 = ?");
    expect(text(abstractSentence(tf(13)).tokens)).toBe("10 + 3 = ?");
    expect(text(abstractSentence(tf(20)).tokens)).toBe("10 + 10 = ?");
  });

  it("every ten-frame sentence sums to the target (the answer is the target)", () => {
    for (let t = 1; t <= 20; t++) {
      const [x, , y] = abstractSentence(tf(t)).tokens;
      expect(x.kind === "number" && y.kind === "number" && x.value + y.value).toBe(t);
    }
  });

  it("make_ten: addend + ? = 10", () => {
    const a: Activity = { ...base, id: "mt", type: "make_ten", addend: 6 };
    expect(text(abstractSentence(a).tokens)).toBe("6 + ? = 10");
  });

  it("number_line_jump: start + n = ? forward, start - n = ? back", () => {
    const fwd: Activity = { ...base, id: "f", type: "number_line_jump", start: 3, target: 7, step: 4 };
    const back: Activity = { ...base, id: "b", type: "number_line_jump", start: 8, target: 5, step: -3 };
    expect(text(abstractSentence(fwd).tokens)).toBe("3 + 4 = ?");
    expect(text(abstractSentence(back).tokens)).toBe("8 - 3 = ?");
  });

  it("base_ten_compose: tens*10 + ones = ?", () => {
    const a: Activity = { ...base, id: "bt", type: "base_ten_compose", value: 34 };
    expect(text(abstractSentence(a).tokens)).toBe("30 + 4 = ?");
    const round: Activity = { ...base, id: "bt", type: "base_ten_compose", value: 70 };
    expect(text(abstractSentence(round).tokens)).toBe("70 + 0 = ?");
  });

  it("balance_equation: both sides, the missing side as ?", () => {
    const right: Activity = {
      ...base,
      id: "r",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    };
    const left: Activity = { ...right, id: "l", missing: "left" } as Activity;
    expect(text(abstractSentence(right).tokens)).toBe("3 + 4 = ?");
    expect(text(abstractSentence(left).tokens)).toBe("? = 7");
  });

  it("every sentence has exactly one unknown and allows two digits", () => {
    const items: Activity[] = [
      tf(7),
      { ...base, id: "mt", type: "make_ten", addend: 2 },
      { ...base, id: "nl", type: "number_line_jump", start: 0, target: 9, step: 9 },
      { ...base, id: "bt", type: "base_ten_compose", value: 99 },
      { ...base, id: "b", type: "balance_equation", left: 4, right: { left: 1, op: "+", right: 3 }, missing: "left" },
    ];
    for (const a of items) {
      const s = abstractSentence(a);
      expect(s.tokens.filter((t) => t.kind === "unknown")).toHaveLength(1);
      expect(s.maxDigits).toBe(2);
    }
  });

  it("refuses the non-spatial activities (fact recall has its own pad, compare is a choice)", () => {
    const fr: Activity = { ...base, id: "fr", type: "fact_recall", fact: [2, "+", 3] };
    const cq: Activity = { ...base, id: "cq", type: "compare_quantity", a: 2, b: 3 };
    expect(isSpatialActivity(fr)).toBe(false);
    expect(isSpatialActivity(cq)).toBe(false);
    expect(() => abstractSentence(fr)).toThrow();
    expect(() => answerFromEntry(cq, 1)).toThrow();
  });
});

describe("answerFromEntry — the exact Answer shape each activity's grader expects", () => {
  it("count for ten frame, make ten and balance; position for the number line; compose for base ten", () => {
    expect(answerFromEntry(tf(7), 7)).toEqual({ kind: "count", value: 7 });
    expect(answerFromEntry({ ...base, id: "m", type: "make_ten", addend: 6 }, 4)).toEqual({ kind: "count", value: 4 });
    expect(
      answerFromEntry({ ...base, id: "n", type: "number_line_jump", start: 3, target: 7 }, 7),
    ).toEqual({ kind: "position", value: 7 });
    expect(answerFromEntry({ ...base, id: "b", type: "base_ten_compose", value: 34 }, 34)).toEqual({
      kind: "compose",
      tens: 3,
      ones: 4,
    });
    expect(
      answerFromEntry({ ...base, id: "q", type: "balance_equation", left: 2, right: 2, missing: "right" }, 2),
    ).toEqual({ kind: "count", value: 2 });
  });

  it("a reversed two-digit entry still reaches the place-value diagnosis", () => {
    const a: Activity = { ...base, id: "b", type: "base_ten_compose", value: 34 };
    const grade = gradeAnswer(a, answerFromEntry(a, 43));
    expect(grade.correct).toBe(false);
    expect(grade.misconceptionTag).toBe("baseten.tens-ones-swapped");
  });
});

describe("correctEntry + filledSentence", () => {
  it("the answer key as a number, and the sentence with the box filled (minus as −)", () => {
    const mt: Activity = { ...base, id: "m", type: "make_ten", addend: 6 };
    const back: Activity = { ...base, id: "b", type: "number_line_jump", start: 8, target: 5 };
    const left: Activity = {
      ...base,
      id: "l",
      type: "balance_equation",
      left: { left: 2, op: "+", right: 3 },
      right: 5,
      missing: "left",
    };
    expect(correctEntry(mt)).toBe(4);
    expect(correctEntry(left)).toBe(5);
    expect(filledSentence(abstractSentence(mt), correctEntry(mt))).toBe("6 + 4 = 10");
    expect(filledSentence(abstractSentence(back), correctEntry(back))).toBe("8 − 3 = 5");
    expect(filledSentence(abstractSentence(left), correctEntry(left))).toBe("5 = 5");
    // the key always grades correct through the pad's Answer
    for (const a of [mt, back, left, tf(13)]) {
      expect(gradeAnswer(a, answerFromEntry(a, correctEntry(a))).correct).toBe(true);
    }
  });
});

describe("spokenSentence", () => {
  it("reads the sentence in words, the unknown as 'what number', or as the typed entry", () => {
    const s = abstractSentence({ ...base, id: "m", type: "make_ten", addend: 6 });
    expect(spokenSentence(s)).toBe("6 plus what number equals 10?");
    expect(spokenSentence(s, "4")).toBe("6 plus 4 equals 10");
    const back = abstractSentence({ ...base, id: "b", type: "number_line_jump", start: 8, target: 5 });
    expect(spokenSentence(back)).toBe("8 minus 3 equals what number?");
  });
});

/** Evaluate one side of a sentence (numbers joined by +, -, *, /), the box read as `box`. */
function side(tokens: SentenceToken[], box: number): number {
  const vals: number[] = [];
  const ops: string[] = [];
  for (const t of tokens) {
    if (t.kind === "operator") ops.push(t.symbol);
    else vals.push(t.kind === "number" ? t.value : box);
  }
  let i = 0;
  while (i < ops.length) {
    if (ops[i] === "*" || ops[i] === "/") {
      const res = ops[i] === "*" ? vals[i] * vals[i + 1] : vals[i] / vals[i + 1];
      vals.splice(i, 2, res);
      ops.splice(i, 1);
    } else {
      i += 1;
    }
  }
  let total = vals[0] ?? 0;
  for (let j = 0; j < ops.length; j++) {
    total = ops[j] === "-" ? total - vals[j + 1] : total + vals[j + 1];
  }
  return total;
}

describe("every shipped spatial item (CONTENT), at the abstract tier", () => {
  const spatial = CONTENT.filter(isSpatialActivity);

  it("covers all spatial types including the new array_grid and coin_tray boards", () => {
    expect(new Set(spatial.map((a) => a.type)).size).toBeGreaterThanOrEqual(9);
  });

  it("the sentence is true with the key in the box, and false with any other valid entry", () => {
    for (const a of spatial) {
      if (a.type === "coin_tray") continue;
      const { tokens } = abstractSentence(a);
      const eq = tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
      const lhs = tokens.slice(0, eq);
      const rhs = tokens.slice(eq + 1);
      const key = correctEntry(a);
      expect(side(lhs, key), a.id).toBe(side(rhs, key));
      for (let v = 0; v <= 99; v++) {
        if (v !== key) expect(side(lhs, v) === side(rhs, v), `${a.id} entry ${v}`).toBe(false);
      }
    }
  });

  it("only the key grades correct through the pad's Answer, and the key fits the pad", () => {
    for (const a of spatial) {
      const key = correctEntry(a);
      expect(String(key).length, a.id).toBeLessThanOrEqual(abstractSentence(a).maxDigits);
      const maxTest = Math.max(99, key + 2);
      const start = Math.max(0, key - 20);
      for (let v = start; v <= maxTest; v++) {
        expect(gradeAnswer(a, answerFromEntry(a, v)).correct, `${a.id} entry ${v}`).toBe(v === key);
      }
    }
  });
});

describe("abstractHint — the hint ladder re-said about the sentence on the pad", () => {
  const steps = ["nudge", "strategy", "narrowed", "worked"] as const;

  it("keeps each rung's step, icon and highlight; only the worked rung says the answer", () => {
    for (const a of CONTENT.filter(isSpatialActivity)) {
      const key = correctEntry(a);
      for (const step of steps) {
        const generated = selectHint(a, step);
        const h = abstractHint(a, generated);
        expect(h.step).toBe(step);
        expect(h.icon).toBe(generated.icon);
        expect(h.highlight).toEqual(generated.highlight);
        expect(h.speech.length, `${a.id} ${step}`).toBeGreaterThan(0);
        expect(h.caption.length, `${a.id} ${step}`).toBeGreaterThan(0);
        // No board words: the pad shows a sentence, not cells, hops, rods or a scale.
        expect(`${h.speech} ${h.caption}`).not.toMatch(/cell|frame|hop|rod|block|scale|stone|berr|dot/i);
        if (step === "worked") {
          expect(h.workedExample?.steps.at(-1)).toBe("Now you try.");
          expect(h.caption).toBe(`${filledSentence(abstractSentence(a), key)}. Now you try!`);
        } else {
          expect(h.workedExample).toBeUndefined();
          // The box's number is never said before the worked rung (unless it is already
          // printed in the sentence, as in "? = 7").
          const printed = abstractSentence(a).tokens.some((t) => t.kind === "number" && t.value === key);
          if (!printed) expect(`${h.speech} ${h.caption}`, `${a.id} ${step}`).not.toMatch(new RegExp(`\b${key}\b`));
        }
      }
    }
  });

  it("names a counting strategy that fits the sentence", () => {
    const strategy = (a: Activity) => abstractHint(a, selectHint(a, "strategy")).caption;
    expect(strategy({ ...base, id: "m", type: "make_ten", addend: 6 })).toBe(
      "Start at 6 and count on until you reach 10.",
    );
    expect(strategy({ ...base, id: "b", type: "number_line_jump", start: 8, target: 5 })).toBe(
      "Start at 8 and count back 3.",
    );
    expect(strategy({ ...base, id: "t", type: "base_ten_compose", value: 34 })).toBe("Start at 30 and count on 4.");
    expect(
      strategy({ ...base, id: "l", type: "balance_equation", left: { left: 2, op: "+", right: 3 }, right: 5, missing: "left" }),
    ).toBe("The equals sign means both sides are the same amount.");
    expect(
      strategy({ ...base, id: "r", type: "balance_equation", left: 4, right: { left: 1, op: "+", right: 3 }, missing: "left" }),
    ).toBe("Start at 1 and count on 3.");
    expect(abstractHint(tf(7), selectHint(tf(7), "nudge")).caption).toBe(
      "Read it again: 5 + 2 = ? What number goes in the box?",
    );
  });
});
