/**
 * Push Park, the board of "Roll and Push" (push_pull, K-PS2-1). A stone path runs left and right of the start
 * stone. The first push is shown: its strength and direction in words and an arrow, and a flag on the stone
 * where `rollOutcome` says the cart stopped. The child chooses the second push's strength (small, medium,
 * big) and direction (left, right); the choices start equal to the first push, so the child changes one
 * thing. Push rolls the cart from the start to the stone `rollOutcome` gives (straight there under reduced
 * motion or calm mode) and commits `{ kind: "push", push }`. Both stopping points stay marked on the path, by
 * different shapes and words, so the child can compare.
 */

import { useEffect, useState } from "react"; // board state and the roll's two-frame start
import { ROLL_STONES, fartherPush, rollOutcome, type Direction, type Push, type Strength } from "../../scenes/sim/physics"; // the roll table
import { Announcer, Picture, motionAllowed, tileClass, useAnnouncer } from "./shared"; // shared board pieces
import type { ItemOf, ScienceBoardProps } from "./types"; // the board's props

const STRENGTHS: readonly Strength[] = ["small", "medium", "big"]; // the strength choices, weakest first
const DIRECTIONS: readonly Direction[] = ["left", "right"]; // the direction choices
const REACH = Math.max(...Object.values(ROLL_STONES)); // the farthest any push rolls, so the path fits every stop
const STONES = Array.from({ length: REACH * 2 + 1 }, (_, i) => i - REACH); // stone positions, -REACH (left) to +REACH (right)

/**
 * "small push to the right": a push in words. Input: a push. Returns the phrase. No side effects.
 */
function pushWords(push: Push): string {
  return `${push.strength} push to the ${push.direction}`; // strength, then which way
}

/**
 * An arrow pointing the push's way. Input: the direction. Returns decorative text (the words carry it).
 */
function Arrow({ direction }: { direction: Direction }) {
  return <span aria-hidden="true">{direction === "left" ? "←" : "→"}</span>; // left or right arrow
}

/**
 * The Push Park board. Inputs: the item (the first push and the goal), `onAnswer`, the motion flags and
 * `celebrating`. Returns the board. Side effects: calls `onAnswer` once per Push press; schedules one
 * animation frame pair to start the roll when motion is allowed.
 */
export default function PushPark({ item, onAnswer, reducedMotion, calmMode, celebrating = false }: ScienceBoardProps<ItemOf<"push_pull">>) {
  const [strength, setStrength] = useState<Strength>(item.first.strength); // the second push's strength, starting as the first's
  const [direction, setDirection] = useState<Direction>(item.first.direction); // the second push's direction, starting as the first's
  const [pushed, setPushed] = useState<Push | null>(null); // the last second push played, if any
  const [rolling, setRolling] = useState(false); // true for the first frame of a roll: the cart sits at the start
  const [message, announce] = useAnnouncer(); // the live caption
  const motion = motionAllowed(reducedMotion, calmMode); // may the cart roll, or must it jump?
  const firstStop = rollOutcome(item.first); // where the first push left the cart
  const secondStop = pushed ? rollOutcome(pushed) : null; // where the second push left it
  const cartAt = pushed === null || rolling ? 0 : (secondStop as number); // the cart waits at the start until it rolls

  useEffect(() => { // effect that starts the roll after the start position paints
    if (!rolling) return; // nothing to start
    let second = 0; // the inner frame's id, for cleanup
    const first = requestAnimationFrame(() => { // first animation frame
      second = requestAnimationFrame(() => setRolling(false)); // after the start position has painted, let it roll
    }); // two frames, so the browser draws the cart at the start before it moves
    return () => { // cleanup run when the effect re-runs or the board unmounts
      cancelAnimationFrame(first); // a new push or unmount cancels the pending start
      cancelAnimationFrame(second); // and its inner frame
    };
  }, [rolling]); // re-run only when the rolling flag changes

  /** Play the chosen push: move the cart and commit the push. Side effects: state, the live caption, `onAnswer`. */
  const push = () => {
    const next: Push = { strength, direction }; // the push the child chose
    setPushed(next); // remember it, so its stop is drawn
    setRolling(motion); // with motion, start at the start stone and roll; without, jump to the end
    const far = fartherPush(next, item.first); // "a": the new push went farther, "b": less far, "same"
    const howFar = far === "a" ? "farther than" : far === "b" ? "less far than" : "just as far as"; // the comparison in words
    const way = next.direction === item.first.direction ? "the same way as" : "the other way from"; // and which way
    announce(`Your ${pushWords(next)}: the cart rolled ${howFar} the first push, ${way} it.`); // what the child sees on the path
    onAnswer({ kind: "push", push: next }); // the setup to grade
  };

  /** Choose a strength. Input: the strength. Changes the choice and announces it. */
  const chooseStrength = (s: Strength) => {
    setStrength(s); // the new strength
    announce(`${s} push chosen.`); // say it
  };

  /** Choose a direction. Input: the direction. Changes the choice and announces it. */
  const chooseDirection = (d: Direction) => {
    setDirection(d); // the new direction
    announce(`Push to the ${d} chosen.`); // say it
  };

  /** Returns where a stone's centre sits across the path, as a percent of the path width.\nInput: a stone position (negative left of start). Returns a number from 0 to 100. Changes nothing. */
  const percent = (stone: number) => ((stone + REACH + 0.5) / STONES.length) * 100; // a stone's centre across the path, in percent

  return ( // start of the rendered board
    // Root of the board: a centred column holding the first push, the path, the choices and Push.
    <div data-testid="push-park" className="flex w-full max-w-3xl flex-col items-center gap-4">
      {/* The first push, in words and an arrow. */}
      <p data-testid="first-push" className="m-0 flex items-center gap-2 text-xl font-black text-jg-ink">
        {/* First push summary: a flag, the push in words and its arrow. */}
        <span aria-hidden="true">⚑</span> First: a {pushWords(item.first)} <Arrow direction={item.first.direction} />
      </p>
      {/* The stone path with the cart, the start, and both stops. */}
      <div data-testid="stone-path" role="img" aria-label={`Stone path. The first push stopped ${Math.abs(firstStop)} stones to the ${firstStop < 0 ? "left" : "right"} of the start.${secondStop !== null ? ` Your push stopped ${Math.abs(secondStop)} stones to the ${secondStop < 0 ? "left" : "right"}.` : ""}`} className="relative w-full pt-24 pb-16">
        {/* The stones; the start stone is golden and labelled "start" below. */}
        <div aria-hidden="true" className="flex w-full justify-between gap-1">
          {/* One round stone per position along the path. */}
          {STONES.map((s) => (
            // A stone circle; the start stone is golden, the rest lavender.
            <span key={s} data-testid={`stone-${s}`} className={`block aspect-square flex-1 rounded-full border-[3px] border-jg-ink ${s === 0 ? "bg-jg-golden" : "bg-jg-lavender"}`} />
          ))}
        </div>
        {/* The word "start" under the start stone. */}
        <span aria-hidden="true" className="absolute bottom-6 -translate-x-1/2 text-sm font-black text-jg-ink" style={{ left: `${percent(0)}%` }}>
          {/* The label text. */}
          start
        </span>
        {/* The first push's stop: a flag and the word "first", under the path. */}
        <span aria-hidden="true" data-testid="first-stop" data-stone={firstStop} className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center text-sm font-black text-jg-ink" style={{ left: `${percent(firstStop)}%` }}>
          {/* Label for the first push's stop. */}
          ⚑ first
        </span>
        {/* The child's push's stop: a dot and the word "yours", above the path. */}
        {secondStop !== null && (
          // Marker for the child's push stop: a dot and the word "yours".
          <span aria-hidden="true" data-testid="second-stop" data-stone={secondStop} className="absolute top-0 flex -translate-x-1/2 flex-col items-center text-sm font-black text-jg-ink" style={{ left: `${percent(secondStop)}%` }}>
            {/* Label for the second push's stop. */}
            ● yours
          </span>
        )}
        {/* The cart: it rolls along the path (or jumps there without motion). */}
        <span
          aria-hidden="true" // hidden from screen readers, the path label says it
          data-testid="cart" // test hook for the cart
          data-stone={cartAt} // stone the cart sits at
          className="absolute top-4 -translate-x-1/2" // cart is placed over the path, centred on its stone
          // Cart position along the path, eased over 1.2 seconds only when motion is allowed and the roll has begun.
          style={{ left: `${percent(cartAt)}%`, transition: motion && !rolling ? "left 1200ms cubic-bezier(0.22, 1, 0.36, 1)" : "none" }}
        >
          {/* The cart picture. */}
          <Picture id="cart" size={72} />
        </span>
      </div>
      {/* The second push's controls: strength, then direction, then Push. */}
      <fieldset aria-label="How hard to push" className="m-0 flex min-w-0 flex-wrap justify-center gap-3 border-0 p-0">
        {/* One strength button per choice, weakest first. */}
        {STRENGTHS.map((s) => (
          // Strength button: pressed state shows the choice, locked while celebrating.
          <button key={s} type="button" aria-label={s} aria-pressed={strength === s} disabled={celebrating} onClick={() => chooseStrength(s)} className={tileClass(strength === s)}>
            {/* A bar whose length grows with how far this push rolls. */}
            <span aria-hidden="true" className="block rounded-full bg-jg-ink" style={{ width: 10 + ROLL_STONES[s] * 6, height: 10 }} />
            {/* The strength word. */}
            <span aria-hidden="true">{s}</span>
          </button> // a bar as long as the push, and its word
        ))}
      </fieldset>
      {/* Group of direction buttons. */}
      <fieldset aria-label="Which way to push" className="m-0 flex min-w-0 flex-wrap justify-center gap-3 border-0 p-0">
        {/* One direction button per choice. */}
        {DIRECTIONS.map((d) => (
          // Direction button: pressed state shows the choice, locked while celebrating.
          <button key={d} type="button" aria-label={d} aria-pressed={direction === d} disabled={celebrating} onClick={() => chooseDirection(d)} className={tileClass(direction === d)}>
            {/* The direction arrow. */}
            <Arrow direction={d} />
            {/* The direction word. */}
            <span aria-hidden="true">{d}</span>
          </button> // an arrow and its word
        ))}
      </fieldset>
      {/* The live caption, then Push, which plays the roll and commits the push. */}
      <Announcer message={message} />
      {/* Push button: plays the chosen push and commits it; locked while celebrating. */}
      <button type="button" data-testid="push-button" disabled={celebrating} onClick={push} className="jg-btn flex min-h-16 min-w-48 cursor-pointer items-center justify-center gap-3 rounded-[22px] border-[3px] border-jg-ink bg-jg-golden px-8 text-2xl font-black text-jg-ink disabled:cursor-default disabled:opacity-60">
        {/* A raised-hand icon. */}
        <span aria-hidden="true">✋</span>
        {/* The button's word. */}
        Push
      </button>
    </div>
  );
}
