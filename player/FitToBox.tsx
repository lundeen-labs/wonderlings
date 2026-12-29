/**
 * Shrinks a tap-only HTML board that is taller or wider than its box until it fits,
 * so no control falls off the bottom of the screen. Drag boards size themselves on
 * Stage and pass `enabled={false}` so pointer coordinates are never scaled twice.
 */

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

/** A board drawn smaller than this fraction of its size is not worth shrinking for. */
const FIT_SLACK = 0.985;

export function FitToBox({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    if (!enabled) {
      setScale(1);
      return;
    }
    const el = ref.current;
    // The board box is this wrapper's parent. (Not the board's ref: a parent's ref is attached after this
    // child's layout effect runs, so it would still be empty here.)
    const outer = el?.parentElement;
    if (!el || !outer) return;
    const measure = () => {
      const h = el.scrollHeight;
      const w = el.scrollWidth;
      if (!h || !outer.clientHeight) return;
      const raw = Math.min(1, outer.clientHeight / h, outer.clientWidth / Math.max(w, 1));
      const next = raw >= FIT_SLACK ? 1 : raw;
      setScale((s) => (Math.abs(s - next) < 0.002 ? s : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(outer);
    for (const child of Array.from(el.children)) ro.observe(child);
    // A board loads as its own chunk, so the renderer's root can arrive after this runs: watch for it.
    const mo =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(() => {
            for (const child of Array.from(el.children)) ro.observe(child);
            measure();
          });
    mo?.observe(el, { childList: true });
    return () => {
      ro.disconnect();
      mo?.disconnect();
    };
  }, [enabled]);
  const shrunk = scale < 1;
  return (
    <div
      ref={ref}
      data-board-fit=""
      data-fit-scale={shrunk ? scale.toFixed(3) : undefined}
      className="h-full"
      style={shrunk ? { transform: `scale(${scale})`, transformOrigin: "top center" } : undefined}
    >
      {children}
    </div>
  );
}
