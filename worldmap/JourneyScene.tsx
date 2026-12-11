/**
 * The journey map as one painted place (Tyler, 2026-10-17: the activities should be part of the
 * environment itself, and every element should look like it belongs to one world). The jungle, the
 * sandy path, Banana Grove's banana trees, Lily Pond, Tower Cliffs' bamboo and Seesaw River with its
 * stepping stones are a single illustration in the animals' own glossy cartoon style, painted over a
 * layout sketch of the app's own trail (`scripts/sprites/map_sketch.py`), so each place sits exactly
 * where its station stands.
 *
 * `MapBackdrop` is that painting filling the whole screen, alive (`LivingPainting`: rippling water,
 * swaying leaves, drifting sun rays and pollen), placed by `mapPlacement` so the stations laid over
 * it land on their stages. In calm mode it softens and holds still (no animal is laid over it: Zen lives
 * in Hammock Hollow only). Decorative only; the stations are buttons laid over it.
 */

import { usePoseOnly } from "../game/characters/motionGate";
import { LivingPainting } from "../game/environment/LivingPainting";
import type { JourneyLayout, PaintRect } from "./journey";

export function mapUrl(layout: JourneyLayout): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/map_${layout.art}_wide.webp`;
}

export function mapMaskUrl(layout: JourneyLayout): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/mask_map_${layout.art}.webp`;
}

export function MapBackdrop({
  layout,
  rect,
  calm = false,
  reducedMotion = false,
}: {
  layout: JourneyLayout;
  rect: PaintRect | null;
  calm?: boolean;
  reducedMotion?: boolean;
}) {
  const still = usePoseOnly(reducedMotion, calm);
  const pad = { x: layout.artPad.x / layout.width, y: layout.artPad.y / layout.height };
  return (
    <div
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-still={still ? "true" : "false"}
      style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none", background: "#3f8f4f" }}
    >
      <LivingPainting
        src={mapUrl(layout)}
        maskSrc={mapMaskUrl(layout)}
        rect={rect}
        pad={pad}
        aspect={layout.width / layout.height}
        still={still}
        calm={calm}
        fallback={
          <img
            src={mapUrl(layout)}
            alt=""
            draggable={false}
            data-testid="journey-scene"
            fetchPriority="high"
            style={
              rect
                ? {
                    position: "absolute",
                    left: rect.left - rect.width * pad.x,
                    top: rect.top - rect.height * pad.y,
                    width: rect.width * (1 + 2 * pad.x),
                    height: rect.height * (1 + 2 * pad.y),
                    maxWidth: "none",
                  }
                : { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }
            }
          />
        }
      />
      {calm && <div style={{ position: "absolute", inset: 0, background: "rgba(255, 255, 255, 0.22)" }} />}
    </div>
  );
}
