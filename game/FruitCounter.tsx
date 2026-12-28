/**
 * Toucan Treetops' counter: how many are in a basket (or how many the chicks got), told on a fruit
 * tile. The tile is the basket's own piece drawn big with the numeral inside it (white-stroked ink,
 * so it reads on any colour), between a "one fewer" and a "one more" leaf button. Every button is a
 * real button of at least 56 px with words for a screen reader; the number is also said in words
 * ("3 berries"), so nothing rests on the picture or its colour.
 *
 * It starts empty ("?"): the child counts and sets it; there is no timer and no wrong-number buzz,
 * the count is graded with the rest of the board when Done is pressed.
 */

import type { TreetopPiece } from "../core/types";
import { PIECE_WORDS } from "../core/treetops";
import { PALETTE } from "./palette";
import { PieceShape } from "./treetops";

const INK = PALETTE.ink;

export interface FruitCounterProps {
  /** The kind being counted: the tile is drawn as it. */
  piece: TreetopPiece;
  /** The count set so far, or null before the child sets one. */
  value: number | null;
  /** The largest count the tile goes up to (every piece on the board). */
  max: number;
  onChange: (value: number) => void;
  /** Plain marks on the pictorial tier. */
  pictorial?: boolean;
  /** What is counted, read before the number ("berries basket", "berries given"). */
  label: string;
  /** For tests: the tile's id suffix. */
  testId: string;
  disabled?: boolean;
}

/** One leaf button: the leaf drawn with a minus or plus on it. */
function LeafButton({ sign, label, onClick, disabled, testId }: { sign: "-" | "+"; label: string; onClick: () => void; disabled: boolean; testId: string }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full border-[3px] border-jg-ink bg-jg-mint shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 disabled:cursor-default disabled:opacity-50"
    >
      <svg aria-hidden="true" width={40} height={40} viewBox="0 0 100 100">
        <path d="M14 86 C 10 48 40 14 86 12 C 88 56 58 86 14 86 Z" fill="#009E73" stroke={INK} strokeWidth={5} />
        {/* the sign in white with an ink edge: a minus, or a plus for one more */}
        <path d={sign === "+" ? "M30 50 H70 M50 30 V70" : "M30 50 H70"} stroke={INK} strokeWidth={18} strokeLinecap="round" />
        <path d={sign === "+" ? "M30 50 H70 M50 30 V70" : "M30 50 H70"} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
      </svg>
    </button>
  );
}

export default function FruitCounter({ piece, value, max, onChange, label, testId, disabled = false }: FruitCounterProps) {
  const words = PIECE_WORDS[piece];
  const said = value === null ? "not counted yet" : `${value} ${value === 1 ? words.one : words.many}`;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a counter of two buttons and its value, not a form section with a legend.
    <div role="group" aria-label={label} data-testid={`count-${testId}`} className="flex items-center gap-1.5">
      <LeafButton sign="-" label={`One fewer ${words.one}`} testId={`count-${testId}-less`} disabled={disabled || value === null || value <= 0} onClick={() => onChange(Math.max(0, (value ?? 0) - 1))} />
      <output aria-live="polite" data-testid={`count-${testId}-value`} data-value={value ?? ""} className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center short:h-14 short:w-14">
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <PieceShape piece={piece} />
        </svg>
        <span aria-hidden="true" className="relative text-[2.6rem] font-black leading-none text-jg-ink short:text-[2rem]" style={{ WebkitTextStroke: "7px #FFFFFF", paintOrder: "stroke fill" }}>
          {value ?? "?"}
        </span>
        <span className="sr-only">{said}</span>
      </output>
      <LeafButton sign="+" label={`One more ${words.one}`} testId={`count-${testId}-more`} disabled={disabled || (value ?? 0) >= max} onClick={() => onChange(Math.min(max, (value ?? 0) + 1))} />
    </div>
  );
}
