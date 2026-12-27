/**
 * The little barrel monkey: Banana Grove's chain of monkeys and the monkeys of Five Little Monkeys Jumping on
 * the Bed (moved out of `art.tsx`, which draws every other piece). Draws in the 100-unit piece box.
 */
import { Gloss } from "./gloss";
import { PALETTE } from "./palette";

/** The ink outline colour and width every piece uses. */
const INK = PALETTE.ink;
const OUT = 5;

/** Monkey fur and face, matching Beaker's warm orange-brown. */
const FUR = "#D9772F";
const FACE = "#FCE0BE";

/**
 * A little barrel monkey (the toy: monkeys hooked arm in arm). Both arms reach up into a hook over
 * the head, so a column of them reads as a chain; a round head, big shiny eyes, a smile.
 */
export function LittleMonkey({ locked = false }: { locked?: boolean }) {
  return (
    <g opacity={locked ? 0.6 : 1}>
      {/* arms up, meeting in a hook */}
      <path d="M 30 50 C 22 30, 30 8, 50 8 C 70 8, 78 30, 70 50" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d="M 30 50 C 22 30, 30 8, 50 8 C 70 8, 78 30, 70 50" fill="none" stroke={FUR} strokeWidth={8} strokeLinecap="round" />
      {/* body */}
      <ellipse cx={50} cy={78} rx={17} ry={16} fill={FUR} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={50} cy={81} rx={9} ry={9} fill={FACE} />
      {/* ears */}
      <circle cx={30} cy={50} r={8} fill={FACE} stroke={INK} strokeWidth={OUT} />
      <circle cx={70} cy={50} r={8} fill={FACE} stroke={INK} strokeWidth={OUT} />
      {/* head and face */}
      <circle cx={50} cy={52} r={18} fill={FUR} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={50} cy={57} rx={13} ry={11} fill={FACE} />
      <circle cx={44} cy={50} r={4.2} fill={INK} />
      <circle cx={56} cy={50} r={4.2} fill={INK} />
      <circle cx={45.4} cy={48.6} r={1.5} fill="#FFFFFF" />
      <circle cx={57.4} cy={48.6} r={1.5} fill="#FFFFFF" />
      <path d="M 44 60 Q 50 65 56 60" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <Gloss cx={43} cy={40} rx={7} ry={3.5} rotate={-25} />
    </g>
  );
}
