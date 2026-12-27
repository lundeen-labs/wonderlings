/**
 * R05 Sound Boxes (Elkonin boxes; RF.K.2.d, RF.1.2.d), Box Bridge in Word Waterfall. The word's picture, a row
 * of five boxes (more than any CVC word needs, so the row does not give the count away) and a tray of
 * counters. Tapping the tray, or an empty box, pushes one counter into the next empty box; tapping a filled box
 * takes its counter back. Done commits `{ kind: "beats", count }` (one counter per sound); Done on an
 * untouched board only reminds the child and commits nothing.
 */

import { useState } from "react"; // React's local state hook
import DoneButton from "../../game/DoneButton"; // the shared golden Done button
import { LiveRegion, OKABE_BLUE, WordPicture, cardButton, isStill, wiggle } from "./shared"; // the shared board pieces
import type { ReadingBoardProps, SoundBoxItem } from "./types"; // the board props and its item type

/** How many boxes the row shows: five, more than the three sounds of any CVC word. */
export const BOX_COUNT = 5; // fixed so the number of boxes never hints at the answer

/** "1 counter" or "3 counters": the count with its word. Input: the count. Output: the phrase. */
function countersPhrase(count: number): string { // the counter count in words
  return `${count} ${count === 1 ? "counter" : "counters"}`; // singular for one, plural otherwise
}

/**
 * The Sound Boxes board. Keyed by item id so a new item starts with empty boxes. Inputs: the sound_boxes
 * item, the commit callback and the motion and celebration switches. Output: the board.
 */
export default function SoundBoxes(props: ReadingBoardProps<SoundBoxItem>) { // the component: its props come from ReadingBoardProps
  return <SoundBoxesBoard key={props.item.id} {...props} />; // fresh empty boxes for every item
}

/**
 * The board itself. Side effects: calls `onAnswer` when Done is pressed after a counter has moved;
 * announces every change in the live region.
 */
function SoundBoxesBoard({ item, onAnswer, reducedMotion, calmMode = false, celebrating = false }: ReadingBoardProps<SoundBoxItem>) { // the component: its props come from ReadingBoardProps
  const still = isStill(reducedMotion, calmMode); // no motion under reduced motion or calm mode
  const [filled, setFilled] = useState<boolean[]>(() => Array.from({ length: BOX_COUNT }, () => false)); // which boxes hold a counter
  const [touched, setTouched] = useState(false); // true once any counter has moved
  const [message, setMessage] = useState(""); // what the live region last said
  const count = filled.filter(Boolean).length; // how many counters are in the boxes
  const nextEmpty = filled.indexOf(false); // the first empty box, or -1 when every box is full

  /** Push one counter into the next empty box and announce it. Does nothing when the row is full. */
  const push = () => { // pushes a counter
    if (celebrating) return; // the celebration beat takes no input
    if (nextEmpty === -1) { // every box already holds a counter
      setMessage("All boxes are full"); // say why nothing moved
      return; // nothing to push
    }
    setFilled(filled.map((f, i) => f || i === nextEmpty)); // fill the next empty box
    setTouched(true); // the board has been played
    setMessage(`${countersPhrase(count + 1)} in the boxes`); // "2 counters in the boxes"
  };

  /** Tap on a box: a filled box gives its counter back, an empty box takes the next counter. Input: box index. */
  const tapBox = (index: number) => { // handles a tap on one box
    if (celebrating) return; // the celebration beat takes no input
    if (!filled[index]) { // an empty box: same as tapping the tray
      push(); // the counter goes into the next empty box
      return; // done with this tap
    }
    setFilled(filled.map((f, i) => f && i !== index)); // empty this box
    setTouched(true); // the board has been played
    setMessage(`${countersPhrase(count - 1)} in the boxes`); // "1 counter in the boxes"
  };

  /** Commit the counter count, or remind the child to push counters when the board is untouched. */
  const done = () => { // commits, or reminds
    if (celebrating) return; // the celebration beat takes no input
    if (!touched) { // Done before any counter moved: commit nothing
      setMessage("Push a counter first"); // a short reminder instead of a graded miss
      return; // nothing is committed
    }
    onAnswer({ kind: "beats", count }); // the answer shape gradeReading reads for sound_boxes
  };

  return ( // the board's markup
    // Board root: a centred column holding the picture, the box row, the tray and Done.
    <div data-testid="sound-boxes" data-celebrating={celebrating ? "true" : "false"} className="flex flex-col items-center gap-5 text-jg-ink"> {/* the board's frame */}
      {/* Card holding the word's picture. */}
      <div className="rounded-[28px] border-[3px] border-jg-ink bg-white p-3 shadow-[0_6px_0_var(--color-jg-ink)]"> {/* the picture card's frame */}
        {/* The picture of the word whose sounds are pushed. */}
        <WordPicture word={item.word} size={160} /> {/* the word whose sounds are pushed */}
      </div>
      {/* Row of five sound boxes, one button each. */}
      <fieldset data-testid="sound-box-row" className="m-0 flex flex-wrap justify-center gap-2 border-0 p-0"> {/* a named group of buttons */}
        {/* Screen-reader name for the row. */}
        <legend className="sr-only">Sound boxes</legend> {/* names the row for screen readers */}
        {filled.map((full, i) => ( // one button per box
          <button // a real button: tap, Enter and Space all press it
            key={i} // boxes are fixed places, so the index is their identity
            type="button" // never submits a form
            data-testid={`sound-box-${i}`} // a stable hook for tests and the player
            data-filled={full ? "true" : "false"} // whether it holds a counter, for tests
            aria-label={full ? `Box ${i + 1}, counter in it. Tap to take it back` : `Box ${i + 1}, empty`} // the state in words
            disabled={celebrating} // no input through the celebration beat
            onClick={() => tapBox(i)} // tap or Enter/Space on a box
            className={cardButton(still, `h-16 w-16 rounded-[14px] ${full ? "border-solid" : "border-dashed"}`)} // a solid outline when full, dashed when empty (shape, not colour)
            {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
          >
            {/* The counter drawn inside a filled box. */}
            {full && <span aria-hidden="true" className={`block h-10 w-10 rounded-full border-[3px] border-jg-ink ${still ? "" : "jg-pop"}`} style={{ background: OKABE_BLUE }} /> /* the counter */}
          </button>
        ))}
      </fieldset>
      <button // a real button: tap, Enter and Space all press it
        type="button" // never submits a form
        data-testid="sound-box-tray" // a stable hook for tests and the player
        aria-label={`Push a counter. ${countersPhrase(BOX_COUNT - count)} left`} // what it does and what is left
        disabled={celebrating} // no input through the celebration beat
        onClick={push} // tap or Enter/Space pushes one counter
        className={cardButton(still, "min-w-40 flex-row flex-wrap gap-2 bg-jg-mint px-4")} // the counter tray
        {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
      >
        {Array.from({ length: BOX_COUNT - count }, (_, i) => ( // one dot per counter left in the tray
          <span key={i} aria-hidden="true" className="block h-8 w-8 rounded-full border-[3px] border-jg-ink" style={{ background: OKABE_BLUE }} /> // one waiting counter
        ))}
        {/* The tray's word label. */}
        <span className="text-xl font-black">Push</span> {/* the tray's word label */}
      </button>
      {/* Done commits the counter count. */}
      <DoneButton testId="sound-box-done" onClick={done} disabled={celebrating} /> {/* commits the counter count */}
      {/* Live region that announces each change. */}
      <LiveRegion message={message} testId="sound-box-live" /> {/* announces "2 counters in the boxes" */}
    </div>
  );
}
