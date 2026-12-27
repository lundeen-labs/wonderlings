/**
 * R02 Syllable Claps (RF.K.2.b), Drum Ledge in Word Waterfall. The word's picture and a big drum: each tap
 * on the drum adds one beat mark (a numbered dot in a row, drawn still, so it is safe under reduced motion).
 * Undo takes the last beat back. Done commits `{ kind: "beats", count }`; Done on an untouched board only
 * reminds the child to tap the drum and commits nothing. The board never grades.
 */

import { useState } from "react"; // React's local state hook
import DoneButton from "../../game/DoneButton"; // the shared golden Done button
import { PALETTE } from "../../game/palette"; // the jungle palette
import { LiveRegion, OKABE_BLUE, WordPicture, cardButton, isStill, wiggle } from "./shared"; // the shared board pieces
import type { ReadingBoardProps, SyllableClapItem } from "./types"; // the board props and its item type

/** The most beats the row can hold: the bank's longest word has four, so eight leaves room to overshoot. */
const MAX_BEATS = 8; // a cap so the row of marks stays on one or two lines

/** "1 beat" or "3 beats": the count with its word. Input: the count. Output: the phrase. */
function beatsPhrase(count: number): string { // the beat count in words
  return `${count} ${count === 1 ? "beat" : "beats"}`; // singular for one, plural otherwise
}

/**
 * The Syllable Claps board. Keyed by item id so a new item starts with an empty row. Inputs: the
 * syllable_clap item, the commit callback and the motion and celebration switches. Output: the board.
 */
export default function SyllableClaps(props: ReadingBoardProps<SyllableClapItem>) { // the component: its props come from ReadingBoardProps
  return <SyllableClapsBoard key={props.item.id} {...props} />; // a fresh row of beats for every item
}

/**
 * The board itself. Side effects: calls `onAnswer` when Done is pressed after at least one drum tap;
 * announces every change in the live region.
 */
function SyllableClapsBoard({ item, onAnswer, reducedMotion, calmMode = false, celebrating = false }: ReadingBoardProps<SyllableClapItem>) { // the component: its props come from ReadingBoardProps
  const still = isStill(reducedMotion, calmMode); // no motion under reduced motion or calm mode
  const [beats, setBeats] = useState(0); // how many times the drum has been tapped (net of undo)
  const [touched, setTouched] = useState(false); // true once the drum has been tapped at all
  const [message, setMessage] = useState(""); // what the live region last said

  /** Add one beat (up to the cap) and announce the new count. */
  const tapDrum = () => { // adds a beat
    if (celebrating) return; // the celebration beat takes no input
    const count = Math.min(MAX_BEATS, beats + 1); // one more beat, never past the cap
    setBeats(count); // show the new mark
    setTouched(true); // the board has been played
    setMessage(beatsPhrase(count)); // "2 beats"
  };

  /** Take the last beat back and announce the new count. */
  const undo = () => { // takes a beat back
    if (celebrating || beats === 0) return; // nothing to take back, or no input allowed
    const count = beats - 1; // one beat fewer
    setBeats(count); // remove the last mark
    setMessage(beatsPhrase(count)); // "1 beat"
  };

  /** Commit the beat count, or remind the child to tap the drum when the board is untouched. */
  const done = () => { // commits, or reminds
    if (celebrating) return; // the celebration beat takes no input
    if (!touched) { // Done before any tap: commit nothing
      setMessage("Tap the drum first"); // a short reminder instead of a graded miss
      return; // nothing is committed
    }
    onAnswer({ kind: "beats", count: beats }); // the answer shape gradeReading reads for syllable_clap
  };

  return ( // the board's markup
    <div data-testid="syllable-claps" data-celebrating={celebrating ? "true" : "false"} className="flex flex-col items-center gap-5 text-jg-ink"> {/* the board's frame */}
      <div className="rounded-[28px] border-[3px] border-jg-ink bg-white p-3 shadow-[0_6px_0_var(--color-jg-ink)]"> {/* the board's frame */}
        <WordPicture word={item.word} size={160} /> {/* the word whose beats are clapped */}
      </div>
      <button // a real button: tap, Enter and Space all press it
        type="button" // never submits a form
        data-testid="clap-drum" // a stable hook for tests and the player
        aria-label={`Drum. Tap once for each beat of ${item.word}`} // says what the drum is for
        disabled={celebrating} // no input through the celebration beat
        onClick={tapDrum} // tap or Enter/Space adds a beat
        className={cardButton(still, "min-h-28 min-w-40 bg-jg-peach")} // a big drum target
        {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
      >
        <svg aria-hidden="true" focusable="false" width={96} height={72} viewBox="0 0 96 72"> {/* a drawn icon, hidden from screen readers */}
          <ellipse cx={48} cy={18} rx={40} ry={12} fill="#FFFFFF" stroke="currentColor" strokeWidth={4} /> {/* the drum head */}
          <path d="M 8,18 V 52 A 40,12 0 0 0 88,52 V 18" fill={PALETTE.orange} stroke="currentColor" strokeWidth={4} /> {/* the drum body */}
          <path d="M 20,30 L 36,62 M 76,30 L 60,62" stroke="currentColor" strokeWidth={3} /> {/* the lacing */}
        </svg>
        <span className="text-xl font-black">Tap</span> {/* the drum's word label */}
      </button>
      <ol data-testid="beat-marks" aria-label={beatsPhrase(beats)} className="m-0 flex min-h-16 list-none flex-wrap justify-center gap-3 p-0"> {/* the numbered row of beat marks */}
        {Array.from({ length: beats }, (_, i) => ( // one numbered mark per beat
          <li key={i} data-testid="beat-mark" className="flex flex-col items-center"> {/* one beat mark */}
            <span aria-hidden="true" className={`block h-10 w-10 rounded-full border-[3px] border-jg-ink ${still ? "" : "jg-pop"}`} style={{ background: OKABE_BLUE }} /> {/* the dot */}
            <span className="text-lg font-black">{i + 1}</span> {/* its number, so the count is read, not guessed from colour */}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-center gap-4"> {/* the board's frame */}
        <button // a real button: tap, Enter and Space all press it
          type="button" // never submits a form
          data-testid="clap-undo" // a stable hook for tests and the player
          aria-label="Undo one beat" // says exactly what it does
          disabled={celebrating} // no input through the celebration beat
          onClick={undo} // takes the last beat back
          className={cardButton(still, "min-w-28 flex-row px-5 text-xl font-black")} // a big secondary control
          {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
        >
          <span aria-hidden="true">↶</span> {/* the undo arrow */}
          Undo
        </button>
      </div>
      <DoneButton testId="clap-done" onClick={done} disabled={celebrating} /> {/* commits the beat count */}
      <LiveRegion message={message} testId="clap-live" /> {/* announces "2 beats" */}
    </div>
  );
}
