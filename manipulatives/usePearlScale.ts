/**
 * The pearl path's scale (`NumberPath.tsx`): one pearl pitch in CSS px, as wide as the card and as tall as the
 * play screen's board box allows, refitted whenever either changes size.
 *
 * It also says when the scale has just changed. Inky swims between pearls with a CSS transition on his position;
 * a turned or resized screen moves every pearl at once, and Inky must land with them at once rather than swim
 * (with the swim's overshoot) across a neighbouring pearl, where he would take that pearl's press.
 */
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react"; // the fit, and the last scale drawn
import { sceneRoomInBox, useBoardFitBox } from "../game/boardFit"; // the box the board must fit, and the height left in it
import { PITCH } from "./numberPathLayout"; // one pearl pitch in scene units

/**
 * The smallest a pearl pitch is drawn (CSS px) when the screen is short of room: on a sideways phone, whose task
 * words keep their own band above the path, the pearls are drawn down to here rather than run off screen. Every
 * pearl's press box stays 56 px, so neighbouring boxes overlap a little and a press at a pearl's centre is always
 * that pearl.
 */
const MIN_PITCH_PX = 36;
/** The biggest a pearl pitch is drawn (CSS px), so a tablet's path stays one calm row of pearls. */
const MAX_PITCH_PX = 100;

export interface PearlScale {
  /** The card the path is drawn in (its width sets the scale). */
  outerRef: RefObject<HTMLDivElement | null>;
  /** The drawn path itself (its place in the board box sets the height left). */
  stageRef: RefObject<HTMLDivElement | null>;
  /** CSS px per scene unit. */
  scale: number;
  /** True on the render where the scale has just changed: positions jump there instead of animating. */
  resized: boolean;
}

/**
 * Fit the path. Inputs: the drawn path's width and height in scene units, margins included. Returns the two refs to
 * attach, the scale, and whether it has just changed.
 */
export function usePearlScale(drawnW: number, drawnH: number): PearlScale {
  const outerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fitBox = useBoardFitBox();
  const [pitchPx, setPitchPx] = useState(64);
  useLayoutEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const fit = () => {
      const w = outer.clientWidth;
      if (!w) return;
      let px = (w * PITCH) / drawnW; // as wide as the card
      const box = fitBox?.current;
      const stage = stageRef.current;
      const room = box && stage ? sceneRoomInBox(box, stage) : null; // the height left for the path
      if (room !== null && room > 0) px = Math.min(px, (room * PITCH) / drawnH);
      setPitchPx(Math.max(MIN_PITCH_PX, Math.min(MAX_PITCH_PX, px)));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    if (fitBox?.current) ro.observe(fitBox.current);
    return () => ro.disconnect();
  }, [fitBox, drawnW, drawnH]);

  const drawn = useRef(pitchPx); // the pitch the last committed render drew
  const resized = drawn.current !== pitchPx;
  useEffect(() => {
    drawn.current = pitchPx; // after this render, the new pitch is the drawn one
  });
  return { outerRef, stageRef, scale: pitchPx / PITCH, resized };
}
