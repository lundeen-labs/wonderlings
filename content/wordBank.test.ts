import { describe, it, expect } from "vitest"; // test runner API
import { LETTER_KEYWORD, LETTER_ORDER, LETTER_SOUND, WORDS, isCvc, isDecodable, phonemesOf, rhymesWith, wordOf } from "./wordBank"; // the word bank and its helpers under test

const cvc = WORDS.filter((w) => w.syllables.length === 1); // the one-beat words

describe("reading word bank", () => { // the reading word bank
  it("lists each word once, every one with a picture", () => { // each word once, each with a picture
    expect(new Set(WORDS.map((w) => w.word)).size).toBe(WORDS.length); // no word twice
    for (const w of WORDS) expect(w.picture.length, w.word).toBeGreaterThan(0); // a picture id on every word
  });

  it("keeps every one-beat word a CVC word with a short vowel, never ending in l, r or x (RF.K.2.d)", () => { // one-beat words are short-vowel CVC words
    for (const w of cvc) { // check each one-beat word
      expect(isCvc(w.word), w.word).toBe(true); // consonant, vowel, consonant
      expect(["l", "r", "x"], w.word).not.toContain(w.word[2]); // the footnote's excluded endings
      expect(w.rime, w.word).toBe(w.word.slice(1)); // its family is its vowel and last letter
    }
  });

  it("gives every CVC word three sounds, one per letter, each a known letter sound", () => { // every CVC word has three known sounds
    for (const w of cvc) { // check each one-beat word
      const sounds = phonemesOf(w.word); // its phonemes
      expect(sounds, w.word).toHaveLength(3); // three phonemes (RF.K.2.d)
      expect(sounds, w.word).toEqual([...w.word].map((l) => LETTER_SOUND[l])); // the letters' own sounds
    }
    expect(() => phonemesOf("banana")).toThrow(); // only CVC words split this way
  });

  it("finds rhymes inside the family only, never the word itself", () => { // rhymes stay inside the word's family
    expect(rhymesWith("cat")).toEqual(["hat", "bat", "rat"]); // the -at family
    expect(rhymesWith("cat")).not.toContain("cat"); // not itself
    expect(rhymesWith("banana")).toEqual([]); // a long word has no family here
    for (const w of cvc) expect(rhymesWith(w.word).every((r) => wordOf(r)?.rime === w.rime), w.word).toBe(true); // same rime
  });

  it("joins every word's beats back into the word", () => { // beats join back into the word
    for (const w of WORDS) expect(w.syllables.join(""), w.word).toBe(w.word); // the beats spell it
    expect(wordOf("banana")?.syllables).toHaveLength(3); // ba-na-na
    expect(wordOf("watermelon")?.syllables).toHaveLength(4); // wa-ter-mel-on
  });

  it("teaches every letter once, stretchable sounds first, and decodes only taught letters", () => { // letters are taught once and decoding follows the order
    expect([...LETTER_ORDER].sort()).toEqual(Object.keys(LETTER_SOUND).sort()); // all 26, each once
    expect(LETTER_ORDER.slice(0, 4)).toEqual(["s", "m", "a", "f"]); // s, m and f stretch; a is the first vowel
    expect(isDecodable("sat", 5)).toBe(true); // s m a f t: every letter taught
    expect(isDecodable("map", 5)).toBe(false); // p comes sixth
    expect(cvc.every((w) => isDecodable(w.word, LETTER_ORDER.length))).toBe(true); // every word decodes once all letters are taught
  });

  it("gives every letter a keyword picture that starts with its sound (x is heard at the end)", () => { // each letter has a keyword that starts with its sound
    expect(Object.keys(LETTER_KEYWORD).sort()).toEqual(Object.keys(LETTER_SOUND).sort()); // a keyword per letter
    for (const [letter, keyword] of Object.entries(LETTER_KEYWORD)) { // check each letter and keyword
      if (letter === "x") expect(keyword.endsWith("x")).toBe(true); // fox: x at the end
      else expect(keyword[0], letter).toBe(letter); // starts with the letter
    }
  });
});
