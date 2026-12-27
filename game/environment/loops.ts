/**
 * Which paintings ship a seamless video loop (made by `scripts/sprites/loop.py`: Wan 2.2, first frame = last frame),
 * and where its files are. The living painting draws a loop only inside the painting's motion mask, so the water
 * flows and the leaves sway while everything else stays the sharp still picture (game/environment/LivingPainting.tsx).
 *
 * A painting is named by its file's stem ("map_landscape_wide" for `sprites/jungle/map_landscape_wide.webp`); its
 * loop sits beside it as `<stem>.loop.webm` (AV1) and `<stem>.loop.mp4` (H.264). Add a stem here only once both
 * files are in `public/sprites/` (a test checks every listed loop exists).
 */

/** The painting stems that have a loop. */
export const LOOPED_PAINTINGS: readonly string[] = [];

/**
 * The loop files for a painting, or null when it has none. Input: the painting's URL (any base path). Returns the
 * WebM and MP4 URLs beside it. Pure.
 */
export function loopFor(src: string): { webm: string; mp4: string } | null {
  const stem = src.split("/").pop()?.replace(/\.webp$/, "") ?? ""; // the painting's file stem
  if (!LOOPED_PAINTINGS.includes(stem)) return null; // no loop shipped for it
  const base = src.replace(/\.webp$/, ""); // the URL without its extension
  return { webm: `${base}.loop.webm`, mp4: `${base}.loop.mp4` }; // the two encodings beside it
}
