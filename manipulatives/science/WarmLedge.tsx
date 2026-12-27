/**
 * Warm Ledge, the board of "Sun, Shade and Warm" (sun_shade, K-PS3-1 and K-PS3-2). The ground is a row of
 * `GROUND_CELLS` spots with the picnic spots marked by the picnic picture and the word "picnic". The sun
 * hangs low on the item's `sunFrom` side. Above the ground a canopy, `item.width` spots wide, slides left and
 * right with the move buttons or the arrow keys on the canopy itself. Each spot shows what `cellWarmth` says
 * of the shade `shadedCells` casts: "warmer" with a sun mark and a plain fill, or "cooler" with a shade mark
 * and a striped fill, so the word and the shape carry it and no number or degree is ever shown. Done commits
 * `{ kind: "canopy", at }`.
 */

import { type KeyboardEvent, useState } from "react"; // board state and the canopy's key handler
import DoneButton from "../../game/DoneButton"; // the shared commit button
import { GROUND_CELLS, cellWarmth, picnicShaded, shadedCells } from "../../scenes/sim/physics"; // the shade and warmth tables
import { Announcer, Picture, motionAllowed, useAnnouncer } from "./shared"; // shared board pieces
import type { ItemOf, ScienceBoardProps } from "./types"; // the board's props

const SPOTS = Array.from({ length: GROUND_CELLS }, (_, i) => i); // the ground's spots, 0 at the left

/** A small sun with rays: the "warmer" mark. Decorative; the word beside it is what is read. */
function WarmMark() {
  return ( // draw the mark as one small svg
    // decorative svg canvas, hidden from screen readers
    <svg aria-hidden="true" focusable="false" width={30} height={30} viewBox="0 0 24 24">
      {/* the sun disc */}
      <circle cx={12} cy={12} r={5} fill="#E69F00" stroke="#2B2340" strokeWidth={1.6} />
      {/* eight short rays around the disc */}
      <path d="M 12,1.5 V 4.5 M 12,19.5 V 22.5 M 1.5,12 H 4.5 M 19.5,12 H 22.5 M 4.6,4.6 L 6.7,6.7 M 17.3,17.3 L 19.4,19.4 M 4.6,19.4 L 6.7,17.3 M 17.3,6.7 L 19.4,4.6" stroke="#2B2340" strokeWidth={1.8} strokeLinecap="round" />
    </svg> // a sun disc and eight rays
  );
}

/** A small umbrella-shaped shade: the "cooler" mark. Decorative; the word beside it is what is read. */
function CoolMark() {
  return ( // draw the mark as one small svg
    // decorative svg canvas, hidden from screen readers
    <svg aria-hidden="true" focusable="false" width={30} height={30} viewBox="0 0 24 24">
      {/* the canopy dome */}
      <path d="M 2,12 Q 12,0 22,12 Z" fill="#56B4E9" stroke="#2B2340" strokeWidth={1.6} strokeLinejoin="round" />
      {/* the pole with a small hook at the bottom */}
      <path d="M 12,12 V 21 Q 12,23 10,22" fill="none" stroke="#2B2340" strokeWidth={1.8} strokeLinecap="round" />
    </svg> // a shade canopy on a pole
  );
}

/**
 * The Warm Ledge board. Inputs: the item (picnic spots, canopy width, sun side), `onAnswer`, the motion flags
 * and `celebrating`. Returns the board. Side effects: calls `onAnswer` once per Done press.
 */
export default function WarmLedge({ item, onAnswer, reducedMotion, calmMode, celebrating = false }: ScienceBoardProps<ItemOf<"sun_shade">>) {
  const minAt = -1; // the canopy may hang one spot off the left edge, so its shadow can reach spot 0
  const maxAt = GROUND_CELLS - item.width + 1; // and one spot off the right edge, so its shadow can reach the last spot
  const startAt = picnicShaded(item.picnic, shadedCells(minAt, item.width, item.sunFrom)) ? maxAt : minAt; // start at an edge that leaves the picnic in the sun
  const [at, setAt] = useState(startAt); // the canopy's first spot
  const [message, announce] = useAnnouncer(); // the live caption
  const shade = shadedCells(at, item.width, item.sunFrom); // the spots in shade now, from the table
  const motion = motionAllowed(reducedMotion, calmMode); // may the canopy glide?
  const slot = 100 / (GROUND_CELLS + 2); // one spot's width, in percent of the track (one spare slot each side)

  /** Move the canopy one spot. Input: -1 for left, +1 for right. Changes `at` and announces the picnic's warmth. */
  const move = (step: -1 | 1) => {
    const next = Math.min(maxAt, Math.max(minAt, at + step)); // stay on the track
    if (next === at) { // the canopy is already at the edge
      announce(`The canopy cannot go farther ${step < 0 ? "left" : "right"}.`); // at the edge: say so
      return; // nothing moved
    }
    setAt(next); // the new place
    const nextShade = shadedCells(next, item.width, item.sunFrom); // the shade it casts there
    const cool = item.picnic.filter((c) => cellWarmth(c, nextShade) === "cooler").length; // picnic spots now in shade
    const picnic = cool === item.picnic.length ? "the picnic is cooler" : cool === 0 ? "the picnic is warmer" : "part of the picnic is cooler"; // the picnic in words
    announce(`Canopy moved ${step < 0 ? "left" : "right"}, ${picnic}.`); // e.g. "Canopy moved left, the picnic is cooler."
  };

  /** Arrow keys on the canopy move it. Input: the key event. Side effects: moves the canopy, stops page scroll. */
  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowLeft") { // left arrow
      event.preventDefault(); // keep the page still
      move(-1); // one spot left
    } else if (event.key === "ArrowRight") { // right arrow
      event.preventDefault(); // keep the page still
      move(1); // one spot right
    }
  };

  const sunLeft = item.sunFrom === "left"; // which side the sun is on

  return ( // render the board
    // board root: a centred column holding the sun, the canopy track, the ground and the buttons
    <div data-testid="warm-ledge" className="flex w-full max-w-3xl flex-col items-center gap-3">
      {/* The sky: the sun on its side, low over the ground. */}
      <div className={`flex w-full ${sunLeft ? "justify-start" : "justify-end"}`}>
        {/* the sun marker on its side, with the side recorded for tests */}
        <div data-testid="sun" data-side={item.sunFrom} className="flex shrink-0 flex-col items-center text-base font-black text-jg-ink">
          {/* the sun picture with a spoken label naming its side */}
          <svg role="img" aria-label={`The sun, on the ${item.sunFrom}`} width={56} height={56} viewBox="0 0 24 24">
            {/* the sun disc */}
            <circle cx={12} cy={12} r={7} fill="#F0E442" stroke="#2B2340" strokeWidth={1.4} />
          </svg>
          {/* the word under the sun, hidden from screen readers */}
          <span aria-hidden="true">sun</span>
        </div>
      </div>
      {/* The canopy track, as wide as the ground plus one spare spot each side. */}
      <div className="relative h-20 w-full">
          {/* the canopy button, which is also the keyboard handle */}
          <button
            type="button" // a plain button, not a form submit
            data-testid="canopy" // test hook
            data-at={at} // record the canopy's spot for tests
            // spoken label: usage hint plus whether the whole picnic is in the shade
            aria-label={`Canopy. Use the arrow keys to move it. ${picnicShaded(item.picnic, shade) ? "The picnic is cooler." : "The picnic is not all in the shade."}`}
            disabled={celebrating} // locked while the celebration plays
            onKeyDown={onKey} // arrow keys move the canopy
            // button look: a wide rounded mint canopy that sits on the track
            className="jg-btn absolute top-0 flex h-20 cursor-pointer items-center justify-center rounded-[18px] border-[3px] border-jg-ink bg-jg-mint p-0 disabled:cursor-default disabled:opacity-60"
            // place it by spot (one spare slot on the left) and size it by the canopy's width; glide only when motion is allowed
            style={{ left: `${(at + 1) * slot}%`, width: `${item.width * slot}%`, transition: motion ? "left 300ms ease-out" : "none" }}
          >
            {/* the canopy picture */}
            <Picture id="canopy" size={64} />
          </button>
      </div>
      {/* The ground: every spot shows warmer or cooler, and the picnic spots are marked. */}
      <ol aria-label="The ground" className="m-0 flex w-full list-none p-0" style={{ paddingLeft: `${slot}%`, paddingRight: `${slot}%` }}>
        {/* one list item per ground spot */}
        {SPOTS.map((spot) => {
          const warmth = cellWarmth(spot, shade); // the table's word for this spot
          const picnic = item.picnic.includes(spot); // is the picnic here?
          return ( // render one spot
            // one ground spot
            <li
              key={spot} // stable key per spot
              data-testid={`spot-${spot}`} // test hook per spot
              data-warmth={warmth} // record warmer or cooler for tests
              data-picnic={picnic ? "true" : "false"} // record whether the picnic is here for tests
              aria-label={`${picnic ? "Picnic spot" : "Ground"}, ${warmth}`} // spoken label: picnic spot or plain ground, then its warmth
              // spot look: a tall rounded tile with an ink border, content stacked from the top
              className="mx-0.5 flex min-h-28 flex-1 flex-col items-center justify-start gap-1 rounded-[14px] border-[3px] border-jg-ink px-0.5 py-1 text-sm font-black text-jg-ink"
              style={{ // fill and edge set below by warmth
                background: warmth === "cooler" ? "repeating-linear-gradient(135deg, #D6ECF8 0 6px, #FFFFFF 6px 12px)" : "#FFF6D6", // cooler: stripes, warmer: plain
                borderStyle: warmth === "cooler" ? "dashed" : "solid", // and a dashed edge in the shade
              }}
            >
              {/* the sun mark for warmer, the shade mark for cooler */}
              {warmth === "cooler" ? <CoolMark /> : <WarmMark />}
              {/* the warmth word, so colour never carries it alone */}
              <span aria-hidden="true">{warmth}</span>
              {/* the picnic picture, only on picnic spots */}
              {picnic && <Picture id="picnic" size={36} />}
              {/* the word picnic, only on picnic spots */}
              {picnic && <span aria-hidden="true">picnic</span>}
            </li> // the mark, the word, and the picnic when it is here
          );
        })}
      </ol>
      {/* The move buttons, for a child who taps rather than uses the keys. */}
      <div className="flex gap-4">
        {/* the move-left button: moves the canopy one spot and is locked while celebrating */}
        <button type="button" aria-label="Move the canopy left" disabled={celebrating} onClick={() => move(-1)} className="jg-btn min-h-14 min-w-14 cursor-pointer rounded-full border-[3px] border-jg-ink bg-white px-6 text-xl font-black text-jg-ink disabled:cursor-default disabled:opacity-60">
          {/* the button's visible text */}
          <span aria-hidden="true">← left</span>
        </button>
        {/* the move-right button: moves the canopy one spot and is locked while celebrating */}
        <button type="button" aria-label="Move the canopy right" disabled={celebrating} onClick={() => move(1)} className="jg-btn min-h-14 min-w-14 cursor-pointer rounded-full border-[3px] border-jg-ink bg-white px-6 text-xl font-black text-jg-ink disabled:cursor-default disabled:opacity-60">
          {/* the button's visible text */}
          <span aria-hidden="true">right →</span>
        </button>
      </div>
      {/* The live caption, then Done, which commits where the canopy stands. */}
      <Announcer message={message} />
      {/* Done commits the canopy's current spot as the answer */}
      <DoneButton testId="warm-ledge-done" onClick={() => onAnswer({ kind: "canopy", at })} disabled={celebrating} />
    </div>
  );
}
