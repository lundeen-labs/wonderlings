/**
 * The six Wave B reading kinds (docs/product/expansion-plan.md §5): their item shapes, generators and grading,
 * each a pure function of the word bank (`content/wordBank.ts`). Played by tap or drag only: no microphone in
 * Waves A to C. Every item has a correct answer, and every word shown to be read is decodable at the letters
 * taught so far (checked in `readingKinds.test.ts`).
 *
 * | type           | name            | standard              | the child's answer                         |
 * |----------------|-----------------|-----------------------|--------------------------------------------|
 * | rhyme_pair     | Rhyme Pairs     | RF.K.2.a              | the picture whose word rhymes              |
 * | syllable_clap  | Syllable Claps  | RF.K.2.b              | how many beats (drum taps)                 |
 * | sound_sort     | Sound Sort      | RF.K.2.d, RF.1.2.c    | the pictures with the sound in that place  |
 * | sound_boxes    | Sound Boxes     | RF.K.2.d, RF.1.2.d    | one counter per sound                      |
 * | letter_match   | Letter Garden   | RF.K.1.d, RF.K.3.a    | the keyword picture of the letter          |
 * | tile_build     | Tile Builder    | RF.K.3.a-b, RF.1.3.b  | the letter tiles in order                  |
 */

// the word bank: letter keywords, order and sounds, the words, and the word tests
import { LETTER_KEYWORD, LETTER_ORDER, LETTER_SOUND, WORDS, isCvc, isDecodable, phonemesOf, rhymesWith, wordOf } from "./wordBank";

/** One reading item: its id, skill, kind, and the data its board needs. */
export type ReadingItem =
  | { id: string; skill: string; type: "rhyme_pair"; target: string; options: string[] } // which picture rhymes with the target?
  | { id: string; skill: string; type: "syllable_clap"; word: string } // clap the beats
  | { id: string; skill: string; type: "sound_sort"; place: 0 | 1 | 2; sound: string; words: string[] } // which pictures have this sound in this place?
  | { id: string; skill: string; type: "sound_boxes"; word: string } // one counter per sound
  | { id: string; skill: string; type: "letter_match"; letter: string; options: string[] } // the picture whose word starts with the letter's sound
  | { id: string; skill: string; type: "tile_build"; word: string; tiles: string[]; taught: number }; // build the word from tiles

/** What a child commits on a reading board, one shape per kind. */
export type ReadingAnswer =
  | { kind: "pick"; word: string } // rhyme_pair, letter_match
  | { kind: "beats"; count: number } // syllable_clap, sound_boxes
  | { kind: "basket"; words: string[] } // sound_sort
  | { kind: "tiles"; letters: string[] }; // tile_build

/** Grade a reading answer (pure). The key is always read from the word bank, so it is defined once. */
export function gradeReading(item: ReadingItem, answer: ReadingAnswer): boolean {
  switch (item.type) { // grade by item kind
    case "rhyme_pair": // rhyme pair
      return answer.kind === "pick" && rhymesWith(item.target).includes(answer.word); // any word of the target's family
    case "syllable_clap": // syllable clap
      return answer.kind === "beats" && answer.count === (wordOf(item.word)?.syllables.length ?? -1); // one tap per beat
    case "sound_boxes": // sound boxes
      return answer.kind === "beats" && answer.count === phonemesOf(item.word).length; // one counter per sound, not per letter
    case "sound_sort": { // sound sort
      if (answer.kind !== "basket") return false; // the wrong board
      const want = item.words.filter((w) => phonemesOf(w)[item.place] === item.sound).sort(); // the words with the sound there
      return JSON.stringify([...answer.words].sort()) === JSON.stringify(want); // exactly those, in any order
    }
    case "letter_match": // letter match
      return answer.kind === "pick" && answer.word === LETTER_KEYWORD[item.letter]; // the letter's keyword picture
    case "tile_build": // tile build
      return answer.kind === "tiles" && answer.letters.join("") === item.word; // the word, letter by letter
    default: { // no other kind is possible here
      const never: never = item; // every kind is handled
      return never; // never reached; satisfies the return type
    }
  }
}

const CVC = WORDS.filter((w) => isCvc(w.word)).map((w) => w.word); // every CVC word of the bank, in bank order

/** Rhyme Pairs: for each CVC word, one rhyme from its family and two non-rhymes; one shares the first sound (the classic mix-up). */
export function rhymeItems(): ReadingItem[] {
  const items: ReadingItem[] = []; // the kind's items
  for (const target of CVC) { // every CVC word as the target
    const rhyme = rhymesWith(target)[0]; // the first other word of its family
    if (rhyme === undefined) continue; // a family of one has no rhyme to find
    const sameStart = CVC.find((w) => w[0] === target[0] && w.slice(1) !== target.slice(1)); // same first sound, different rime
    const other = CVC.find((w) => w[0] !== target[0] && w.slice(1) !== target.slice(1) && w !== sameStart); // shares nothing
    if (sameStart === undefined || other === undefined) continue; // not enough distractors for this word
    items.push({ id: `rhyme_pair:${target}`, skill: "reading.pa.rhyme", type: "rhyme_pair", target, options: [rhyme, sameStart, other] }); // the rhyme first; the board shuffles by id
  }
  return items; // all rhyme items
}

/** Syllable Claps: every word of the bank with two or more beats, plus the CVC words as one-beat contrasts. */
export function syllableItems(): ReadingItem[] {
  const longer = WORDS.filter((w) => w.syllables.length > 1).map((w) => w.word); // two to four beats
  const short = CVC.slice(0, 6); // a few one-beat words, so "one" is a real answer too
  return [...short, ...longer].map((word) => ({ id: `syllable_clap:${word}`, skill: "reading.pa.syllable", type: "syllable_clap", word }) as ReadingItem); // one item per word
}

/** Sound Sort: for first, last and middle sounds, baskets of four words where some share the sound. */
export function soundSortItems(): ReadingItem[] {
  const skills = ["reading.pa.initial", "reading.pa.medial", "reading.pa.final"] as const; // place 0, 1, 2
  const items: ReadingItem[] = []; // the kind's items
  for (const place of [0, 2, 1] as const) { // first sounds, then last, then middle (the order RF.K.2.d teaches)
    const sounds = [...new Set(CVC.map((w) => phonemesOf(w)[place]))]; // every sound that occurs there
    for (const sound of sounds) { // one item per sound
      const have = CVC.filter((w) => phonemesOf(w)[place] === sound).slice(0, 2); // two words with it
      const lack = CVC.filter((w) => phonemesOf(w)[place] !== sound).slice(0, 2); // two without it
      if (have.length < 2) continue; // a sound with one word cannot make a basket
      items.push({ id: `sound_sort:${place}-${sound}`, skill: skills[place === 0 ? 0 : place === 1 ? 1 : 2], type: "sound_sort", place, sound, words: [have[0], lack[0], have[1], lack[1]] }); // interleaved
    }
  }
  return items; // all sound-sort items
}

/** Sound Boxes: every CVC word, one counter per sound (three). */
export function soundBoxItems(): ReadingItem[] {
  return CVC.map((word) => ({ id: `sound_boxes:${word}`, skill: "reading.pa.segment", type: "sound_boxes", word }) as ReadingItem); // one item per word
}

/** The sound a picture's word starts with: its first letter's sound, with /kw/ (queen) and /ks/ heard as /k/ first. */
function openingSound(word: string): string {
  const sound = LETTER_SOUND[word[0]]; // the first letter's most common sound
  return sound === "/kw/" || sound === "/ks/" ? "/k/" : sound; // q and x both start with /k/
}

/**
 * Letter Garden: every letter, its keyword picture among two others' keywords. A distractor never starts with
 * the keyword's sound (c's cat beside k's kangaroo would make two right answers), so each is found by walking
 * on from its place in the teaching order past any letter whose keyword sounds the same at the start.
 */
export function letterItems(): ReadingItem[] {
  return LETTER_ORDER.map((letter, i) => { // one letter-match item per letter, in teaching order
    const heard = openingSound(LETTER_KEYWORD[letter]); // the sound the right picture starts with
    /** The first letter from `from` on whose keyword starts with another sound and is not already used. */
    const otherFrom = (from: number, used: readonly string[]) => {
      for (let step = 0; ; step++) { // the order has letters of many sounds, so this ends
        const other = LETTER_ORDER[(from + step) % LETTER_ORDER.length]; // the next letter to try
        if (other !== letter && !used.includes(other) && openingSound(LETTER_KEYWORD[other]) !== heard) return other; // a fair distractor
      }
    };
    const next = otherFrom(i + 1, []); // a neighbour letter
    const far = otherFrom(i + 13, [next]); // a letter far away in the order
    return { id: `letter_match:${letter}`, skill: "reading.phon.letter_sound", type: "letter_match", letter, options: [LETTER_KEYWORD[letter], LETTER_KEYWORD[next], LETTER_KEYWORD[far]] } as ReadingItem; // the keyword first; the board shuffles
  });
}

/**
 * Tile Builder: every CVC word, at the earliest point in the teaching order where it is decodable, with its
 * three letters and two taught distractor letters (b and d are never both given, the reversal pair).
 */
export function tileItems(): ReadingItem[] {
  const items: ReadingItem[] = []; // the kind's items
  for (const word of CVC) { // every CVC word
    const taught = LETTER_ORDER.findIndex((_, i) => isDecodable(word, i + 1)) + 1; // the fewest letters that make it decodable
    const pool = LETTER_ORDER.slice(0, taught).filter((l) => !word.includes(l) && !(l === "d" && word.includes("b")) && !(l === "b" && word.includes("d"))); // taught letters not in the word
    const extras = pool.slice(-2); // the two most recently taught (the ones being practised)
    items.push({ id: `tile_build:${word}`, skill: "reading.phon.cvc_build", type: "tile_build", word, tiles: [...word, ...extras], taught }); // the word's letters, then the extras
  }
  return items.sort((a, b) => (a.type === "tile_build" && b.type === "tile_build" ? a.taught - b.taught : 0)); // in teaching order
}

/** Every Wave B item, kind by kind, in catalogue order. */
export function readingItems(): ReadingItem[] {
  return [...rhymeItems(), ...syllableItems(), ...soundSortItems(), ...soundBoxItems(), ...letterItems(), ...tileItems()]; // R01, R02, R04, R05, R07, R08
}
