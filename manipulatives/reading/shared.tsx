/**
 * Pieces the six reading boards share: the deterministic option order (a tiny string hash, never
 * Math.random), the word picture, the polite live region, the motion switch and the button styles.
 * Colour never carries meaning here: every state is also told by shape, an icon or words.
 */

import { wordOf } from "../../content/wordBank"; // the word bank lookup, for each word's picture id

/** Okabe-Ito blue: the counter and beat-mark fill, readable for every colour vision. */
export const OKABE_BLUE = "#0072B2"; // the Okabe-Ito blue hex code

/**
 * Hash a string to an unsigned 32-bit number (FNV-1a). Input: any string (an item id). Output: the hash.
 * Pure: the same id always gives the same number, so an item's option order never changes between visits.
 */
export function hashId(id: string): number { // FNV-1a over the id's characters
  let hash = 0x811c9dc5; // the FNV-1a 32-bit offset basis
  for (let i = 0; i < id.length; i += 1) { // walk every character of the id
    hash ^= id.charCodeAt(i); // mix the character's code into the hash
    hash = Math.imul(hash, 0x01000193) >>> 0; // multiply by the FNV prime, kept to 32 unsigned bits
  }
  return hash; // the finished hash
}

/**
 * Order a list by an item id: a Fisher-Yates shuffle driven by a small seeded generator (mulberry32)
 * seeded with the id's hash. Input: the item id and the list. Output: a new list (the input is not changed).
 */
export function orderById<T>(id: string, list: readonly T[]): T[] { // a seeded shuffle keyed by the id
  let seed = hashId(id); // the generator's state starts at the id's hash
  /** The next number in [0, 1) from the seeded generator (mulberry32); advances `seed`. */
  const next = (): number => { // one step of the seeded generator
    seed = (seed + 0x6d2b79f5) >>> 0; // step the state by the mulberry32 increment
    let t = seed; // a working copy of the state
    t = Math.imul(t ^ (t >>> 15), t | 1); // first scramble round
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); // second scramble round
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // fold to 32 bits and scale into [0, 1)
  };
  const out = [...list]; // copy so the caller's list stays as it was
  for (let i = out.length - 1; i > 0; i -= 1) { // Fisher-Yates: from the last place down to the second
    const j = Math.floor(next() * (i + 1)); // pick a place at or before i
    [out[i], out[j]] = [out[j], out[i]]; // swap the two entries
  }
  return out; // the id's fixed order
}

/**
 * The picture file of a word: `public/sprites/words/<picture>.webp`, under the app's base path. Uses the
 * word bank's `picture` field when the word is in the bank (letter keywords such as igloo are pictures
 * named by the word itself). Input: the word. Output: the URL.
 */
export function pictureSrc(word: string): string { // the word's picture URL
  const picture = wordOf(word)?.picture ?? word; // the bank's picture id, or the keyword's own name
  return `${import.meta.env.BASE_URL}sprites/words/${picture}.webp`; // served from public/ under the base path
}

/**
 * A word's picture. Its alt text is the word, so the picture is never the only cue. Input: the word and the
 * square size in pixels. Output: an <img>. Not draggable and not a pointer target (its button is).
 */
export function WordPicture({ word, size }: { word: string; size: number }) { // the picture element
  return ( // the picture markup
    <img // the picture element
      src={pictureSrc(word)} // the word's picture file
      alt={word} // the word itself names the picture
      width={size} // the square's width in pixels
      height={size} // the square's height in pixels
      draggable={false} // a tap board: dragging the image would only fight the tap
      className="pointer-events-none select-none object-contain" // the button around it takes the taps
    />
  );
}

/**
 * The polite live region: screen readers say its text when it changes ("2 beats", "cat in the basket").
 * Input: the message (empty says nothing). Output: a visually hidden paragraph.
 */
export function LiveRegion({ message, testId }: { message: string; testId: string }) { // the polite announcer
  return ( // the announcer markup
    // Announcer paragraph: hidden on screen, spoken politely by screen readers.
    <p aria-live="polite" className="sr-only" data-testid={testId}> {/* the hidden announcer */}
      {/* The latest message. */}
      {message /* the latest change, read aloud by a screen reader */}
    </p>
  );
}

/** True when the board must stay still: reduced motion or calm mode. Input: both switches. */
export function isStill(reducedMotion: boolean, calmMode: boolean): boolean { // the motion switch
  return reducedMotion || calmMode; // either one stops every motion on the board
}

/** A visible focus ring (white inside, ink outside) that reads on white cards and the dark jungle alike. */
export const FOCUS_RING = // the keyboard focus ring classes
  "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:shadow-[0_0_0_8px_var(--color-jg-ink)]"; // two-tone ring on keyboard focus only

/** The hover and press motion a board adds only when motion is allowed. */
export const MOTION = "transition-transform duration-100 hover:scale-105 active:translate-y-1"; // grows on hover, sinks on press

/** The look of a disabled control (the celebration beat): no pointer, faded slightly. */
export const DISABLED = "disabled:cursor-default disabled:opacity-80"; // still visible, plainly not tappable

/**
 * The class list of a big tap target on a white card. Input: whether motion is allowed and extra classes.
 * Output: the class string (every target is at least 56 px in both directions).
 */
export function cardButton(still: boolean, extra = ""): string { // the big tap target's classes
  return [ // the class parts, joined below
    "flex min-h-14 min-w-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-[22px] border-[3px] border-jg-ink bg-white p-2 text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)]", // the card: big, outlined, with a drop shadow
    FOCUS_RING, // keyboard focus is always visible
    DISABLED, // the celebration beat greys nothing out but stops input
    still ? "" : MOTION, // motion only when neither reduced motion nor calm mode is on
    extra, // the caller's own classes
  ].join(" "); // one class string
}

/** The data attribute that lets the app's tap wiggle shake a button, only when motion is allowed. */
export function wiggle(still: boolean): { "data-wiggle"?: "" } { // the tap-wiggle attribute, or none
  return still ? {} : { "data-wiggle": "" }; // the app's useTapWiggle listener looks for this attribute
}
