/**
 * Hammock Hollow's drop zone on the Stage (kept apart from the hammock drawing in `hammockArt.tsx`, which
 * loads with the number bond board): decorative, under the Stage's aria-hidden SVG layer.
 */

import type { SnapTarget } from "../interaction/scene";
import { PALETTE } from "./palette";

const INK = PALETTE.ink;

/**
 * The missing circle's drop zone as the Stage draws it over the board: a soft dashed outline (so the hammock
 * or nest stays the thing the child sees), glowing while a piece is held over it.
 */
export function BondSnapArt({ snap, box, hot }: { snap: SnapTarget; box: { w: number; h: number }; hot: boolean; pictorial: boolean }) {
  const { x, y } = snap.pos;
  return (
    <g className={hot ? "slot-hot" : undefined} data-snap-theme="hammock">
      {hot && <rect x={x - box.w / 2 - 6} y={y - box.h / 2 - 6} width={box.w + 12} height={box.h + 12} rx={24} fill={PALETTE.lemon} opacity={0.55} />}
      <rect
        x={x - box.w / 2}
        y={y - box.h / 2}
        width={box.w}
        height={box.h}
        rx={20}
        fill="none"
        stroke={INK}
        strokeOpacity={hot ? 0.55 : 0}
        strokeWidth={2}
        strokeDasharray="8 7"
      />
    </g>
  );
}
