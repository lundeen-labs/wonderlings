import { describe, it, expect } from "vitest"; // vitest suite, test and assertion functions
import { readingAsk, readingHints, readingPraise } from "./readingCopy"; // the copy builders under test
import { readingItems } from "./readingKinds"; // every Wave B reading item
import { rhymesWith } from "./wordBank"; // rhyme lookup for the answer check

const items = readingItems(); // every Wave B item
const RUNGS = ["nudge", "strategy", "narrowed", "worked"] as const; // the ladder

describe("reading copy", () => { // suite: reading copy
  it("gives every item a non-empty ask, two praises and four full rungs, worked last", () => { // test: ask, praise and four rungs exist for every item
    for (const item of items) { // each reading item
      expect(readingAsk(item).length, item.id).toBeGreaterThan(10); // a real ask
      for (const firstTry of [true, false]) expect(readingPraise(item, firstTry), item.id).not.toMatch(/undefined/); // never a missing word
      const hints = readingHints(item); // the ladder
      for (const rung of RUNGS) { // each rung
        expect(hints[rung].speech.trim().length, `${item.id} ${rung}`).toBeGreaterThan(0); // spoken
        expect(hints[rung].caption.trim().length, `${item.id} ${rung}`).toBeGreaterThan(0); // shown
      }
      expect(hints.worked.speech, item.id).toMatch(/Now you try\.$/); // hands back
    }
  });

  it("never names the rhyme or the built word's letters in full before the worked rung", () => { // test: no early rung gives the answer away
    for (const item of items) { // each reading item
      const hints = readingHints(item); // the ladder
      const early = ["nudge", "strategy", "narrowed"].map((r) => `${hints[r as "nudge"].speech} ${hints[r as "nudge"].caption}`).join(" "); // the lighter rungs
      if (item.type === "rhyme_pair") { // rhyme pairs only
        const rhyme = item.options.find((o) => rhymesWith(item.target).includes(o))!; // the answer
        expect(early, item.id).not.toMatch(new RegExp(`\\b${rhyme}\\b`)); // the rhyming word is not said early
      }
      if (item.type === "tile_build") expect(early, item.id).not.toContain([...item.word].join(", ")); // the spelling is not given early
    }
  });

  it("never spells a sound as a symbol a speech engine would misread", () => { // test: no speech-breaking sound symbols in any line
    for (const item of items) { // each reading item
      const all = [readingAsk(item), readingPraise(item, true), ...Object.values(readingHints(item)).flatMap((h) => [h.speech, h.caption])].join(" "); // every line
      expect(all, item.id).not.toMatch(/\/[a-zæɛɪɑʌ]+\//); // no "/m/" style symbols
    }
  });
});
