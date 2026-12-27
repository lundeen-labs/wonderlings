/**
 * Materials Market, the board of "Materials Market" (material_sort, 2-PS1-1). Two bins are labelled with the
 * two words of the item's property from `PROPERTY_VALUES` (hard and soft, rough and smooth, or bendy and
 * stiff), each with its own shape. The objects wait in a tray as buttons named by the object. The child taps
 * an object, then a bin (or a bin button beside the picked object); a sorted object can be picked again to
 * move it. Done, once every object is in a bin, commits `{ kind: "placed", homes }` with object → bin word.
 */

import { PROPERTY_VALUES } from "../../content/scienceTables"; // the two words of each property
import { SortBoard } from "./shared"; // the shared tray-and-bins board
import type { ItemOf, ScienceBoardProps } from "./types"; // the board's props

/**
 * The shape that marks a bin besides its word. Input: whether it is the first or second word of the pair.
 * Returns a decorative SVG: a square crate for the first bin, a round basket for the second.
 */
function BinIcon({ first }: { first: boolean }) {
  return first ? ( // first bin gets the crate, second the basket
    // decorative svg canvas for the crate, hidden from screen readers
    <svg aria-hidden="true" focusable="false" width={40} height={40} viewBox="0 0 24 24">
      {/* the crate body */}
      <rect x={3} y={7} width={18} height={13} rx={1.5} fill="#E69F00" stroke="#2B2340" strokeWidth={1.8} />
      {/* the slats across the crate */}
      <path d="M 3,12 H 21 M 9,7 V 20 M 15,7 V 20" stroke="#2B2340" strokeWidth={1.4} />
    </svg> // a slatted crate
  ) : ( // second bin: the basket
    // decorative svg canvas for the basket, hidden from screen readers
    <svg aria-hidden="true" focusable="false" width={40} height={40} viewBox="0 0 24 24">
      {/* the basket body */}
      <path d="M 3,10 H 21 L 18,21 H 6 Z" fill="#56B4E9" stroke="#2B2340" strokeWidth={1.8} strokeLinejoin="round" />
      {/* the basket handle */}
      <path d="M 7,10 Q 12,1 17,10" fill="none" stroke="#2B2340" strokeWidth={1.8} />
    </svg> // a basket with a handle
  );
}

/**
 * The Materials Market board. Inputs: the item (its property and objects), `onAnswer`, the motion flags and
 * `celebrating`. Returns the board. Side effects: calls `onAnswer` once per Done press.
 */
export default function MaterialsMarket({ item, onAnswer, celebrating = false }: ScienceBoardProps<ItemOf<"material_sort">>) {
  const words = PROPERTY_VALUES[item.property]; // e.g. ["hard", "soft"]
  return ( // render the sorting board
    // the shared tray-and-bins board, given this item's words and callbacks
    <SortBoard
      testId="materials-market" // test hook
      things={item.objects} // the item's four objects
      bins={words} // one bin per word
      binLabel={(word) => word} // the bin is named by its word
      binPhrase={(word) => `the ${word} bin`} // "the soft bin"
      binIcon={(word) => <BinIcon first={word === words[0]} />} // crate or basket
      thingSize={72} // tray picture size
      ask={`Is it ${words[0]} or ${words[1]}?`} // asked when an object is picked
      pickFirst="Pick a thing first, then its bin." // said when a bin is tapped empty-handed
      onCommit={(homes) => onAnswer({ kind: "placed", homes })} // Done: object → bin word
      disabled={celebrating} // the celebration beat freezes the board
    />
  );
}
