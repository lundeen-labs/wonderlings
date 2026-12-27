import { describe, it, expect } from "vitest"; // vitest suite, test and assertion functions
import { scienceAsk, scienceHints, sciencePraise } from "./scienceCopy"; // the copy builders under test
import { scienceItems, workedAnswer } from "./scienceKinds"; // every Wave C item and its answer key
import { NEEDS } from "./scienceTables"; // the needs table

const items = scienceItems(); // every Wave C item
const RUNGS = ["nudge", "strategy", "narrowed", "worked"] as const; // the ladder

/** The words of an answer that would give it away before the worked rung. */
function answerWords(item: (typeof items)[number]): string[] {
  const a = workedAnswer(item); // one correct setup
  if (a.kind === "placed") return Object.entries(a.homes).map(([thing, bin]) => `${thing}: ${bin}`); // "frog: pond" style captions
  if (a.kind === "given" && item.type === "needs_provider") return [NEEDS[item.organism].join(" and ")]; // the full list of needs
  return []; // push, canopy and torch answers are not stated as words
}

describe("science copy", () => { // suite: science copy
  it("gives every item a non-empty ask, two praises and four full rungs", () => { // test: ask, praise and four rungs exist for every item
    for (const item of items) { // each science item
      expect(scienceAsk(item).length, item.id).toBeGreaterThan(10); // a real ask
      for (const firstTry of [true, false]) expect(sciencePraise(item, firstTry).length, item.id).toBeGreaterThan(10); // a real praise
      const hints = scienceHints(item); // the ladder
      for (const rung of RUNGS) { // each rung
        expect(hints[rung].speech.trim().length, `${item.id} ${rung}`).toBeGreaterThan(0); // spoken
        expect(hints[rung].caption.trim().length, `${item.id} ${rung}`).toBeGreaterThan(0); // shown
      }
      expect(hints.worked.speech, item.id).toMatch(/Now you try\.$/); // the worked rung hands back
    }
  });

  it("never gives the full answer before the worked rung", () => { // test: no early rung gives the answer away
    for (const item of items) { // each science item
      const hints = scienceHints(item); // the ladder
      for (const rung of ["nudge", "strategy", "narrowed"] as const) for (const words of answerWords(item)) expect(`${hints[rung].speech} ${hints[rung].caption}`, `${item.id} ${rung}`).not.toContain(words); // no leak
    }
  });

  it("uses only warmer and cooler for heat, and praises the work, never the child", () => { // test: only warmer and cooler for heat, and praise for the work
    for (const item of items) { // each science item
      const all = [scienceAsk(item), sciencePraise(item, true), sciencePraise(item, false), ...Object.values(scienceHints(item)).flatMap((h) => [h.speech, h.caption])].join(" "); // every line
      expect(all, item.id).not.toMatch(/degree|°|hot|cold/i); // K-PS3-1 boundary: relative words only
      expect(all, item.id).not.toMatch(/\b(smart|clever|genius)\b/i); // process praise only
    }
  });
});
