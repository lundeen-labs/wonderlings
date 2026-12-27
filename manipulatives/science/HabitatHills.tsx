/**
 * Habitat Hills, the board of "Who Lives Where?" (habitat_sort, K-ESS3-1). Three homes stand side by side,
 * forest, pond and burrow, each with its word and its own shape (a tree, waves, a mound with a hole). The
 * item's creatures wait in a tray as buttons named by the creature. The child taps a creature, then a home
 * (or one of the home buttons shown beside the picked creature) to place it; a placed creature can be picked
 * again to move it. Done, once every creature is placed, commits `{ kind: "placed", homes }`.
 */

import { HABITATS, type Habitat } from "../../content/scienceTables"; // the three homes, in board order
import { SortBoard } from "./shared"; // the shared tray-and-bins board
import type { ItemOf, ScienceBoardProps } from "./types"; // the board's props

/**
 * The shape that marks a home besides its word. Input: the habitat. Returns a decorative SVG: a tree for the
 * forest, waves for the pond, a mound with a tunnel for the burrow.
 */
function HomeIcon({ home }: { home: Habitat }) {
  if (home === "forest") // the forest home
    return ( // draw the forest icon
      // the icon canvas, hidden from assistive tech
      <svg aria-hidden="true" focusable="false" width={44} height={44} viewBox="0 0 24 24">
        {/* the pine's triangle crown */}
        <path d="M 12,2 L 20,14 H 4 Z" fill="#009E73" stroke="#2B2340" strokeWidth={1.6} strokeLinejoin="round" />
        {/* the pine's trunk */}
        <rect x={10.5} y={14} width={3} height={7} fill="#7A5233" stroke="#2B2340" strokeWidth={1.2} />
      </svg> // a pine tree: the forest
    );
  if (home === "pond") // the pond home
    return ( // draw the pond icon
      // the icon canvas, hidden from assistive tech
      <svg aria-hidden="true" focusable="false" width={44} height={44} viewBox="0 0 24 24">
        {/* the upper wavy water line */}
        <path d="M 2,10 Q 5,7 8,10 T 14,10 T 20,10 T 22,10" fill="none" stroke="#0072B2" strokeWidth={2.4} strokeLinecap="round" />
        {/* the lower wavy water line */}
        <path d="M 2,16 Q 5,13 8,16 T 14,16 T 20,16 T 22,16" fill="none" stroke="#0072B2" strokeWidth={2.4} strokeLinecap="round" />
      </svg> // two wavy lines: the pond's water
    );
  return ( // otherwise the burrow icon
    // the icon canvas, hidden from assistive tech
    <svg aria-hidden="true" focusable="false" width={44} height={44} viewBox="0 0 24 24">
      {/* the mound's outline */}
      <path d="M 2,20 Q 12,4 22,20 Z" fill="#E69F00" stroke="#2B2340" strokeWidth={1.6} strokeLinejoin="round" />
      {/* the tunnel mouth */}
      <ellipse cx={12} cy={17} rx={3.4} ry={2.6} fill="#2B2340" />
    </svg> // a mound with a dark tunnel mouth: the burrow
  );
}

/**
 * The Habitat Hills board. Inputs: the item (its creatures), `onAnswer`, the motion flags and `celebrating`.
 * Returns the board. Side effects: calls `onAnswer` once per Done press.
 */
export default function HabitatHills({ item, onAnswer, celebrating = false }: ScienceBoardProps<ItemOf<"habitat_sort">>) {
  return ( // render the shared sorting board
    // the tray-and-bins board with this item's creatures and homes
    <SortBoard
      testId="habitat-hills" // stable test hook
      things={item.creatures} // the item's three creatures
      bins={HABITATS} // forest, pond, burrow
      binLabel={(home) => home} // the home's word is its own name
      binPhrase={(home) => `the ${home}`} // "the pond"
      binIcon={(home) => <HomeIcon home={home as Habitat} />} // the home's shape
      thingSize={72} // tray picture size
      ask="Where does it live?" // asked when a creature is picked
      pickFirst="Pick an animal first, then its home." // said when a home is tapped empty-handed
      onCommit={(homes) => onAnswer({ kind: "placed", homes })} // Done: creature → home
      disabled={celebrating} // the celebration beat freezes the board
    />
  );
}
