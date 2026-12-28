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
 * it land on their stages. In calm mode it softens and holds still, and Zen the Sloth hangs from the
 * canopy, as on every other screen. Decorative only; the stations are buttons laid over it.
 */

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { Character } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { type HabitatAnchor, isAquaticHabitat, type WorldRipple } from "../game/environment/habitat";
import { LivingPainting } from "../game/environment/LivingPainting";
import { type HabitatResident, useHabitatInteraction } from "../game/environment/useHabitatInteraction";
import type { JourneyLayout, PaintRect } from "./journey";

const NO_RESIDENTS: readonly HabitatResident[] = [];

export function mapUrl(layout: JourneyLayout): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/map_${layout.art}_wide.webp`;
}

export function mapMaskUrl(layout: JourneyLayout): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/mask_map_${layout.art}.webp`;
}

export function mapForegroundUrl(layout: JourneyLayout): string | null {
  return layout.art === "landscape" || layout.art === "canopy"
    ? `${import.meta.env.BASE_URL}sprites/jungle/fg_map_${layout.art}_wide.webp`
    : null;
}

export function MapForeground({
  layout,
  rect,
  still = false,
}: {
  layout: JourneyLayout;
  rect: PaintRect | null;
  gust?: number;
  still?: boolean;
}) {
  const src = mapForegroundUrl(layout);
  if (!src) return null;
  const pad = { x: layout.artPad.x / layout.width, y: layout.artPad.y / layout.height };
  return (
    <div
      aria-hidden="true"
      data-testid="jungle-foreground"
      data-still={still ? "true" : "false"}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <img
        src={src}
        alt=""
        draggable={false}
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
    </div>
  );
}

const STAGE_ANIMALS: Readonly<Record<string, string>> = {
  number_meadow: "beaker",
  fact_forest: "rhythm",
  place_valley: "atlas",
  balance_bay: "pixel",
  toucan_treetops: "palette",
  jaguar_rocks: "sage",
  hammock_hollow: "zen",
};

export function MapBackdrop({
  layout,
  rect,
  calm = false,
  reducedMotion = false,
  ripplesRef,
  gustRef,
  onTap,
}: {
  layout: JourneyLayout;
  rect: PaintRect | null;
  calm?: boolean;
  reducedMotion?: boolean;
  ripplesRef?: RefObject<readonly WorldRipple[]>;
  gustRef?: RefObject<number>;
  onTap?: (u: number, v: number) => void;
}) {
  const still = usePoseOnly(reducedMotion, calm);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const pad = { x: layout.artPad.x / layout.width, y: layout.artPad.y / layout.height };
  const fullW = layout.width + 2 * layout.artPad.x;
  const fullH = layout.height + 2 * layout.artPad.y;
  const habitats = useMemo<HabitatAnchor[]>(
    () =>
      Object.entries(layout.stages).map(([id, pt]) => ({
        u: (pt.x + layout.artPad.x) / fullW,
        v: (pt.y + layout.artPad.y) / fullH,
        radiusUv: 0.045,
        aquatic: isAquaticHabitat(STAGE_ANIMALS[id] ?? id, "jungle"),
      })),
    [layout, fullW, fullH],
  );
  const localHabitat = useHabitatInteraction("jungle", NO_RESIDENTS, still || Boolean(onTap));
  const activeRipplesRef = ripplesRef ?? localHabitat.ripplesRef;
  const activeGustRef = gustRef ?? localHabitat.gustRef;
  const handleTap = onTap ?? ((u: number, v: number) => localHabitat.emitDisturbance(u, v, "tap"));

  useEffect(() => {
    const parent = backdropRef.current?.parentElement;
    if (!parent || still) return;
    const onPointerDown = (e: PointerEvent) => {
      const box = parent.getBoundingClientRect();
      const base = rect ?? { left: 0, top: 0, width: box.width || 1, height: box.height || 1 };
      const rLeft = base.left - base.width * pad.x;
      const rTop = base.top - base.height * pad.y;
      const rWidth = base.width * (1 + 2 * pad.x);
      const rHeight = base.height * (1 + 2 * pad.y);
      const u = (e.clientX - box.left - rLeft) / Math.max(1, rWidth);
      const v = (e.clientY - box.top - rTop) / Math.max(1, rHeight);
      handleTap(u, v);
    };
    parent.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => parent.removeEventListener("pointerdown", onPointerDown);
  }, [handleTap, pad.x, pad.y, rect, still]);

  return (
    <div
      ref={backdropRef}
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-biome="jungle"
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
        biome="jungle"
        ripplesRef={activeRipplesRef}
        gustRef={activeGustRef}
        habitats={habitats}
        motionLandId={layout.art === "landscape" ? "jungle" : layout.art === "canopy" ? "canopy" : undefined}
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
      {calm && (
        // Calm mode: Zen the Sloth hangs quietly from the canopy at the top of the screen.
        <div data-testid="calm-zen" style={{ position: "absolute", top: 0, right: "7%" }}>
          <Character animal="zen" state="idle" size={132} calm />
        </div>
      )}
    </div>
  );
}
