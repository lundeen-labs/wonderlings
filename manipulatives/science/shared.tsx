/**
 * Pieces the six science boards share: the picture path for a prop sprite, the child-facing name of a thing,
 * the tile button style, the polite live region that announces each change, and the sort board that Habitat
 * Hills and Materials Market are both built on. No grading and no outcome data live here: every outcome a
 * board shows is read from `content/scienceTables.ts` or `scenes/sim/physics.ts` by the board itself.
 */

import { type ReactNode, useCallback, useState } from "react"; // React state and node types
import DoneButton from "../../game/DoneButton"; // the shared big "Done" commit button

/**
 * The URL of a prop sprite. Input: a thing's id from the science tables ("owl", "water", "cart").
 * Returns the path under the app's base URL, e.g. "/sprites/props/owl.webp". No side effects.
 */
export function propSrc(id: string): string {
  return `${import.meta.env.BASE_URL}sprites/props/${id}.webp`; // every science picture lives in public/sprites/props
}

/**
 * The name a child hears and reads for a thing. Input: an id ("prairie_dog"). Returns it in plain words
 * ("prairie dog"). No side effects.
 */
export function thingName(id: string): string {
  return id.replace(/_/g, " "); // ids join words with underscores; the child reads spaces
}

/**
 * The picture of a thing. Inputs: its id, its size in pixels, and optional extra classes and style.
 * Returns an <img> whose alt text is the thing's name, so the picture is never the only cue.
 */
export function Picture({ id, size, className, style }: { id: string; size: number; className?: string; style?: React.CSSProperties }) {
  return <img src={propSrc(id)} alt={thingName(id)} width={size} height={size} draggable={false} className={className} style={{ objectFit: "contain", ...style }} />; // the sprite, named by its alt text
}

/**
 * The look of a tile button. Input: whether it is the chosen one. Returns Tailwind classes: at least 56 px
 * each way, a thick ink border, the shared `jg-btn` focus ring, and a chosen state told by a thicker ring and
 * a lemon fill (the boards always add a shape or word as well, so colour never carries it alone).
 */
export function tileClass(chosen: boolean): string {
  const base = "jg-btn flex min-h-14 min-w-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-[20px] border-[3px] border-jg-ink px-3 py-2 text-lg font-black text-jg-ink disabled:cursor-default disabled:opacity-60"; // size, border, focus ring, disabled look
  return chosen ? `${base} bg-jg-lemon outline-[5px] outline-offset-[-9px] outline-jg-ink outline-dashed` : `${base} bg-white`; // chosen: lemon plus a dashed inner ring
}

/**
 * Whether a board may animate. Inputs: the reduced-motion and calm-mode flags. Returns true only when both
 * are off. No side effects.
 */
export function motionAllowed(reducedMotion: boolean, calmMode: boolean | undefined): boolean {
  return !reducedMotion && !calmMode; // either switch stops movement
}

/**
 * The live announcer. Returns the current message and a function that replaces it. No side effects beyond
 * the component's own state.
 */
export function useAnnouncer(): [string, (message: string) => void] {
  const [message, setMessage] = useState(""); // the last change, said politely by screen readers
  return [message, setMessage]; // read it, and set it
}

/**
 * The polite live region every board shows under its play area. Input: the message. Returns a visible
 * caption (so a child without a screen reader, or with sound off, still gets the words) marked
 * aria-live="polite" so screen readers say each change once.
 */
export function Announcer({ message }: { message: string }) {
  return ( // render the live caption
    // a polite live region so screen readers say each change once
    <p data-testid="science-live" aria-live="polite" className="m-0 min-h-8 text-center text-lg font-bold text-jg-ink">
      {/* the current message */}
      {message}
    </p> // the caption and the live region in one
  );
}

/** What the sort board needs to know about its things and bins. */
export interface SortBoardProps {
  testId: string; // the board's root test id
  things: readonly string[]; // the ids to sort, in the item's order
  bins: readonly string[]; // the bin keys, which are also the values written into `homes`
  binLabel: (bin: string) => string; // the bin's visible word and button name ("forest", "hard")
  binPhrase: (bin: string) => string; // the bin as said in a sentence ("the forest", "the hard bin")
  binIcon: (bin: string) => ReactNode; // a shape that marks the bin besides its word
  thingSize: number; // picture size in the tray, in pixels
  ask: string; // the question shown when a thing is picked ("Where does it live?")
  pickFirst: string; // what is said when a bin is tapped with nothing picked
  onCommit: (homes: Record<string, string>) => void; // called by Done with thing → bin for every thing
  disabled: boolean; // true while celebrating: every control is disabled
}

/**
 * A sort board: a tray of things and a row of bins. The child picks a thing (tap or Enter), then puts it in a
 * bin by tapping the bin or one of the bin buttons beside the picked thing. A placed thing sits in its bin and
 * can be picked again to move it. Done is enabled once every thing is placed and commits the full mapping.
 * Every change is announced. Returns the board; its only side effect is calling `onCommit`.
 */
export function SortBoard({ testId, things, bins, binLabel, binPhrase, binIcon, thingSize, ask, pickFirst, onCommit, disabled }: SortBoardProps) {
  const [homes, setHomes] = useState<Record<string, string>>({}); // thing → bin, for the things placed so far
  const [picked, setPicked] = useState<string | null>(null); // the thing in the child's hand, if any
  const [message, announce] = useAnnouncer(); // the live caption

  /** Pick a thing up, or put it back down when it is already picked. Changes `picked` and announces it. */
  const pick = useCallback(
    (thing: string) => { // pick or drop a thing
      const next = picked === thing ? null : thing; // a second tap drops the choice
      setPicked(next); // remember what is in hand
      announce(next ? `${thingName(thing)} picked. ${ask}` : `${thingName(thing)} put down.`); // say what happened
    },
    [picked, ask, announce], // re-create the callback when these change
  );

  /** Put the picked thing in a bin. Input: the bin. Changes `homes` and `picked`, and announces the move. */
  const place = useCallback(
    (bin: string) => { // put the held thing in a bin
      if (picked === null) { // nothing in hand
        announce(pickFirst); // nothing in hand: say what to do first
        return; // nothing to place
      }
      setHomes((prev) => ({ ...prev, [picked]: bin })); // the picked thing now lives in this bin
      announce(`${thingName(picked)} is in ${binPhrase(bin)}.`); // say where it went
      setPicked(null); // the hand is empty again
    },
    [picked, pickFirst, binPhrase, announce], // re-create the callback when these change
  );

  const allPlaced = things.every((t) => homes[t] !== undefined); // Done needs every thing in a bin
  const tray = things.filter((t) => homes[t] === undefined); // the things still waiting in the tray

  /** One thing's button, in the tray or in a bin. Its accessible name is exactly the thing's name. */
  const thingButton = (thing: string, size: number) => (
    // one button per thing
    <button
      key={thing} // stable React key for the list
      type="button" // plain button, not a submit
      data-testid={`thing-${thing}`} // test hook named by the thing
      aria-label={thingName(thing)} // the accessible name is the thing's name
      aria-pressed={picked === thing} // announce whether it is held
      disabled={disabled} // off while the board is locked
      onClick={() => pick(thing)} // tap picks or drops this thing
      className={tileClass(picked === thing)} // highlight style when held
    >
      {/* the thing's picture */}
      <Picture id={thing} size={size} />
      {/* the thing's name, hidden from screen readers because the button already has it */}
      <span aria-hidden="true">{thingName(thing)}</span>
      {/* a hand and word shown only while held */}
      {picked === thing && <span aria-hidden="true" className="text-base">✋ picked</span>}
    </button> // the picture, the name, and a hand + word when picked
  );

  return ( // render the sorting board
    // the board column
    <div data-testid={testId} className="flex flex-col items-center gap-4">
      {/* The tray: the things not yet placed, or a note once every one is placed. */}
      <fieldset aria-label="Things to sort" className="m-0 flex min-h-24 min-w-0 flex-wrap justify-center gap-3 border-0 p-0">
        {/* a button for each thing still in the tray */}
        {tray.map((t) => thingButton(t, thingSize))}
        {/* a note once the tray is empty */}
        {tray.length === 0 && <span className="self-center text-lg font-bold text-jg-ink">Everyone is placed!</span>}
      </fieldset>
      {/* Beside the picked thing: the question and one button per bin. */}
      {picked !== null && (
        // the question box, shown only while a thing is held
        <fieldset aria-label={`Where ${thingName(picked)} goes`} className="m-0 flex min-w-0 flex-wrap items-center justify-center gap-3 rounded-[20px] border-[3px] border-dashed border-jg-ink bg-white px-4 py-2">
          {/* the question for the held thing */}
          <span className="text-lg font-black text-jg-ink">{ask}</span>
          {/* one choice button per bin */}
          {bins.map((bin) => (
            // tap puts the held thing in this bin
            <button key={bin} type="button" disabled={disabled} onClick={() => place(bin)} aria-label={`Put ${thingName(picked)} in ${binPhrase(bin)}`} className={tileClass(false)}>
              {/* the bin's icon */}
              {binIcon(bin)}
              {/* the bin's label */}
              <span aria-hidden="true">{binLabel(bin)}</span>
            </button>
          ))}
        </fieldset>
      )}
      {/* The bins: each has its own named button, then the things already in it. */}
      <div className="flex flex-wrap items-stretch justify-center gap-4">
        {/* one box per bin */}
        {bins.map((bin) => (
          // the bin's group with its test hook
          <fieldset key={bin} data-testid={`bin-${bin}`} className="m-0 flex min-w-40 flex-col items-center gap-2 rounded-[24px] border-[3px] border-jg-ink bg-jg-mint px-3 pb-3 pt-1">
            {/* the bin's name for screen readers only */}
            <legend className="sr-only">{binLabel(bin)}</legend>
            {/* button that puts the held thing in this bin */}
            <button type="button" disabled={disabled} onClick={() => place(bin)} aria-label={binLabel(bin)} className={`${tileClass(false)} w-full`}>
              {/* the bin's icon */}
              {binIcon(bin)}
              {/* the bin's label */}
              <span aria-hidden="true">{binLabel(bin)}</span>
            </button>
            {/* the things already in this bin */}
            <div className="flex flex-wrap justify-center gap-2">{things.filter((t) => homes[t] === bin).map((t) => thingButton(t, 48))}</div>
          </fieldset> // the bin's name button, then the things already in it
        ))}
      </div>
      {/* The live caption, then Done, enabled once every thing is placed. */}
      <Announcer message={message} />
      {/* Done sends a copy of the placements, enabled once all are placed */}
      <DoneButton testId={`${testId}-done`} onClick={() => onCommit({ ...homes })} disabled={disabled || !allPlaced} />
    </div>
  );
}
