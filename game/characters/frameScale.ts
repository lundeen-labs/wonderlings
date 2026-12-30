/**
 * Per-frame size-lock compensation across all 67 cast animals.
 *
 * Some illustrated sprite frames (e.g., mid-jump/fly celebrate frames or wide gestures)
 * were rendered smaller or larger than `idle_01.webp`. This module lazily loads the compact
 * precomputed manifest `sprites/frame-scales.json` once (zero entry JS bundle cost; cached
 * offline by the service worker) and returns the foot-anchored CSS scale factor keeping every
 * animal at one constant visual size during movement.
 */

import { useEffect, useState } from "react";

export type FrameScaleTable = Readonly<Record<string, Readonly<Record<string, number>>>>;

let cached: FrameScaleTable | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const fn of listeners) fn();
}

function ensureLoaded(): void {
  if (cached !== null || inflight !== null || typeof fetch !== "function") return;
  inflight = fetch(`${import.meta.env.BASE_URL}sprites/frame-scales.json`)
    .then((res) => {
      if (!res.ok) return null;
      const type = res.headers.get("content-type") ?? "";
      if (type.includes("text/html")) return null;
      return res.json() as Promise<FrameScaleTable>;
    })
    .then((data) => {
      cached = data && typeof data === "object" ? data : {};
      notify();
    })
    .catch(() => {
      cached = {};
      notify();
    })
    .finally(() => {
      inflight = null;
    });
}

/** Pure lookup returning the compensating scale factor for one animal frame (defaults to `1`). */
export function frameScaleOf(table: FrameScaleTable | null, animal: string, frameKey: string): number {
  const val = table?.[animal]?.[frameKey];
  return typeof val === "number" && Number.isFinite(val) && val > 0 ? val : 1;
}

/** Hook returning the constant-size compensating scale factor for the currently displayed frame. */
export function useFrameScale(animal: string, frameKey: string): number {
  const [table, setTable] = useState<FrameScaleTable | null>(cached);
  useEffect(() => {
    if (cached !== null) {
      if (table !== cached) setTable(cached);
      return;
    }
    const onLoad = () => setTable(cached);
    listeners.add(onLoad);
    ensureLoaded();
    return () => {
      listeners.delete(onLoad);
    };
  }, [table]);
  return frameScaleOf(table, animal, frameKey);
}
