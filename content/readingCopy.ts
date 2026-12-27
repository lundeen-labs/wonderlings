/**
 * What the reading guides say for each Wave B item: the ask, the process praise and the four-rung hint ladder.
 * Pure functions of the item and the word bank. Sounds are named through words ("the sound at the start of
 * sun"), never spelled as symbols, because a speech engine reads "/m/" wrongly; the phoneme clips of the
 * Wave B phoneme bank say the bare sounds where a board needs them. The ladder keeps the math contract: nudge,
 * strategy and narrowed never give the answer; only worked does, ending with "Now you try."
 */

import type { HintStep } from "../core/types"; // the hint step names (nudge, strategy, narrowed, worked)
import { LETTER_KEYWORD, phonemesOf, rhymesWith, wordOf } from "./wordBank"; // word-bank lookups: letter keywords, phonemes, rhymes, word records
import type { ReadingItem } from "./readingKinds"; // the reading item shapes, one per kind

/** One hint rung: what is said, and what is shown. */
export interface ReadingHint {
  speech: string; // what the guide says aloud for this rung
  caption: string; // the short text shown on screen for this rung
}

const PLACE_WORD = ["start", "middle", "end"] as const; // where a sound sits in a CVC word, by index

/** A word that has `sound` at `place`, to name the sound by ("the sound at the start of sun"). */
function exampleWord(item: Extract<ReadingItem, { type: "sound_sort" }>): string {
  return item.words.find((w) => phonemesOf(w)[item.place] === item.sound) ?? item.words[0]; // one of the right words
}

/** The guide's ask for a reading item. */
export function readingAsk(item: ReadingItem): string {
  switch (item.type) { // pick the ask by item kind
    case "rhyme_pair": // rhyme pair: ask which picture rhymes with the target
      return `Listen: ${item.target}. Which picture rhymes with ${item.target}?`; // returns the rhyme-pair ask
    case "syllable_clap": // syllable clap: ask for one drum tap per beat
      return `Let's clap ${item.word}! Tap the drum once for each beat.`; // returns the syllable-clap ask
    case "sound_sort": // sound sort: ask for pictures sharing a sound at a place
      return `Find the pictures with the same sound at the ${PLACE_WORD[item.place]} as ${exampleWord(item)}.`; // returns the sound-sort ask, naming the sound through an example word
    case "sound_boxes": // sound boxes: ask for one counter per sound
      return `Say ${item.word} slowly. Push one counter for each sound you hear.`; // returns the sound-boxes ask
    case "letter_match": // letter match: ask for the picture that starts with the letter's sound
      return `This is the letter ${item.letter}. Which picture starts with its sound?`; // returns the letter-match ask
    case "tile_build": // tile build: ask for the letter tiles in order
      return `Let's build ${item.word}! Put the letter tiles in order.`; // returns the tile-build ask
  }
}

/** Process praise after a correct answer: it names what the child did. */
export function readingPraise(item: ReadingItem, firstTry: boolean): string {
  const lead = firstTry ? "Good listening! " : "You kept trying! "; // the work, or the persistence
  switch (item.type) { // pick the praise by item kind
    case "rhyme_pair": // rhyme pair praise
      // praise naming the target and the option that rhymes with it
      return `${lead}${item.target} and ${rhymesWith(item.target).find((w) => item.options.includes(w))} rhyme. They end the same.`;
    case "syllable_clap": // syllable clap praise
      return `${lead}${wordOf(item.word)!.syllables.join(", ")}. You heard every beat.`; // praise listing the word's syllables
    case "sound_sort": // sound sort praise
      return `${lead}You found the same sound at the ${PLACE_WORD[item.place]}.`; // praise naming the place where the sound matched
    case "sound_boxes": // sound boxes praise
      return `${lead}${item.word} has ${phonemesOf(item.word).length} sounds, one in each box.`; // praise stating how many sounds the word has
    case "letter_match": // letter match praise
      return `${lead}${LETTER_KEYWORD[item.letter]} starts with the sound of ${item.letter}.`; // praise tying the keyword to the letter's sound
    case "tile_build": // tile build praise
      return `${lead}You built ${item.word}, one sound at a time.`; // praise for building the word sound by sound
  }
}

/** The four-rung hint ladder for a reading item. */
export function readingHints(item: ReadingItem): Record<HintStep, ReadingHint> {
  /** Builds one hint rung from its spoken line and its on-screen caption; returns a ReadingHint; changes nothing. */
  const r = (speech: string, caption: string): ReadingHint => ({ speech, caption }); // one rung
  switch (item.type) { // pick the ladder by item kind
    case "rhyme_pair": { // rhyme pair ladder
      const rhyme = item.options.find((o) => rhymesWith(item.target).includes(o))!; // the answer
      return { // the four rungs for a rhyme pair
        // nudge: ask to repeat the target and listen to its end
        nudge: r(`Say ${item.target} again. Listen to its end.`, "Listen to the end of the word."),
        // strategy: explain that rhymes share an ending
        strategy: r("Rhyming words end with the same sound. The start can change.", "Rhymes end the same."),
        // narrowed: name the shared ending without naming the answer
        narrowed: r(`${item.target} ends with ${item.target.slice(1)}. Which word ends with ${item.target.slice(1)} too?`, `Ends with -${item.target.slice(1)}?`),
        // worked: say the target and its rhyme, then hand back to the child
        worked: r(`Watch: ${item.target}, ${rhyme}. They both end with ${item.target.slice(1)}. Now you try.`, `${item.target} and ${rhyme} rhyme. Now you try!`),
      };
    }
    case "syllable_clap": { // syllable clap ladder
      const beats = wordOf(item.word)!.syllables; // the word's beats
      return { // the four rungs for a syllable clap
        // nudge: say the word slowly
        nudge: r(`Say ${item.word} slowly, like a robot.`, "Say it slowly."),
        // strategy: use the chin-drop trick to feel each beat
        strategy: r("Put your hand under your chin. Each time your chin drops, that is a beat.", "Each chin drop is a beat."),
        // narrowed: give the first beat
        narrowed: r(`Listen to the start: ${beats[0]}. What comes next?`, `It starts: ${beats[0]}.`),
        // worked: say all beats and the count, then hand back to the child
        worked: r(`Watch: ${beats.join(", ")}. That is ${beats.length} ${beats.length === 1 ? "beat" : "beats"}. Now you try.`, `${beats.join(" - ")}: ${beats.length}. Now you try!`),
      };
    }
    case "sound_sort": { // sound sort ladder
      const key = item.words.filter((w) => phonemesOf(w)[item.place] === item.sound); // the answer
      return { // the four rungs for a sound sort
        // nudge: listen to each picture's sound at the place
        nudge: r(`Say each picture's name. Listen to its ${PLACE_WORD[item.place]}.`, `Listen to the ${PLACE_WORD[item.place]}.`),
        // strategy: stretch each word and stop at that place
        strategy: r(`Stretch each word slowly and stop at its ${PLACE_WORD[item.place]} sound.`, "Stretch it slowly."),
        // narrowed: give one right word and ask for one more
        narrowed: r(`${exampleWord(item)} is one of them. Find one more.`, `${exampleWord(item)} is one.`),
        // worked: name all matching words, then hand back to the child
        worked: r(`Watch: ${key.join(" and ")} have the same ${PLACE_WORD[item.place]} sound. Now you try.`, `${key.join(", ")}. Now you try!`),
      };
    }
    case "sound_boxes": // sound boxes ladder
      return { // the four rungs for sound boxes
        // nudge: say the word very slowly
        nudge: r(`Say ${item.word} very slowly.`, "Say it slowly."),
        // strategy: count sounds, not letters
        strategy: r("Push one counter for each sound, not for each letter.", "One counter per sound."),
        // narrowed: start with the first sound and its counter
        narrowed: r(`Start with the first sound of ${item.word}. Push one counter. Then the next sound.`, "First sound, then the next."),
        // worked: state the sound count equals the counter count, then hand back to the child
        worked: r(`Watch: ${item.word} has ${phonemesOf(item.word).length} sounds, so ${phonemesOf(item.word).length} counters. Now you try.`, `${phonemesOf(item.word).length} sounds, ${phonemesOf(item.word).length} counters. Now you try!`),
      };
    case "letter_match": // letter match ladder
      return { // the four rungs for a letter match
        // nudge: look at the letter and think of its sound
        nudge: r(`Look at the letter ${item.letter}. Think of its sound.`, `The letter ${item.letter}.`),
        // strategy: say each picture's name and hear its first sound
        strategy: r("Say each picture's name. Listen to the first sound.", "Listen to the first sound."),
        // narrowed: rule out one wrong picture (the far-letter keyword, options[2])
        narrowed: r(`It is not the ${item.options[2]}. Which one is it?`, `Not the ${item.options[2]}.`),
        // worked: pair the keyword with the letter, then hand back to the child
        worked: r(`Watch: ${LETTER_KEYWORD[item.letter]} goes with the letter ${item.letter}. Now you try.`, `${item.letter}: ${LETTER_KEYWORD[item.letter]}. Now you try!`),
      };
    case "tile_build": // tile build ladder
      return { // the four rungs for a tile build
        nudge: r(`Say ${item.word} slowly.`, "Say it slowly."), // nudge: say the word slowly
        strategy: r("Find the tile for each sound, first sound first.", "One tile per sound, in order."), // strategy: one tile per sound, first sound first
        // narrowed: give the first tile
        narrowed: r(`The first tile is ${item.word[0]}. What comes next?`, `Start with ${item.word[0]}.`),
        // worked: spell the word letter by letter, then hand back to the child
        worked: r(`Watch: ${[...item.word].join(", ")} makes ${item.word}. Now you try.`, `${[...item.word].join(" - ")}. Now you try!`),
      };
  }
}
