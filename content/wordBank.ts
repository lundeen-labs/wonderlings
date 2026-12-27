/**
 * The reading strand's word bank (docs/product/expansion-plan.md §5, Wave B): every word a reading kind can
 * show or say, with its letters, its sounds (phonemes, in IPA with General American vowels), its beats
 * (syllables) and the picture that stands for it. One typed source, so the rhyme, sound, box and tile kinds
 * can never disagree about a word.
 *
 * Rules the bank keeps (checked in `wordBank.test.ts`):
 *   - Every CVC word is spelled with single letters that each make their most common sound, a short vowel in
 *     the middle (RF.K.3.a, RF.1.3.b), and does not end in /l/, /r/ or /x/ (the RF.K.2.d footnote, the
 *     conservative reading recorded in docs/curriculum/standards.md).
 *   - Every word is a thing a child can see in a picture (no verbs or adjectives), so a picture can carry it.
 *   - Teaching order is {@link LETTER_ORDER}: sounds you can stretch first (s, m, f and the vowel a), then the
 *     common stops, so the first words are easy to blend (expansion plan §10 decision 7).
 */

/** The sound each letter makes most often, in a CVC word (RF.K.3.a), as IPA between slashes. */
export const LETTER_SOUND: Readonly<Record<string, string>> = {
  a: "/æ/", b: "/b/", c: "/k/", d: "/d/", e: "/ɛ/", f: "/f/", g: "/g/", h: "/h/", i: "/ɪ/", j: "/dʒ/", // a to j
  k: "/k/", l: "/l/", m: "/m/", n: "/n/", o: "/ɑ/", p: "/p/", q: "/kw/", r: "/r/", s: "/s/", t: "/t/", // k to t
  u: "/ʌ/", v: "/v/", w: "/w/", x: "/ks/", y: "/j/", z: "/z/", // u to z
};

/** The short vowels: the middle letter of every CVC word in the bank. */
export const VOWELS: readonly string[] = ["a", "e", "i", "o", "u"]; // a, e, i, o, u

/**
 * The order letters are taught in: continuous sounds that can be stretched (s, m, f) with the vowel a first,
 * then the stops and the other vowels. A word is decodable once every one of its letters has been taught.
 */
export const LETTER_ORDER: readonly string[] = ["s", "m", "a", "f", "t", "p", "i", "n", "o", "d", "g", "c", "k", "e", "u", "b", "h", "r", "l", "j", "v", "w", "y", "z", "x", "q"]; // stretchable first

/** A word of the bank. */
export interface Word {
  /** The word as written, lower case. */
  word: string;
  /** Its spoken beats, in order ("ba", "na", "na"). One beat for a CVC word. */
  syllables: readonly string[];
  /** The rhyme family of a CVC word: its vowel and last letter ("at"). */
  rime?: string;
  /** The picture that stands for it: `public/sprites/words/<picture>.webp` once drawn. */
  picture: string;
}

/** Picturable CVC nouns, grouped by rhyme family (R01 Rhyme Pairs, R04 Sound Sort, R05 Sound Boxes, R08 Tile Builder). */
const CVC_FAMILIES: Readonly<Record<string, readonly string[]>> = {
  at: ["cat", "hat", "bat", "rat"], // -at ("mat" pictured the same as "rug", so it is left out)
  an: ["pan", "fan", "van", "can", "man"], // -an
  am: ["jam", "ham", "yam"], // -am
  ag: ["bag", "rag", "tag"], // -ag
  ap: ["map", "cap"], // -ap
  ig: ["pig", "wig", "fig"], // -ig
  id: ["lid", "kid"], // -id
  ip: ["lip"], // -ip ("zip" could not be pictured clearly)
  in: ["bin"], // -in ("fin" and "pin" could not be pictured clearly)
  ot: ["pot", "cot"], // -ot ("dot" is not a thing a picture can name)
  op: ["mop", "top"], // -op
  og: ["log", "dog"], // -og ("hog" pictured the same as "pig")
  ug: ["bug", "rug", "mug", "jug"], // -ug
  un: ["sun", "bun"], // -un
  up: ["cup"], // -up ("pup" pictured the same as "dog")
  ub: ["tub", "cub"], // -ub
  en: ["hen", "pen", "den"], // -en ("ten" is a number and cannot be pictured without a numeral)
  et: ["net", "jet"], // -et
  eg: ["peg"], // -eg ("leg" was pictured as a drumstick)
  ed: ["bed"], // -ed
  eb: ["web"], // -eb
  us: ["bus"], // -us
};

/** Picturable words of two or more beats, for R02 Syllable Claps, with their beats. */
const MULTI_BEAT: Readonly<Record<string, readonly string[]>> = {
  monkey: ["mon", "key"], // 2 beats
  tiger: ["ti", "ger"], // 2 beats
  rabbit: ["rab", "bit"], // 2 beats
  pencil: ["pen", "cil"], // 2 beats
  apple: ["ap", "ple"], // 2 beats
  turtle: ["tur", "tle"], // 2 beats
  spider: ["spi", "der"], // 2 beats
  basket: ["bas", "ket"], // 2 beats
  carrot: ["car", "rot"], // 2 beats
  banana: ["ba", "na", "na"], // 3 beats
  elephant: ["el", "e", "phant"], // 3 beats
  butterfly: ["but", "ter", "fly"], // 3 beats
  umbrella: ["um", "brel", "la"], // 3 beats
  dinosaur: ["di", "no", "saur"], // 3 beats
  kangaroo: ["kan", "ga", "roo"], // 3 beats
  pineapple: ["pine", "ap", "ple"], // 3 beats
  watermelon: ["wa", "ter", "mel", "on"], // 4 beats
  caterpillar: ["cat", "er", "pil", "lar"], // 4 beats
};

/** Every word of the bank: the CVC words (one beat, with their rhyme family), then the longer words. */
export const WORDS: readonly Word[] = [
  ...Object.entries(CVC_FAMILIES).flatMap(([rime, words]) => words.map((word): Word => ({ word, syllables: [word], rime, picture: word }))), // CVC words
  ...Object.entries(MULTI_BEAT).map(([word, syllables]): Word => ({ word, syllables, picture: word })), // longer words
];

/** The word's entry, or undefined when the bank does not have it. */
export function wordOf(word: string): Word | undefined {
  return WORDS.find((w) => w.word === word); // a linear lookup over a small bank
}

/** True for a consonant-vowel-consonant word of three single letters with a short vowel in the middle. */
export function isCvc(word: string): boolean {
  return /^[a-z]{3}$/.test(word) && !VOWELS.includes(word[0]) && VOWELS.includes(word[1]) && !VOWELS.includes(word[2]); // C, V, C
}

/** A CVC word's sounds, one per letter (RF.K.2.d: three phonemes). Throws for a word that is not CVC. */
export function phonemesOf(word: string): string[] {
  if (!isCvc(word)) throw new Error(`phonemesOf: ${word} is not a CVC word`); // only CVC words split this simply
  return [...word].map((letter) => LETTER_SOUND[letter]); // each letter's most common sound
}

/** The letters taught after `taught` steps of {@link LETTER_ORDER}. */
export function taughtLetters(taught: number): Set<string> {
  return new Set(LETTER_ORDER.slice(0, taught)); // the first `taught` letters
}

/**
 * Decodability (the build-time invariant of expansion plan §5): a word can be shown as a word to read only
 * when every one of its letters is taught. Input: the word and how many letters have been taught.
 */
export function isDecodable(word: string, taught: number): boolean {
  const letters = taughtLetters(taught); // what the child has been taught
  return [...word].every((letter) => letters.has(letter)); // every letter of the word is in it
}

/** The words that rhyme with a CVC word: the same rhyme family, never the word itself. */
export function rhymesWith(word: string): string[] {
  const entry = wordOf(word); // the word's entry
  if (entry?.rime === undefined) return []; // a word without a family rhymes with nothing here
  return WORDS.filter((w) => w.rime === entry.rime && w.word !== word).map((w) => w.word); // the rest of its family
}

/** The keyword picture for each letter (R07 Letter Garden): a word that starts with the letter's sound. */
export const LETTER_KEYWORD: Readonly<Record<string, string>> = {
  a: "apple", b: "bus", c: "cat", d: "dog", e: "elephant", f: "fan", g: "goat", h: "hat", i: "igloo", j: "jam", // a to j
  k: "kangaroo", l: "log", m: "map", n: "net", o: "octopus", p: "pig", q: "queen", r: "rabbit", s: "sun", t: "tiger", // k to t
  u: "umbrella", v: "van", w: "web", x: "fox", y: "yam", z: "zebra", // u to z (x is heard at the end, as in fox)
};
