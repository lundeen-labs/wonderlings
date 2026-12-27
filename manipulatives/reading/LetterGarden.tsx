/**
 * R07 Letter Garden (RF.K.1.d, RF.K.3.a), in Alphabet Orchard. The letter stands large in upper and lower case
 * (in the app font, Atkinson Hyperlegible); three keyword pictures are big buttons under it, in an order fixed
 * by the item id. Tapping one commits `{ kind: "pick", word }` at once. The pictures carry no printed word, so
 * the child matches by sound, not by spotting the letter. The board never grades.
 */

import { useState } from "react"; // React's local state hook
import { LiveRegion, WordPicture, cardButton, isStill, orderById, wiggle } from "./shared"; // the shared board pieces
import type { LetterMatchItem, ReadingBoardProps } from "./types"; // the board props and its item type

/**
 * The Letter Garden board. Inputs: the letter_match item, the commit callback and the motion and celebration
 * switches. Output: the board. Side effects: calls `onAnswer` once per tap; announces the pick politely.
 */
export default function LetterGarden({ item, onAnswer, reducedMotion, calmMode = false, celebrating = false }: ReadingBoardProps<LetterMatchItem>) { // the component: its props come from ReadingBoardProps
  const still = isStill(reducedMotion, calmMode); // no motion under reduced motion or calm mode
  const options = orderById(item.id, item.options); // the id's fixed order, so the keyword is not always first
  const [message, setMessage] = useState(""); // what the live region last said

  /** Commit one keyword picture as the answer and announce it. Input: the word tapped. */
  const pick = (word: string) => { // commits a picked word
    if (celebrating) return; // the celebration beat takes no input
    setMessage(`You picked ${word}`); // tell a screen reader what was chosen
    onAnswer({ kind: "pick", word }); // the answer shape gradeReading reads for letter_match
  };

  return ( // the board's markup
    <div data-testid="letter-garden" data-celebrating={celebrating ? "true" : "false"} className="flex flex-col items-center gap-6 text-jg-ink"> {/* the board's frame */}
      <p data-testid="garden-letter" className="m-0 flex items-baseline gap-6 rounded-[32px] border-[3px] border-jg-ink bg-white px-10 py-2 font-sans font-black leading-none shadow-[0_6px_0_var(--color-jg-ink)]"> {/* the big letter's card */}
        <span aria-hidden="true" className="text-[112px]">{item.letter.toUpperCase()}</span> {/* the capital letter */}
        <span aria-hidden="true" className="text-[112px]">{item.letter}</span> {/* the small letter */}
        <span className="sr-only">The letter {item.letter}</span> {/* one clear name for screen readers */}
      </p>
      <fieldset aria-label={`Pictures for the letter ${item.letter}`} className="m-0 flex flex-wrap justify-center gap-4 border-0 p-0"> {/* a named group of buttons */}
        {options.map((word) => ( // one button per option, in the fixed order
          <button // a real button: tap, Enter and Space all press it
            key={word} // keyword words are unique within an item
            type="button" // never submits a form
            data-testid={`letter-option-${word}`} // a stable hook for tests and the player
            aria-label={word} // the accessible name is the word, never the picture alone
            disabled={celebrating} // no input through the celebration beat
            onClick={() => pick(word)} // tap or Enter/Space commits this word
            className={cardButton(still, "min-h-32 min-w-32")} // a big card, still when motion is off
            {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
          >
            <WordPicture word={word} size={112} /> {/* the keyword's picture */}
          </button>
        ))}
      </fieldset>
      <LiveRegion message={message} testId="letter-live" /> {/* announces the pick */}
    </div>
  );
}
