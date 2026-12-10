/**
 * R04 Sound Sort (RF.K.2.d, RF.1.2.c), Sound Pools in Word Waterfall. Four picture cards and one basket:
 * tapping a card on the shelf puts it in the basket, tapping a card in the basket takes it out, so the board
 * works by tap and by keyboard alike (focus follows the card it moved). Done commits
 * `{ kind: "basket", words }`; Done on an untouched board only reminds the child and commits nothing.
 */

import { useEffect, useRef, useState } from "react"; // React's effect, ref and state hooks
import DoneButton from "../../game/DoneButton"; // the shared golden Done button
import { LiveRegion, WordPicture, cardButton, isStill, orderById, wiggle } from "./shared"; // the shared board pieces
import type { ReadingBoardProps, SoundSortItem } from "./types"; // the board props and its item type

const PLACE_WORD = ["start", "middle", "end"] as const; // where the sound is listened for, by place index

/**
 * The Sound Sort board. Keyed by item id so a new item starts with an empty basket. Inputs: the
 * sound_sort item, the commit callback and the motion and celebration switches. Output: the board.
 */
export default function SoundSort(props: ReadingBoardProps<SoundSortItem>) { // the component: its props come from ReadingBoardProps
  return <SoundSortBoard key={props.item.id} {...props} />; // a fresh basket for every item
}

/**
 * The board itself. Side effects: calls `onAnswer` when Done is pressed after a card has moved; announces
 * every move; moves keyboard focus to the card that was just moved (its button is rebuilt in its new place).
 */
function SoundSortBoard({ item, onAnswer, reducedMotion, calmMode = false, celebrating = false }: ReadingBoardProps<SoundSortItem>) { // the component: its props come from ReadingBoardProps
  const still = isStill(reducedMotion, calmMode); // no motion under reduced motion or calm mode
  const cards = orderById(item.id, item.words); // the id's fixed card order on the shelf
  const [basket, setBasket] = useState<string[]>([]); // the words in the basket, in the order they went in
  const [touched, setTouched] = useState(false); // true once any card has moved
  const [message, setMessage] = useState(""); // what the live region last said
  const [focusWord, setFocusWord] = useState<string | null>(null); // the card to give focus to after a move
  const buttons = useRef(new Map<string, HTMLButtonElement>()); // each card's current button, by word

  // biome-ignore lint/correctness/useExhaustiveDependencies: `basket` is the trigger: refocus after each move renders
  useEffect(() => { // after a move, put focus where it belongs
    if (focusWord !== null) buttons.current.get(focusWord)?.focus(); // keep focus on the card that moved
  }, [focusWord, basket]); // runs after each move has rendered

  /** Put a card in the basket, or take it out, and announce it. Input: the card's word. */
  const toggle = (word: string) => { // moves a card in or out of the basket
    if (celebrating) return; // the celebration beat takes no input
    const inBasket = basket.includes(word); // where the card is now
    setBasket(inBasket ? basket.filter((w) => w !== word) : [...basket, word]); // move it to the other side
    setTouched(true); // the board has been played
    setMessage(inBasket ? `${word} out of the basket` : `${word} in the basket`); // "cat in the basket"
    setFocusWord(word); // focus follows the card
  };

  /** Commit the basket, or remind the child to sort when the board is untouched. */
  const done = () => { // commits, or reminds
    if (celebrating) return; // the celebration beat takes no input
    if (!touched) { // Done before any card moved: commit nothing
      setMessage("Put pictures in the basket first"); // a short reminder instead of a graded miss
      return; // nothing is committed
    }
    onAnswer({ kind: "basket", words: [...basket] }); // the answer shape gradeReading reads for sound_sort
  };

  /** One card's button, in whichever place it is. Input: the word. Output: the button. */
  const card = (word: string) => ( // renders one card
    <button // a real button: tap, Enter and Space all press it
      key={word} // card words are unique within an item
      ref={(el) => { // remember the live button so focus can follow a move
        if (el) buttons.current.set(word, el); // the card is on screen: keep its button
        else buttons.current.delete(word); // the button left the screen: forget it
      }}
      type="button" // never submits a form
      data-testid={`sort-card-${word}`} // a stable hook for tests and the player
      data-in-basket={basket.includes(word) ? "true" : "false"} // where the card is, for tests
      aria-label={word} // the accessible name is the word, never the picture alone
      disabled={celebrating} // no input through the celebration beat
      onClick={() => toggle(word)} // tap or Enter/Space moves the card
      className={cardButton(still, `min-h-28 min-w-28 ${basket.includes(word) && !still ? "jg-pop" : ""}`)} // a big card; pops into the basket when motion is on
      {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
    // end of the button's attributes
    >
      <WordPicture word={word} size={88} /> {/* the card's picture */}
    </button>
  );

  return ( // the board's markup
    <div data-testid="sound-sort" data-celebrating={celebrating ? "true" : "false"} className="flex flex-col items-center gap-5 text-jg-ink"> {/* the board's frame */}
      <p className="sr-only">Listen to the {PLACE_WORD[item.place]} of each word.</p> {/* where to listen, for screen readers */}
      <fieldset data-testid="sort-shelf" className="m-0 flex min-h-32 flex-wrap justify-center gap-4 border-0 p-0"> {/* a named group of buttons */}
        <legend className="sr-only">Pictures</legend> {/* names the shelf for screen readers */}
        {cards.filter((w) => !basket.includes(w)).map(card) /* the cards still on the shelf, in the fixed order */}
      </fieldset>
      <fieldset // the basket: a named group of cards
        data-testid="sort-basket" // a stable hook for tests and the player
        className="m-0 flex min-h-36 w-full max-w-xl flex-wrap items-center justify-center gap-4 rounded-[32px] border-[4px] border-dashed border-jg-ink bg-jg-peach px-4 pb-4 pt-2" // a dashed basket outline, so the drop place is a shape, not a colour
      // end of the basket fieldset's attributes
      >
        <legend className="flex items-center gap-2 rounded-full border-[3px] border-jg-ink bg-white px-4 py-1 text-xl font-black"> {/* the basket's visible name */}
          <svg aria-hidden="true" focusable="false" width={28} height={22} viewBox="0 0 28 22"> {/* a drawn icon, hidden from screen readers */}
            <path d="M 2,8 H 26 L 22,20 H 6 Z" fill="#FFFFFF" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" /> {/* the basket's body */}
            <path d="M 8,8 Q 14,-2 20,8" fill="none" stroke="currentColor" strokeWidth={2.5} /> {/* the handle */}
          </svg>
          {/* the basket's visible name */}
          Basket
        </legend>
        {basket.length === 0 && <span className="text-lg font-bold">Empty</span> /* says the basket is empty in words */}
        {cards.filter((w) => basket.includes(w)).map(card) /* the cards in the basket, in the same fixed order */}
      </fieldset>
      <DoneButton testId="sort-done" onClick={done} disabled={celebrating} /> {/* commits the basket */}
      <LiveRegion message={message} testId="sort-live" /> {/* announces "cat in the basket" */}
    </div>
  );
}
