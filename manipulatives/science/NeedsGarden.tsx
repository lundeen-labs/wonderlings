/**
 * Needs Garden, the board of "Give It What It Needs" (needs_provider, K-LS1-1 and K-ESS3-1). The living thing
 * stands large in the middle; under it, the tray holds every provision as a toggle button. The living thing's
 * look comes from `organismMood` on what has been given so far: "drooping" (bent over, head down, the word
 * "drooping") or "thriving" (upright, sparkles, the word "thriving"), so the shape and the word carry it,
 * never colour alone. It droops but never dies, and nothing changes over real time. Done commits
 * `{ kind: "given", items }` in tray order.
 */

import { useState } from "react"; // the board's own state
import DoneButton from "../../game/DoneButton"; // the shared commit button
import { PROVISIONS, organismMood, type Provision } from "../../content/scienceTables"; // the tray and the mood rule
import { Announcer, Picture, motionAllowed, thingName, tileClass, useAnnouncer } from "./shared"; // shared board pieces
import type { ItemOf, ScienceBoardProps } from "./types"; // the board's props

/**
 * The mood mark beside the living thing: a drooping stem with a falling leaf, or an upright stem with a star.
 * Input: the mood. Returns a decorative SVG (the word next to it is what assistive tech reads).
 */
function MoodMark({ mood }: { mood: "thriving" | "drooping" }) {
  return mood === "thriving" ? ( // thriving gets the upright stem with a star, drooping the bent stem
    // the thriving mark: an upright stem crowned by a star
    <svg aria-hidden="true" focusable="false" width={36} height={36} viewBox="0 0 24 24">
      {/* the stem */}
      <path d="M 12,22 V 8" stroke="#2B2340" strokeWidth={2.6} strokeLinecap="round" />
      {/* the star */}
      <path d="M 12,3 L 13.4,6.4 L 17,6.6 L 14.2,8.8 L 15.2,12.2 L 12,10.3 L 8.8,12.2 L 9.8,8.8 L 7,6.6 L 10.6,6.4 Z" fill="#E69F00" stroke="#2B2340" strokeWidth={1.4} />
    </svg> // upright stem crowned by a star
  ) : ( // the drooping branch
    // the drooping mark: a stem bent over with a leaf
    <svg aria-hidden="true" focusable="false" width={36} height={36} viewBox="0 0 24 24">
      {/* the bent stem */}
      <path d="M 6,22 C 6,12 12,6 18,10" fill="none" stroke="#2B2340" strokeWidth={2.6} strokeLinecap="round" />
      {/* the falling leaf */}
      <path d="M 18,10 C 21,13 20,17 17,18 C 16,15 16,12 18,10 Z" fill="#56B4E9" stroke="#2B2340" strokeWidth={1.4} />
    </svg> // a stem bent over with its leaf hanging down
  );
}

/**
 * The Needs Garden board. Inputs: the item (which living thing), `onAnswer`, the motion flags and
 * `celebrating`. Returns the board. Side effects: calls `onAnswer` once per Done press.
 */
export default function NeedsGarden({ item, onAnswer, reducedMotion, calmMode, celebrating = false }: ScienceBoardProps<ItemOf<"needs_provider">>) {
  const [given, setGiven] = useState<ReadonlySet<Provision>>(new Set()); // the provisions given so far
  const [message, announce] = useAnnouncer(); // the live caption
  const items = PROVISIONS.filter((p) => given.has(p)); // what has been given, in tray order
  const mood = organismMood(item.organism, items); // the table says how it looks now
  const motion = motionAllowed(reducedMotion, calmMode); // may the living thing ease between looks?
  const name = thingName(item.organism); // "bean plant"

  /** Give a provision, or take it back when it was already given. Changes `given` and announces the new look. */
  const toggle = (p: Provision) => {
    const next = new Set(given); // copy, then change
    if (next.has(p)) next.delete(p); // it was given: take it back
    else next.add(p); // it was not: give it
    setGiven(next); // remember the new set
    const nextMood = organismMood(item.organism, PROVISIONS.filter((x) => next.has(x))); // the look after the change
    announce(`${next.has(p) ? "Gave" : "Took back"} ${thingName(p)}. The ${name} is ${nextMood}.`); // say what changed
  };

  return ( // draw the garden
    // the whole board, a centred column
    <div data-testid="needs-garden" className="flex flex-col items-center gap-4">
      {/* The living thing, bent over when drooping and upright when thriving. */}
      <figure data-testid="organism" data-mood={mood} className="m-0 flex flex-col items-center gap-2">
        <Picture // the living thing's picture
          id={item.organism} // which living thing
          size={180} // drawn 180 px big
          style={{ // look changes with the mood
            transform: mood === "drooping" ? "rotate(-14deg) translateY(18px) scaleY(0.88)" : "none", // drooping: leaning over and lower
            transformOrigin: "50% 100%", // bend from the ground
            transition: motion ? "transform 600ms ease-out" : "none", // ease only when motion is allowed
          }}
        />
        {/* The mood mark and the mood word under the picture. */}
        <figcaption className="flex items-center gap-2 text-2xl font-black text-jg-ink">
          {/* the mood mark */}
          <MoodMark mood={mood} />
          {/* the mood word, so the look is also stated in words */}
          <span data-testid="mood-word">
            The {name} is {mood}
          </span>
        </figcaption>
      </figure>
      {/* The tray: every provision is a toggle button named by the thing itself. */}
      <fieldset aria-label="Things you can give" className="m-0 flex min-w-0 flex-wrap justify-center gap-3 border-0 p-0">
        {PROVISIONS.map((p) => ( // one toggle button per provision
          // a provision button: shows pressed when given, is locked while celebrating, and toggles on tap
          <button key={p} type="button" data-testid={`give-${p}`} aria-label={thingName(p)} aria-pressed={given.has(p)} disabled={celebrating} onClick={() => toggle(p)} className={tileClass(given.has(p))}>
            <Picture id={p} size={56} />
            <span aria-hidden="true">{thingName(p)}</span>
            {given.has(p) && <span aria-hidden="true">✓ given</span>}
          </button> // picture, name, and a tick with the word "given" when chosen
        ))}
      </fieldset>
      {/* The live caption, then Done, which commits what was given in tray order. */}
      <Announcer message={message} />
      {/* Done sends the given provisions in tray order */}
      <DoneButton testId="needs-garden-done" onClick={() => onAnswer({ kind: "given", items })} disabled={celebrating} />
    </div>
  );
}
