/**
 * R01 Rhyme Pairs (RF.K.2.a), Rhyme Rocks in Word Waterfall. The target word's picture sits large at the top;
 * the three option pictures are big buttons under it, in an order fixed by the item id. Tapping one commits
 * `{ kind: "pick", word }` at once (no Done button). The board never grades.
 */

import { useState } from "react"; // React's local state hook
import { LiveRegion, WordPicture, cardButton, isStill, orderById, wiggle } from "./shared"; // the shared board pieces
import type { ReadingBoardProps, RhymePairItem } from "./types"; // the board props and its item type

/**
 * The Rhyme Pairs board. Inputs: the rhyme_pair item, the commit callback and the motion and celebration
 * switches. Output: the board. Side effects: calls `onAnswer` once per tap; announces the pick politely.
 */
export default function RhymePairs({ item, onAnswer, reducedMotion, calmMode = false, celebrating = false }: ReadingBoardProps<RhymePairItem>) { // the component: its props come from ReadingBoardProps
  const still = isStill(reducedMotion, calmMode); // no motion under reduced motion or calm mode
  const options = orderById(item.id, item.options); // the id's fixed order, so the rhyme is not always first
  const [message, setMessage] = useState(""); // what the live region last said

  /** Commit one option word as the answer and announce it. Input: the word tapped. */
  const pick = (word: string) => { // commits a picked word
    if (celebrating) return; // the celebration beat takes no input
    setMessage(`You picked ${word}`); // tell a screen reader what was chosen
    onAnswer({ kind: "pick", word }); // the answer shape gradeReading reads for rhyme_pair
  };

  return ( // the board's markup
    <div data-testid="rhyme-pairs" data-celebrating={celebrating ? "true" : "false"} className="flex flex-col items-center gap-6 text-jg-ink"> {/* the board's frame */}
      <figure data-testid="rhyme-target" className="m-0 flex flex-col items-center rounded-[28px] border-[3px] border-jg-ink bg-white p-3 shadow-[0_6px_0_var(--color-jg-ink)]"> {/* the target picture's card */}
        <WordPicture word={item.target} size={180} /> {/* the word to rhyme with, drawn large */}
        <figcaption className="sr-only">Rhymes with {item.target}?</figcaption> {/* names the target for screen readers */}
      </figure>
      <fieldset aria-label={`Pictures to rhyme with ${item.target}`} className="m-0 flex flex-wrap justify-center gap-4 border-0 p-0"> {/* a named group of buttons */}
        {options.map((word) => ( // one button per option, in the fixed order
          <button // a real button: tap, Enter and Space all press it
            key={word} // option words are unique within an item
            type="button" // never submits a form
            data-testid={`rhyme-option-${word}`} // a stable hook for tests and the player
            aria-label={word} // the accessible name is the word, never the picture alone
            disabled={celebrating} // no input through the celebration beat
            onClick={() => pick(word)} // tap or Enter/Space commits this word
            className={cardButton(still, "min-h-32 min-w-32")} // a big card, still when motion is off
            {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
          >
            <WordPicture word={word} size={112} /> {/* the option's picture */}
          </button>
        ))}
      </fieldset>
      <LiveRegion message={message} testId="rhyme-live" /> {/* announces the pick */}
    </div>
  );
}
