/**
 * A land's painted adventure map, alive like the Jungle's (`worldmap/JourneyScene.tsx`): the painting fills the screen
 * on the GPU (`LivingPainting`: its water ripples, its leaves sway, sun rays drift) and each place's guide stands on the
 * stage painted for it, with a card over its head naming the place, what it teaches and how far the child has come.
 * The whole place is the button. Decorative parts are hidden from screen readers; each place's button says it all.
 */

import type { CSSProperties, RefObject } from "react";
import { Character } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { biomeFor } from "../game/environment/biomes";
import { type DisturbanceSource, type HabitatAnchor, habitatPoseStyle, type WorldRipple } from "../game/environment/habitat";
import { LivingPainting } from "../game/environment/LivingPainting";
import type { ActiveReaction } from "../game/environment/useHabitatInteraction";
import type { LabelOffset } from "../game/stationLabels";
import { gradeBadgeLabel } from "../story/gradeCatalog";
import type { Place } from "../story/types";
import type { PaintRect } from "../worldmap/journey";
import { SUBJECT_LOOK, type Subject } from "./graph";
import { type LandMap, landMapUrl, landMaskUrl } from "./landMaps";
import { AreaDot, HostFace, SubjectIcon } from "./pieces";
import type { AreaDot as AreaDotState } from "./state";

/**
 * The painting behind a land's page, filling its box. Inputs: the land's id, the map, where the painting goes (null
 * covers the box), how far it bleeds past its box to the screen's edges, and the motion flags. Returns the living painting, with a plain picture until WebGL draws.
 */
/** How far past its box a backdrop reaches on each side, in CSS px: out to the screen's edges, past the page's margin. */
export interface Bleed {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** No bleed: the backdrop fills its box exactly. */
export const NO_BLEED: Bleed = { left: 0, top: 0, right: 0, bottom: 0 };

export function LandBackdrop({
  map,
  rect,
  bleed = NO_BLEED,
  calm,
  reducedMotion,
  ripplesRef,
  gustRef,
  habitats,
}: {
  map: LandMap;
  rect: PaintRect | null;
  bleed?: Bleed;
  calm: boolean;
  reducedMotion: boolean;
  ripplesRef?: RefObject<readonly WorldRipple[]>;
  gustRef?: RefObject<number>;
  habitats?: readonly HabitatAnchor[];
}) {
  const still = usePoseOnly(reducedMotion, calm); // motion off in calm mode and with reduced motion
  const src = landMapUrl(map.landId); // the painting
  const placed = rect ? { ...rect, left: rect.left + bleed.left, top: rect.top + bleed.top } : null; // the painting's place inside the bled box
  const climate = biomeFor(map.landId);
  return (
    <div aria-hidden="true" data-testid="land-backdrop" data-biome={climate.id} data-still={still ? "true" : "false"} style={{ position: "absolute", left: -bleed.left, top: -bleed.top, right: -bleed.right, bottom: -bleed.bottom, zIndex: 0, overflow: "hidden", pointerEvents: "none", background: climate.backdropBg }}>
      <LivingPainting
        src={src}
        maskSrc={landMaskUrl(map.landId)}
        rect={placed}
        aspect={map.width / map.height}
        still={still}
        calm={calm}
        biome={climate.id}
        ripplesRef={ripplesRef}
        gustRef={gustRef}
        habitats={habitats}
        motionLandId={map.landId}
        fallback={
          // Before the first GPU frame, and where WebGL2 is missing: the painting itself, placed the same way.
          <img src={src} alt="" draggable={false} fetchPriority="high" style={placed ? { position: "absolute", left: placed.left, top: placed.top, width: placed.width, height: placed.height, maxWidth: "none" } : { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        }
      />
      {calm && <div style={{ position: "absolute", inset: 0, background: "rgba(255, 255, 255, 0.22)" }} />} {/* calm mode softens the painting */}
    </div>
  );
}

/** What a screen reader hears for each dot state. */
const DOT_WORDS: Record<AreaDotState, string> = {
  ring: "not started", // an empty ring
  half: "started", // a half-filled ring
  star: "helped", // a star: every skill mastered
};

export interface LandStationProps {
  place: Place;
  map: LandMap;
  /** The land's subject (its word and colour on the card). */
  subject: Subject;
  dot: AreaDotState;
  /** The area can be played now; otherwise tapping it lets its guide say hello. */
  playable: boolean;
  /** The guide's height in CSS px. */
  guideSize: number;
  calm: boolean;
  reducedMotion: boolean;
  /** Compact wrapping card styling for phone layouts. */
  compact?: boolean;
  /** Collision-resolved offset relative to the station button's top-left corner. */
  labelOffset?: LabelOffset;
  index?: number;
  gust?: number;
  phase?: number;
  reaction?: ActiveReaction;
  onDisturb?: (u: number, v: number, source: DisturbanceSource, targetAnimalId?: string) => void;
  onStart: () => void;
  onHello: () => void;
}

/**
 * One place on a land's map: its guide on its painted stage with the card over its head. Inputs: see
 * `LandStationProps`. Returns a button placed by the stage's share of the painting, so it stays on its stage at any
 * scale (the parent box is the painting's rectangle).
 */
export function LandStation({
  place,
  map,
  subject,
  dot,
  playable,
  guideSize,
  calm,
  reducedMotion,
  compact = false,
  labelOffset,
  index = 0,
  gust = 0.3,
  phase = 0,
  reaction,
  onDisturb,
  onStart,
  onHello,
}: LandStationProps) {
  const stage = map.stages[place.id]; // where the guide's feet rest
  const look = SUBJECT_LOOK[subject]; // the subject's word and colour
  const topic = place.topic ?? place.name; // what the place teaches
  const gradePill = gradeBadgeLabel(place.grade);
  const still = usePoseOnly(reducedMotion, calm);
  const climate = biomeFor(map.landId);
  const pose = habitatPoseStyle(place.guide.cast, map.landId, phase, gust, still, index, Boolean(reaction));
  // Compensate for the ~6.6% transparent padding below character sprite soles so feet plant firmly on the stage.
  const footDropPx = Math.round(guideSize * 0.06);
  const ambientShadowStyle: CSSProperties = {
    left: "12%",
    right: "12%",
    bottom: -3,
    height: "15%",
    borderRadius: "50%",
    background: `radial-gradient(ellipse at 50% 50%, ${climate.shadowTint} 0%, rgba(16, 36, 22, 0.22) 55%, transparent 80%)`,
    mixBlendMode: "multiply",
  };
  const coreShadowStyle: CSSProperties = {
    left: "24%",
    right: "24%",
    bottom: 0,
    height: "7.5%",
    borderRadius: "50%",
    background: "radial-gradient(ellipse at 50% 50%, rgba(10, 24, 16, 0.72) 0%, rgba(10, 24, 16, 0.28) 58%, transparent 100%)",
    mixBlendMode: "multiply",
  };
  const edge = stage.x > map.width * 0.8 ? "right" : stage.x < map.width * 0.2 ? "left" : "middle"; // keep the card inside the map near its edges
  const label = playable
    ? `${place.name}: ${look.word}, ${topic}, ${DOT_WORDS[dot]}` // a playable area
    : `${place.name}: ${look.word}, ${topic}. Hear ${place.guide.name}.`; // fallback when inactive: its guide says hello
  const u = stage.x / map.width;
  const v = stage.y / map.height;
  return (
    <button
      type="button"
      data-testid={`area-${place.id}`}
      data-dot={dot}
      data-station=""
      {...(playable ? { "data-wiggle": "" } : { "data-hello": "" })} // a playable place wiggles; a painted-only one says hello
      aria-label={label}
      onPointerEnter={() => onDisturb?.(u, v, "animal", place.guide.cast)}
      onClick={() => {
        onDisturb?.(u, v, "animal", place.guide.cast);
        if (playable) onStart();
        else onHello();
      }}
      className="jg-station jg-card-in absolute flex cursor-pointer flex-col items-center justify-end border-0 bg-transparent p-0"
      style={{ left: `${u * 100}%`, top: `${v * 100}%`, transform: "translate(-50%, -100%)", transformOrigin: "50% 100%" }} // feet on the stage
    >
      {/* The card over the guide's head: collision-resolved on phones or anchored inward near edges on desktop. */}
      <span
        aria-hidden="true" // the button's label says all of this aloud
        className={`absolute flex flex-col ${labelOffset ? "items-center" : `bottom-full mb-1 ${edge === "right" ? "items-end" : edge === "left" ? "items-start" : "items-center"}`}`}
        style={
          labelOffset
            ? { left: labelOffset.dx, top: labelOffset.dy, width: labelOffset.maxWidth }
            : edge === "right"
              ? { right: -6 }
              : edge === "left"
                ? { left: -6 }
                : { left: "50%", transform: "translateX(-50%)" }
        }
      >
        <span
          data-testid={`area-label-${place.id}`}
          className={`relative flex flex-col items-start rounded-2xl border-2 border-jg-ink/60 bg-white/85 leading-tight text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.25)] backdrop-blur-sm ${
            compact
              ? "w-full whitespace-normal rounded-xl px-1.5 py-0.5 pr-4 leading-[1.08]"
              : "whitespace-nowrap bg-white/80 px-2 py-0.5 pr-5"
          }`}
        >
          <span className="absolute top-0.5 right-0.5">
            <AreaDot state={dot} size={compact ? 10 : 12} /> {/* how far the child has come here */}
          </span>
          <span className={compact ? "text-[11px] font-black leading-[1.08]" : "text-[0.85rem] font-black short:text-[0.75rem]"}>{place.name}</span> {/* e.g. Shell Beach */}
          <span className={`flex flex-wrap items-center gap-x-1 gap-y-0 ${compact ? "text-[9.5px] font-bold leading-[1.08]" : "text-[0.7rem] font-black short:text-[0.62rem]"}`}>
            <SubjectIcon subject={subject} size={compact ? 10 : 11} /> {/* the subject's picture */}
            <span className={`rounded-full bg-jg-ink px-1 text-white ${compact ? "text-[8px]" : ""}`}>{look.word.toUpperCase()}</span> {/* e.g. MATH, on a dark tag */}
            <span
              data-testid={`grade-${place.id}`}
              className={`rounded-full border border-jg-ink/60 bg-white px-1 font-black text-jg-ink ${compact ? "text-[8px]" : "text-[0.62rem]"}`}
            >
              {gradePill}
            </span>
            <span>{topic}</span> {/* e.g. Taking Away */}
          </span>
        </span>
      </span>
      {/* The guide on its stage, integrated with two-layer multiply contact shadow & grounded feet. */}
      <span aria-hidden="true" className="relative block" style={{ width: guideSize, height: guideSize }}>
        <span className="absolute block" style={ambientShadowStyle} />
        <span className="absolute block" style={coreShadowStyle} />
        <span
          className="relative block"
          style={{
            filter: calm ? undefined : climate.ambientFilter,
            transform: still
              ? `translate3d(0px, ${footDropPx}px, 0)`
              : `translate3d(${pose.dx.toFixed(1)}px, ${(pose.dy + footDropPx).toFixed(1)}px, 0) rotate(${pose.rotDeg.toFixed(2)}deg) scale(${pose.scaleX.toFixed(3)}, ${pose.scaleY.toFixed(3)})`,
            transformOrigin: "50% 94%",
            transition: "transform 64ms linear",
          }}
        >
          {place.guide.sprite ? (
            <Character
              animal={place.guide.sprite}
              state={reaction?.state ?? "idle"}
              pulse={reaction?.pulse ?? 0}
              size={guideSize}
              calm={calm}
              reducedMotion={reducedMotion}
              lively
            /> // the drawn animal
          ) : (
            <span className="absolute inset-x-0 bottom-0 flex justify-center">
              <HostFace name={place.guide.name} size={Math.round(guideSize * 0.62)} /> {/* not drawn yet: its name tag */}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
