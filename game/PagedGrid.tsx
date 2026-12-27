/**
 * A grid of cards that always fits the room it is given, paging with big arrows instead of scrolling
 * (Tyler, 2026-11-01: "I don't want the kids to have to scroll at all"; arrows are how the child moves on).
 *
 * The grid measures its own box (it should be a flex child with min-height 0), works out how many columns
 * of at least `minCardWidth` and rows of `cardHeight` fit, and shows one page of that many cards. When there
 * are more cards than fit, a ◀ and a ▶ button (64 px, well above the touch floor) turn the page, and "2 of 3" says where
 * the child is (also read out to a screen reader). Used by Jungle Friends and the free-play picker.
 */
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

export interface PagedGridProps<T> {
  /** Everything to show, in order. */
  items: readonly T[];
  /** One card for an item; `index` is its position in `items`. */
  renderItem: (item: T, index: number) => ReactNode;
  /** A stable key per item. */
  keyOf: (item: T) => string;
  /** The narrowest a card may be, and every card's height, in CSS px. */
  minCardWidth: number;
  cardHeight: number;
  /** Space between cards in CSS px. */
  gap?: number;
  /** What the cards are, for the arrows' labels ("friends", "toys"). */
  noun: string;
  testId?: string;
}

const ARROW_PX = 64; // each arrow button's width (generous touch floor), plus room on both sides of the grid
const DOTS_PX = 20; // the page dots' row, kept inside the grid's own box so nothing hangs below it
const ARROW_GAP_PX = 12; // the space between each arrow and the cards; the measurement and the layout both use it

/** The paged grid described above. Returns the grid with its arrows when there is more than one page. */
export function PagedGrid<T>({ items, renderItem, keyOf, minCardWidth, cardHeight, gap = 12, noun, testId = "paged-grid" }: PagedGridProps<T>) {
  const boxRef = useRef<HTMLDivElement>(null); // the room the grid has
  const [fit, setFit] = useState<{ cols: number; rows: number; rowHeight: number; under: boolean } | null>(null); // how many cards fit and how tall; null until measured
  const [page, setPage] = useState(0); // the page on screen

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      if (box.clientWidth === 0 || box.clientHeight === 0) return; // not laid out (or a test DOM): show every card
      // Too narrow for a card between the two arrows (a 320 px phone with signposts both sides): the arrows step down
      // into the dots' row under the cards, so the grid never runs out of its box and under a signpost (2026-12-27).
      const under = box.clientWidth < minCardWidth + 2 * (ARROW_PX + ARROW_GAP_PX);
      const width = under ? box.clientWidth : Math.max(0, box.clientWidth - 2 * (ARROW_PX + ARROW_GAP_PX)); // leave room for the arrows and their gaps either side
      const cols = Math.max(1, Math.floor((width + gap) / (minCardWidth + gap))); // columns that fit
      const room = Math.max(0, box.clientHeight - (under ? ARROW_PX + ARROW_GAP_PX : DOTS_PX)); // height above the dots (or the arrows' row)
      const rows = Math.max(1, Math.floor((room + gap) / (cardHeight + gap))); // rows that fit (always at least one)
      const rowHeight = Math.min(cardHeight, room); // a single row shrinks to the room rather than spill over it
      setFit((was) => (was && was.cols === cols && was.rows === rows && was.rowHeight === rowHeight && was.under === under ? was : { cols, rows, rowHeight, under })); // only re-render on change
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure); // rotation, a resized window
    ro.observe(box);
    return () => ro.disconnect();
  }, [minCardWidth, cardHeight, gap]);

  const perPage = fit ? fit.cols * fit.rows : Math.max(1, items.length); // cards on one page (all of them until measured)
  const pages = Math.max(1, Math.ceil(items.length / perPage)); // pages needed
  const current = Math.min(page, pages - 1); // stay valid when a rotation makes pages bigger
  const shown = items.slice(current * perPage, current * perPage + perPage); // this page's cards
  const arrow = "flex shrink-0 cursor-pointer items-center justify-center rounded-full border-[3px] border-jg-ink bg-jg-golden font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 disabled:invisible"; // big round arrows

  const under = fit?.under === true; // the arrows sit in the row under the cards
  const prev = (
    <button type="button" data-testid={`${testId}-prev`} aria-label={`Previous ${noun}`} disabled={current === 0} onClick={() => setPage(current - 1)} className={arrow} style={{ width: ARROW_PX, height: ARROW_PX }}>
      <svg aria-hidden="true" focusable="false" width={28} height={28} viewBox="0 0 28 28">
        <path d="M18 5 L9 14 L18 23" fill="none" stroke="#2B2340" strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
  const next = (
    <button type="button" data-testid={`${testId}-next`} aria-label={`More ${noun}`} disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className={arrow} style={{ width: ARROW_PX, height: ARROW_PX }}>
      <svg aria-hidden="true" focusable="false" width={28} height={28} viewBox="0 0 28 28">
        <path d="M10 5 L19 14 L10 23" fill="none" stroke="#2B2340" strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
  // Page dots, not numbers: the filled dot is the page on screen; a screen reader hears "Page 2 of 3".
  const dots = pages > 1 && (
    <output aria-live="polite" aria-label={`Page ${current + 1} of ${pages}`} data-testid={`${testId}-page`} className={`pointer-events-none flex gap-1.5 rounded-full bg-white/80 px-2 py-1 ${under ? "" : "absolute bottom-0 left-1/2 -translate-x-1/2"}`}>
      {Array.from({ length: pages }, (_, i) => (
        <span key={i} aria-hidden="true" className={`block h-2.5 w-2.5 rounded-full border-2 border-jg-ink ${i === current ? "bg-jg-ink" : "bg-white"}`} />
      ))}
    </output>
  );

  return (
    <div
      ref={boxRef}
      data-testid={testId}
      data-page={current + 1}
      data-pages={pages}
      className={`relative flex min-h-0 flex-1 items-center justify-center ${under ? "flex-col" : ""}`}
      style={{ paddingBottom: under ? 0 : DOTS_PX, gap: ARROW_GAP_PX }} // the dots' row lives inside the box; the arrows stand the measured gap from the cards
    >
      {!under && prev}
      <ul
        className="m-0 grid list-none p-0"
        style={{ gridTemplateColumns: `repeat(${Math.min(fit?.cols ?? shown.length, Math.max(1, shown.length))}, minmax(${under ? 0 : minCardWidth}px, ${Math.round(minCardWidth * 1.4)}px))`, gridAutoRows: fit?.rowHeight ?? cardHeight, gap }} // fixed-height rows that fit
      >
        {shown.map((item, i) => (
          <li key={keyOf(item)} className="min-h-0 list-none overflow-hidden"> {/* each cell holds its card: nothing inside can push the screen */}
            {renderItem(item, current * perPage + i)}
          </li>
        ))}
      </ul>
      {under ? (
        <div className="flex shrink-0 items-center gap-3">
          {prev}
          {dots}
          {next}
        </div>
      ) : (
        <>
          {next}
          {dots}
        </>
      )}
    </div>
  );
}
