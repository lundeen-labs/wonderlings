/**
 * Unified activity backdrop for ALL 64 places across ALL 14 lands:
 * - Jungle Trail (4 places): dedicated close-up paintings (`grove`, `pond`, `cliffs`, `river` —
 *   where `river` loads `river_stage_base.webp` so Seesaw River's real wooden log pivots live).
 * - Jungle Canopy & Glade (3 places): `map_canopy_wide.webp` smoothly framed/zoomed onto the
 *   active animal's exact stage (`jaguar_rocks`, `toucan_treetops`, `hammock_hollow`).
 * - Lands 2–14 (57 places): `public/sprites/lands/<land>/map.webp` smoothly framed/zoomed onto
 *   the active animal's painted landmark from `world/land-maps.json` via `LivingPainting`.
 */

import { useLayoutEffect, useRef, useState } from "react";
import { openPlaceById } from "../../story/lands";
import { landMap, landMapUrl, landMaskUrl } from "../../world/landMaps";
import { CANOPY_LANDSCAPE } from "../../worldmap/journey";
import { JungleBackdrop, REGION_VARIANT } from "./JungleBackdrop";
import { LivingPainting, type PaintRect } from "./LivingPainting";
import { usePoseOnly } from "../characters/motionGate";

const CANOPY_IDS = new Set(["jaguar_rocks", "toucan_treetops", "hammock_hollow"]);
const CANOPY_ZOOM = 1.65;
const LAND_ZOOM = 1.58;

/** Compute a full-bleed zoomed `PaintRect` centered on `(focusX, focusY)` with zero black edges. */
function zoomedFocusRect(
  viewW: number,
  viewH: number,
  imgW: number,
  imgH: number,
  focusX: number,
  focusY: number,
  zoom: number,
): PaintRect {
  const aspect = imgW / imgH;
  const coverW = Math.max(viewW, viewH * aspect);
  const coverH = coverW / aspect;
  const width = coverW * zoom;
  const height = coverH * zoom;
  const u = Math.max(0, Math.min(1, focusX / imgW));
  const v = Math.max(0, Math.min(1, focusY / imgH));
  const rawLeft = viewW / 2 - u * width;
  const rawTop = viewH / 2 - v * height;
  // Clamp strictly so the painting always covers the entire viewport (zero empty margins).
  const left = Math.min(0, Math.max(viewW - width, rawLeft));
  const top = Math.min(0, Math.max(viewH - height, rawTop));
  return { left, top, width, height };
}

function ZoomedPaintingBackdrop({
  src,
  maskSrc,
  imgW,
  imgH,
  focusX,
  focusY,
  zoom,
  biome,
  calm,
  reducedMotion,
  testId,
  dataLand,
  placeId,
}: {
  src: string;
  maskSrc: string;
  imgW: number;
  imgH: number;
  focusX: number;
  focusY: number;
  zoom: number;
  biome: string;
  calm: boolean;
  reducedMotion: boolean;
  testId: string;
  dataLand: string;
  placeId: string;
}) {
  const still = usePoseOnly(reducedMotion, calm);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 1280, h: 800 });

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth || 1280, h: el.clientHeight || 800 });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rect = zoomedFocusRect(size.w, size.h, imgW, imgH, focusX, focusY, zoom);
  const objX = Math.max(0, Math.min(100, (focusX / imgW) * 100));
  const objY = Math.max(0, Math.min(100, (focusY / imgH) * 100));

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      data-testid={testId}
      data-land={dataLand}
      data-place={placeId}
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
    >
      <LivingPainting
        src={src}
        maskSrc={maskSrc}
        rect={rect}
        aspect={imgW / imgH}
        still={still}
        calm={calm}
        biome={biome}
        fallback={
          <img
            src={src}
            alt=""
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `${objX.toFixed(1)}% ${objY.toFixed(1)}%`,
              transform: `scale(${Math.min(zoom, 1.35)})`,
              transformOrigin: `${objX.toFixed(1)}% ${objY.toFixed(1)}%`,
            }}
          />
        }
      />
      {/* Gentle atmospheric depth wash keeps interactive items crisp against busy distant landmarks. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: calm ? "rgba(255, 255, 255, 0.30)" : "rgba(255, 252, 245, 0.14)",
        }}
      />
    </div>
  );
}

export interface PlaceBackdropProps {
  regionId: string | null;
  calm: boolean;
  calmGuide: boolean;
  reducedMotion: boolean;
}

export function PlaceBackdrop({ regionId, calm, calmGuide, reducedMotion }: PlaceBackdropProps) {
  if (regionId && REGION_VARIANT[regionId]) {
    return (
      <JungleBackdrop
        variant={REGION_VARIANT[regionId]}
        calm={calm}
        calmGuide={calmGuide}
        reducedMotion={reducedMotion}
      />
    );
  }
  if (regionId && CANOPY_IDS.has(regionId)) {
    const pt = CANOPY_LANDSCAPE.stages[regionId] ?? { x: 832, y: 464 };
    const { artPad, width, height } = CANOPY_LANDSCAPE;
    return (
      <ZoomedPaintingBackdrop
        src={`${import.meta.env.BASE_URL}sprites/jungle/map_canopy_wide.webp`}
        maskSrc={`${import.meta.env.BASE_URL}sprites/jungle/mask_map_canopy.webp`}
        imgW={width + artPad.x * 2}
        imgH={height + artPad.y * 2}
        focusX={pt.x + artPad.x}
        focusY={pt.y + artPad.y}
        zoom={CANOPY_ZOOM}
        biome="jungle"
        calm={calm}
        reducedMotion={reducedMotion}
        testId="canopy-backdrop"
        dataLand="jungle"
        placeId={regionId}
      />
    );
  }
  const open = regionId ? openPlaceById(regionId) : undefined;
  const landId = open?.land.id;
  const map = landId ? landMap(landId) : null;
  if (regionId && landId && map) {
    const pt = map.stages[regionId] ?? { x: map.width / 2, y: map.height / 2 };
    return (
      <ZoomedPaintingBackdrop
        src={landMapUrl(landId)}
        maskSrc={landMaskUrl(landId)}
        imgW={map.width}
        imgH={map.height}
        focusX={pt.x}
        focusY={pt.y}
        zoom={LAND_ZOOM}
        biome={landId}
        calm={calm}
        reducedMotion={reducedMotion}
        testId="land-backdrop"
        dataLand={landId}
        placeId={regionId}
      />
    );
  }
  return <JungleBackdrop variant="journey" calm={calm} calmGuide={calmGuide} reducedMotion={reducedMotion} />;
}
