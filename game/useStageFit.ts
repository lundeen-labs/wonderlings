/**
 * The fitted scale of a Stage board: how large the scene is drawn so it fills the width it is given
 * and, in the play screen's fit box, exactly the height left there (no scrolling, Done always on
 * screen). Without a box it estimates from the window: half of it on a tablet, the height left after
 * the padding and the Done row on a sideways phone. Refits whenever the stage or its box changes size
 * (rotation, a speech bubble, the keyboard).
 *
 * Split out of `Stage.tsx`, which keeps the pieces, the pointer and the drawing.
 */

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { sceneRoomInBox, useBoardFitBox } from "./boardFit"; // the play screen's fit box
import { matchesMedia, SHORT_SCREEN_QUERY } from "./viewport";

const MAX_SCALE = 2;
/** Height a sideways phone spends outside the board: page padding (32), board padding (8), Done row (72), slack (16). */
const SHORT_SCREEN_CHROME_PX = 128;
/** The smallest scale a board is drawn at; hit boxes grow to stay 56 px on screen below 1 (see hitMin). */
const MIN_FIT_SCALE = 0.3;

export interface StageFit {
  /** The board's outer element: the width it is given, and what the resize observer watches. */
  outerRef: RefObject<HTMLDivElement | null>;
  /** Screen px per scene px. */
  scale: number;
  /** The outer element's width at the last fit (0 before the first). */
  outerW: number;
}

/**
 * Input: the scene's bounds (scene px; only the size is read). Returns the outer element's ref, the
 * scale and the measured width. Re-measures when the bounds or the screen's fit box change.
 */
export function useStageFit(bounds: { w: number; h: number }): StageFit {
  const outerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [outerW, setOuterW] = useState(0);
  const fitBox = useBoardFitBox(); // the play screen's fit box, if this board sits in one
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      setOuterW(w);
      const byWidth = w / bounds.w;
      const box = fitBox?.current; // the box the whole board must fit inside, when the screen provides one
      const room = box ? sceneRoomInBox(box, el) : null; // the height left for the scene in that box
      let byHeight: number; // the largest scale the height allows
      if (room !== null) {
        byHeight = room / bounds.h; // fill the box exactly: no scrolling, Done always on screen
      } else {
        // No box: estimate from the window. Half of it leaves room for the prompt and Done on a tablet;
        // on a sideways phone the board takes the height left after the padding and the Done button.
        const vh = typeof window !== "undefined" ? window.innerHeight : 0; // window height
        const boardHeight = matchesMedia(SHORT_SCREEN_QUERY) ? vh - SHORT_SCREEN_CHROME_PX : vh * 0.5; // estimated room
        byHeight = vh > 0 ? Math.max(0, boardHeight) / bounds.h : Infinity;
      }
      setScale(Math.max(MIN_FIT_SCALE, Math.min(MAX_SCALE, byWidth, byHeight))); // never so small the pieces vanish
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit); // refit when the stage or its box changes size (rotation, a bubble, the keyboard)
    ro.observe(el);
    if (fitBox?.current) ro.observe(fitBox.current);
    return () => ro.disconnect();
  }, [bounds, fitBox]);
  return { outerRef, scale, outerW };
}
