/**
 * R08 Tile Builder (RF.K.3.a-b, RF.1.3.b), Tile Workshop in Alphabet Orchard. The word's picture, three empty
 * slots and the letter tiles (the word's letters plus two taught extras) in an order fixed by the item id.
 * Tapping a tile places it in the next empty slot; tapping a filled slot sends its tile back to the tray.
 * Done commits `{ kind: "tiles", letters }` once all three slots are filled; before that it only says so.
 * The picture carries no printed word, so the word is built by sound. The board never grades.
 */

import { useEffect, useRef, useState } from "react"; // React's effect, ref and state hooks
import DoneButton from "../../game/DoneButton"; // the shared golden Done button
import { LiveRegion, WordPicture, cardButton, isStill, orderById, wiggle } from "./shared"; // the shared board pieces
import type { ReadingBoardProps, TileBuildItem } from "./types"; // the board props and its item type

/** How many slots the word is built in: every Wave B tile word is a three-letter CVC word. */
const SLOT_COUNT = 3; // C, V, C

/**
 * The tray order of the tiles, as indexes into `item.tiles`: shuffled by the item id, and turned by one place
 * if the shuffle happened to lay the word out in order at the front (so the tray never spells the answer).
 * Input: the tile_build item. Output: the tile indexes in tray order.
 */
export function trayOrder(item: TileBuildItem): number[] { // the tile tray's fixed order
  const order = orderById(item.id, item.tiles.map((_, i) => i)); // the id's fixed order of tile indexes
  const front = order.slice(0, item.word.length).map((i) => item.tiles[i]).join(""); // the letters at the front of the tray
  return front === item.word ? [...order.slice(1), order[0]] : order; // turn by one place when the front spells the word
}

/**
 * The Tile Builder board. Keyed by item id so a new item starts with empty slots. Inputs: the tile_build
 * item, the commit callback and the motion and celebration switches. Output: the board.
 */
export default function TileBuilder(props: ReadingBoardProps<TileBuildItem>) { // the component: its props come from ReadingBoardProps
  return <TileBuilderBoard key={props.item.id} {...props} />; // fresh empty slots for every item
}

/**
 * The board itself. Side effects: calls `onAnswer` when Done is pressed with every slot filled; announces
 * every move; after a tile is placed, moves keyboard focus to the next tile left in the tray (or to Done).
 */
function TileBuilderBoard({ item, onAnswer, reducedMotion, calmMode = false, celebrating = false }: ReadingBoardProps<TileBuildItem>) { // the component: its props come from ReadingBoardProps
  const still = isStill(reducedMotion, calmMode); // no motion under reduced motion or calm mode
  const tray = trayOrder(item); // the tile indexes in their fixed tray order
  const [slots, setSlots] = useState<(number | null)[]>(() => Array.from({ length: SLOT_COUNT }, () => null)); // the tile index in each slot, or null
  const [message, setMessage] = useState(""); // what the live region last said
  const [focusAfterPlace, setFocusAfterPlace] = useState(0); // bumps after each placing, to move focus on
  const board = useRef<HTMLDivElement>(null); // the board's element, to find the button to focus
  const placed = new Set(slots.filter((s): s is number => s !== null)); // the tiles already in a slot

  useEffect(() => { // after a move, put focus where it belongs
    if (focusAfterPlace === 0) return; // nothing placed yet: leave focus where it is
    const nextTile = board.current?.querySelector<HTMLButtonElement>('[data-tile-free="true"]'); // the first tile left in the tray
    const doneButton = board.current?.querySelector<HTMLButtonElement>('[data-testid="tile-done"]'); // the Done button
    (slots.includes(null) ? (nextTile ?? doneButton) : doneButton)?.focus(); // keep building, or go to Done when full
  }, [focusAfterPlace, slots]); // runs after each placing has rendered

  /** Place a tray tile into the next empty slot and announce it. Input: the tile's index in `item.tiles`. */
  const place = (tile: number) => { // places a tile
    if (celebrating) return; // the celebration beat takes no input
    const slot = slots.indexOf(null); // the next empty slot
    if (slot === -1) { // every slot is already filled
      setMessage("All slots are full"); // say why nothing moved
      return; // nothing to place
    }
    setSlots(slots.map((s, i) => (i === slot ? tile : s))); // put the tile in that slot
    setMessage(`${item.tiles[tile]} in slot ${slot + 1}`); // "m in slot 1"
    setFocusAfterPlace((n) => n + 1); // move focus on after this render
  };

  /** Send a filled slot's tile back to the tray and announce it. Input: the slot index. */
  const tapSlot = (slot: number) => { // handles a tap on one slot
    if (celebrating) return; // the celebration beat takes no input
    const tile = slots[slot]; // the tile in this slot, if any
    if (tile === null) { // an empty slot has nothing to send back
      setMessage(`Slot ${slot + 1} is empty`); // say what is there
      return; // nothing moves
    }
    setSlots(slots.map((s, i) => (i === slot ? null : s))); // empty the slot
    setMessage(`${item.tiles[tile]} back to the tray`); // "m back to the tray"
  };

  /** Commit the built word, or say the slots are not all filled yet (an untouched board commits nothing). */
  const done = () => { // commits, or reminds
    if (celebrating) return; // the celebration beat takes no input
    if (slots.includes(null)) { // a slot is still empty (always so on an untouched board)
      setMessage("Fill all three slots first"); // a short reminder instead of a graded miss
      return; // nothing is committed
    }
    onAnswer({ kind: "tiles", letters: slots.map((s) => item.tiles[s as number]) }); // the answer shape gradeReading reads for tile_build
  };

  return ( // the board's markup
    <div ref={board} data-testid="tile-builder" data-celebrating={celebrating ? "true" : "false"} className="flex flex-col items-center gap-5 text-jg-ink"> {/* the board's frame */}
      <div className="rounded-[28px] border-[3px] border-jg-ink bg-white p-3 shadow-[0_6px_0_var(--color-jg-ink)]"> {/* the board's frame */}
        <WordPicture word={item.word} size={160} /> {/* the word to build, as a picture only */}
      </div>
      <fieldset data-testid="tile-slots" className="m-0 flex justify-center gap-3 border-0 p-0"> {/* a named group of buttons */}
        <legend className="sr-only">Word slots</legend> {/* names the slots for screen readers */}
        {slots.map((tile, i) => ( // one button per slot
          <button // a real button: tap, Enter and Space all press it
            key={i} // slots are fixed places, so the index is their identity
            type="button" // never submits a form
            data-testid={`tile-slot-${i}`} // a stable hook for tests and the player
            data-letter={tile === null ? "" : item.tiles[tile]} // the letter in the slot, for tests
            aria-label={tile === null ? `Slot ${i + 1}, empty` : `Slot ${i + 1}, ${item.tiles[tile]}. Tap to send it back`} // the state in words
            disabled={celebrating} // no input through the celebration beat
            onClick={() => tapSlot(i)} // tap or Enter/Space on a slot
            className={cardButton(still, `h-20 w-20 text-5xl font-black ${tile === null ? "border-dashed" : "border-solid bg-jg-lemon"}`)} // dashed when empty, solid with a letter when filled
            {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
          >
            {tile !== null && <span className={still ? "" : "jg-pop"}>{item.tiles[tile]}</span> /* the placed letter */}
          </button>
        ))}
      </fieldset>
      <fieldset data-testid="tile-tray" className="m-0 flex flex-wrap justify-center gap-3 border-0 p-0"> {/* a named group of buttons */}
        <legend className="sr-only">Letter tiles</legend> {/* names the tray for screen readers */}
        {tray.map((tile) => // each tile's place in the tray
          placed.has(tile) ? ( // a placed tile leaves an empty outline
            <span key={tile} aria-hidden="true" className="block h-16 w-16 rounded-[18px] border-[3px] border-dashed border-jg-ink opacity-50" /> // the empty spot a placed tile left
          ) : ( // a tile still in the tray is a button
            <button // a real button: tap, Enter and Space all press it
              key={tile} // tile indexes are unique
              type="button" // never submits a form
              data-testid={`tile-${item.tiles[tile]}`} // a stable hook for tests and the player
              data-tile-free="true" // marks a tile still in the tray, for the focus move
              aria-label={item.tiles[tile]} // the accessible name is the letter
              disabled={celebrating} // no input through the celebration beat
              onClick={() => place(tile)} // tap or Enter/Space places the tile
              className={cardButton(still, "h-16 w-16 text-4xl font-black")} // a big letter tile
              {...wiggle(still)} // the app's tap wiggle, only when motion is allowed
            >
              {item.tiles[tile] /* the tile's letter */}
            </button>
          ),
        )}
      </fieldset>
      <DoneButton testId="tile-done" onClick={done} disabled={celebrating} /> {/* commits the built word */}
      <LiveRegion message={message} testId="tile-live" /> {/* announces "m in slot 1" */}
    </div>
  );
}
