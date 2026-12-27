/**
 * Glow Cave, the board of "Dark Cave Torch" (light_dark_see, 1-PS4-2). The cave is dark. Its objects sit on an
 * arc around the child at their angles, but an object is drawn only when `visibleObjects` says it can be
 * seen: inside the torch's beam, or glowing (a glow-worm makes its own light, so it is always drawn). The
 * torch starts off; switching it on points it straight ahead, and the turn buttons or the arrow keys on the
 * torch turn it in steps of 10 from far left to far right. Where it points is said in words (far left, left,
 * a little left, straight ahead...), never as a number or with a degree sign. Done commits
 * `{ kind: "torch", angle }`.
 */

import { type KeyboardEvent, useState } from "react"; // board state and the torch's key handler
import DoneButton from "../../game/DoneButton"; // the shared commit button
import { BEAM_HALF_WIDTH, visibleObjects } from "../../scenes/sim/physics"; // the beam width and the seeing rule
import { Announcer, Picture, propSrc, thingName, useAnnouncer } from "./shared"; // shared board pieces
import type { ItemOf, ScienceBoardProps } from "./types"; // the board's props

const STEP = 10; // one turn of the torch
const FAR = 90; // the torch turns from -FAR (far left) to FAR (far right)
const CX = 200; // the child's place in the cave drawing: centre x
const CY = 230; // and bottom y
const RADIUS = 170; // how far the objects sit from the child

/**
 * Where the torch points, in words. Input: an angle (0 straight ahead, negative left). Returns "straight
 * ahead", "a little left", "left" or "far left" (and the same to the right). No side effects.
 */
export function aimWords(angle: number): string {
  if (angle === 0) return "straight ahead"; // dead centre
  const side = angle < 0 ? "left" : "right"; // which side
  const size = Math.abs(angle); // how far round
  if (size <= 30) return `a little ${side}`; // near the middle
  if (size <= 60) return side; // halfway round
  return `far ${side}`; // near the cave wall
}

/**
 * A point on the arc. Inputs: an angle and a radius. Returns the x, y of that point in the drawing.
 */
function onArc(angle: number, radius: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180; // degrees to radians
  return { x: CX + radius * Math.sin(rad), y: CY - radius * Math.cos(rad) }; // 0 points straight up the drawing
}

/**
 * Names joined for a sentence: "the bat and the glowworm". Input: ids. Returns the phrase. No side effects.
 */
function seenList(ids: readonly string[]): string {
  const names = ids.map((id) => `the ${thingName(id)}`); // "the bat"
  if (names.length <= 1) return names.join(""); // one name, or none
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`; // English list
}

/**
 * The Glow Cave board. Inputs: the item (the cave's objects and what to find), `onAnswer`, the motion flags and
 * `celebrating`. Returns the board. Side effects: calls `onAnswer` once per Done press.
 */
export default function GlowCave({ item, onAnswer, celebrating = false }: ScienceBoardProps<ItemOf<"light_dark_see">>) {
  const [angle, setAngle] = useState<number | null>(null); // where the torch points; null while it is off
  const [message, announce] = useAnnouncer(); // the live caption
  const seen = visibleObjects(item.objects, angle); // the table says what can be seen now

  /** Say where the torch points and what is seen. Input: the new angle. Side effects: the live caption. */
  const tell = (next: number | null) => {
    const nextSeen = visibleObjects(item.objects, next); // what is seen after the change
    const where = next === null ? "Torch off." : `Torch points ${aimWords(next)}.`; // where it points
    announce(`${where} ${nextSeen.length ? `You can see ${seenList(nextSeen)}.` : "It is too dark to see anything."}`); // and what shows
  };

  /** Switch the torch on (pointing straight ahead) or off. Side effects: state and the caption. */
  const toggle = () => {
    const next = angle === null ? 0 : null; // on points ahead; off clears it
    setAngle(next); // remember it
    tell(next); // say it
  };

  /** Turn the torch one step. Input: -1 left, +1 right. Changes the angle within the cave and announces it. */
  const turn = (dir: -1 | 1) => {
    if (angle === null) return; // a torch that is off cannot be aimed
    const next = Math.min(FAR, Math.max(-FAR, angle + dir * STEP)); // one step, kept inside the cave
    if (next === angle) { // torch already at the wall, so nothing turns
      announce(`The torch cannot turn farther ${dir < 0 ? "left" : "right"}.`); // at the wall: say so
      return; // nothing turned
    }
    setAngle(next); // the new aim
    tell(next); // say it
  };

  /** Arrow keys on the torch turn it. Input: the key event. Side effects: turns the torch, stops page scroll. */
  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowLeft") { // left arrow turns the torch left
      event.preventDefault(); // keep the page still
      turn(-1); // one step left
    } else if (event.key === "ArrowRight") { // right arrow turns the torch right
      event.preventDefault(); // keep the page still
      turn(1); // one step right
    }
  };

  /** Returns the point where one edge of the beam ends, just past the objects.\nInput: -1 for the left edge, 1 for the right edge. Returns the x, y in the drawing. Changes nothing. */
  const beamEdge = (side: -1 | 1) => onArc((angle ?? 0) + side * BEAM_HALF_WIDTH, RADIUS + 40); // a beam edge point, just past the objects
  const left = beamEdge(-1); // the beam's left edge
  const right = beamEdge(1); // the beam's right edge
  const turnClass = "jg-btn min-h-14 min-w-14 cursor-pointer rounded-full border-[3px] border-jg-ink bg-white px-6 text-xl font-black text-jg-ink disabled:cursor-default disabled:opacity-60"; // the turn buttons' look

  return ( // start of the rendered board
    // Root of the board: a centred column holding the cave, the prompt, the torch controls and Done.
    <div data-testid="glow-cave" className="flex w-full max-w-xl flex-col items-center gap-3">
      {/* The cave: dark, with the beam and the objects that can be seen. */}
      <svg
        data-testid="cave" // test hook for the cave drawing
        role="img" // the drawing is described as one picture
        // Screen-reader text: where the torch points and which objects can be seen.
        aria-label={`The dark cave. ${angle === null ? "The torch is off." : `The torch points ${aimWords(angle)}.`} ${seen.length ? `You can see ${seenList(seen)}.` : "You cannot see anything."}`}
        viewBox="0 0 400 250" // drawing coordinate space, 400 wide by 250 tall
        className="w-full rounded-[28px] border-[3px] border-jg-ink" // full-width rounded dark frame
        style={{ background: "#1B1530" }} // dark cave background colour
      >
        {/* The torch beam, a pale wedge, only while the torch is on. */}
        {angle !== null && <path data-testid="beam" d={`M ${CX},${CY} L ${left.x},${left.y} L ${right.x},${right.y} Z`} fill="#F0E442" opacity={0.35} />}
        {/* Only the objects the table says can be seen are drawn. */}
        {item.objects
          .filter((o) => seen.includes(o.id)) // keep only the objects the table says are visible
          .map((o) => { // draw each visible object
            const p = onArc(o.angle, RADIUS); // where it sits
            return ( // each object is drawn as a group
              // Group for one visible object; test hooks carry its id and whether it glows.
              <g key={o.id} data-testid={`seen-${o.id}`} data-glows={o.glows ? "true" : "false"}>
                {/* Pale ring behind the object only when it makes its own light. */}
                {o.glows && <circle cx={p.x} cy={p.y} r={34} fill="#F0E442" opacity={0.3} />}
                {/* The object's picture, labelled with its name. */}
                <image href={propSrc(o.id)} x={p.x - 28} y={p.y - 28} width={56} height={56} aria-label={thingName(o.id)} />
                {/* The object's name under the picture. */}
                <text x={p.x} y={p.y + 44} textAnchor="middle" fontSize={16} fontWeight={900} fill="#FFFFFF">
                  {/* The object's display name. */}
                  {thingName(o.id)}
                </text>
              </g> // a glow ring when it glows, its picture, and its name
            );
          })}
        {/* The child, holding the torch, at the bottom of the cave. */}
        <circle cx={CX} cy={CY} r={10} fill="#E69F00" stroke="#FFFFFF" strokeWidth={2} />
      </svg>
      {/* What to find, in words. */}
      <p className="m-0 text-xl font-black text-jg-ink">Find the {thingName(item.find)}!</p>
      {/* The torch and its turn buttons. */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        {/* Button that turns the torch one step left; off until the torch is on or while celebrating. */}
        <button type="button" aria-label="Turn the torch left" disabled={celebrating || angle === null} onClick={() => turn(-1)} className={turnClass}>
          {/* Visible label for the left turn. */}
          <span aria-hidden="true">↶ left</span>
        </button>
        {/* Torch toggle: switches on and off, and turns with the arrow keys. */}
        <button
          type="button" // plain button, not a form submit
          data-testid="torch" // test hook for the torch
          // Screen-reader label: torch state and aim, with how to turn it and switch it.
          aria-label={angle === null ? "Torch, off. Press to switch it on." : `Torch, pointing ${aimWords(angle)}. Use the arrow keys to turn it. Press to switch it off.`}
          aria-pressed={angle !== null} // reports whether the torch is on
          disabled={celebrating} // locked while the success animation plays
          onClick={toggle} // click switches the torch on or off
          onKeyDown={onKey} // arrow keys turn the torch
          // Golden torch button styling: tall touch target, rounded, bold ink text.
          className="jg-btn flex min-h-14 min-w-14 cursor-pointer flex-col items-center rounded-[20px] border-[3px] border-jg-ink bg-jg-golden px-4 py-1 text-lg font-black text-jg-ink disabled:cursor-default disabled:opacity-60"
        >
          {/* The torch picture, rotated to match its aim. */}
          <Picture id="torch" size={48} style={{ transform: `rotate(${angle ?? 0}deg)` }} />
          {/* Caption saying whether the torch is off or on and where it aims. */}
          <span aria-hidden="true">{angle === null ? "torch off" : `torch on, ${aimWords(angle)}`}</span>
        </button>
        {/* Button that turns the torch one step right; off until the torch is on or while celebrating. */}
        <button type="button" aria-label="Turn the torch right" disabled={celebrating || angle === null} onClick={() => turn(1)} className={turnClass}>
          {/* Visible label for the right turn. */}
          <span aria-hidden="true">right ↷</span>
        </button>
      </div>
      {/* The live caption, then Done, enabled once the torch is on. */}
      <Announcer message={message} />
      {/* Done commits the torch angle; disabled until the torch is on or while celebrating. */}
      <DoneButton testId="glow-cave-done" onClick={() => angle !== null && onAnswer({ kind: "torch", angle })} disabled={celebrating || angle === null} />
    </div>
  );
}
