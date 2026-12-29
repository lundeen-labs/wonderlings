import type { CSSProperties } from "react";
import { Character, type CharacterState, ANIMALS } from "../game/characters";
import { biomeFor } from "../game/environment/biomes";
import { type DisturbanceSource, habitatPoseStyle } from "../game/environment/habitat";
import type { ActiveReaction } from "../game/environment/useHabitatInteraction";
import type { LabelOffset } from "../game/stationLabels";
import { PALETTE } from "../game/palette";
import type { Region } from "../rewards/catalog";
import { gradeBadgeLabel, PLACE_GRADE_CATALOG } from "../story/gradeCatalog";
import { AreaDot } from "../world/pieces";
import type { AreaDot as AreaDotState } from "../world/state";
import { type JourneyLayout } from "./journey";
import { useEffect, useRef, useState } from "react";

export const pctX = (layout: JourneyLayout, x: number) => `${(x / layout.width) * 100}%`;
export const pctY = (layout: JourneyLayout, y: number) => `${(y / layout.height) * 100}%`;

/**
 * What each station looks like and what it teaches. `subject` and `topic` are shown above the guide's
 * head so a grown-up (and a reading child) sees at a glance what the place is for; `practise` is the
 * sentence a screen reader hears.
 */
export const STATION_LOOK: Record<string, { colour: string; subject: string; topic: string; practise: string }> = {
  number_meadow: { colour: PALETTE.golden, subject: "Math", topic: "Counting", practise: "Count and compare" }, // Banana Grove
  fact_forest: { colour: PALETTE.aqua, subject: "Math", topic: "Adding to 20", practise: "Make ten and add" }, // Lily Pond
  place_valley: { colour: PALETTE.purple, subject: "Math", topic: "Tens & Ones", practise: "Tens and ones" }, // Tower Cliffs
  balance_bay: { colour: PALETTE.sky, subject: "Math", topic: "Equal Sides", practise: "Make both sides equal" }, // Seesaw River
  jaguar_rocks: { colour: PALETTE.golden, subject: "Math", topic: "Quick Looks", practise: "See how many at a glance" }, // Jaguar Rocks
  toucan_treetops: { colour: PALETTE.coral, subject: "Math", topic: "Patterns & Sorting", practise: "Copy, grow and sort patterns" }, // Toucan Treetops
  hammock_hollow: { colour: PALETTE.peach, subject: "Math", topic: "Adding & Taking Away", practise: "Two parts make a whole" }, // Hammock Hollow
};

export interface MapStationProps {
  region: Region;
  index: number;
  layout: JourneyLayout;
  /** The guide's height on screen, in CSS px (a share of the map's drawn width). */
  guideSize: number;
  open: boolean;
  waitingOn: string | null;
  focused: boolean;
  /** Reduced motion or calm mode: the focused place changes size at once instead of growing. */
  still: boolean;
  calm: boolean;
  reducedMotion: boolean;
  /** Compact wrapping label styling for phone layouts. */
  compact?: boolean;
  /** Mastery progress dot matching outer-land `LandStation` (ring / half / star). */
  dot?: AreaDotState;
  /** Collision-resolved offset relative to the station button's top-left corner. */
  labelOffset?: LabelOffset;
  gust?: number;
  phase?: number;
  reaction?: ActiveReaction;
  onDisturb?: (u: number, v: number, source: DisturbanceSource, targetAnimalId?: string) => void;
  onChoose: () => void;
  onFocusStation: () => void;
}

/**
 * One place on the Jungle map: its guide stands on the stage painted for it with biome contact
 * lighting, subtle ecological home motion, and a translucent topic banner over its head.
 */
export function MapStation({
  region,
  index,
  layout,
  guideSize,
  open,
  waitingOn,
  focused,
  still,
  calm,
  reducedMotion,
  compact = false,
  dot = "ring",
  labelOffset,
  gust = 0.3,
  phase = 0,
  reaction,
  onDisturb,
  onChoose,
  onFocusStation,
}: MapStationProps) {
  const look = STATION_LOOK[region.id] ?? STATION_LOOK.number_meadow;
  const stage = layout.stages[region.id];
  const guide = ANIMALS[region.guide];
  const gradeMeta = PLACE_GRADE_CATALOG[region.id];
  const gradePill = gradeMeta ? gradeBadgeLabel(gradeMeta.grade) : null;
  // The guide waves each time the child comes to the place.
  const [pulse, setPulse] = useState(0);
  const pulseSeqRef = useRef(0);
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current) setPulse((p) => p + 1);
    wasFocused.current = focused;
  }, [focused]);
  const rawPulse = pulse + (reaction?.pulse ?? 0);
  if (rawPulse > pulseSeqRef.current) pulseSeqRef.current = rawPulse;
  const rawState: CharacterState = reaction?.state ?? (focused && pulse > 0 ? "welcome" : "idle");
  const effectiveState: CharacterState =
    region.guide === "zen" || region.guide === "palette" ? "idle" : rawState;
  const effectivePulse = pulseSeqRef.current;
  const edge = stage.x > layout.width * 0.73 ? "right" : stage.x < layout.width * 0.28 ? "left" : "middle";

  const climate = biomeFor("jungle");
  const pose = habitatPoseStyle(region.guide, "jungle", phase, gust, still, index, Boolean(reaction));
  // Compensate for the ~6.6% transparent padding below character sprite soles so feet plant firmly on the rock.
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
  const stageU = stage.x / layout.width;
  const stageV = stage.y / layout.height;

  const style = {
    left: pctX(layout, stage.x),
    top: pctY(layout, stage.y),
    transform: `translate(-50%, -100%)${focused ? " scale(1.06)" : ""}`,
    transformOrigin: "50% 100%",
    transition: still ? "none" : "transform 260ms cubic-bezier(.34,1.56,.64,1)",
    "--i": index,
  } as CSSProperties;

  return (
    <button
      type="button"
      data-testid={`region-${region.id}`}
      data-focused={focused ? "true" : "false"}
      data-wiggle=""
      // Read aloud as the place and what it teaches, e.g. "Banana Grove: Math, Counting".
      aria-label={`${region.name}: ${look.subject}, ${look.topic}${open ? "" : `, locked${waitingOn ? `: practise more in ${waitingOn} first` : ""}`}`}
      aria-describedby={`practise-${region.id}`}
      aria-disabled={open ? undefined : true}
      data-locked={open ? undefined : "true"}
      onClick={() => {
        onDisturb?.(stageU, stageV, "animal", region.guide);
        onChoose();
      }}
      onPointerEnter={() => onDisturb?.(stageU, stageV, "animal", region.guide)}
      onMouseEnter={onFocusStation}
      onTouchStart={onFocusStation}
      onFocus={onFocusStation}
      className={`jg-station jg-card-in absolute flex cursor-pointer flex-col items-center justify-end border-0 bg-transparent p-0 ${focused ? "z-30" : "z-10"}`}
      style={style}
    >
      {/* the banner over the guide's head, collision-resolved on phones or kept inside the map on desktop */}
      <span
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
        {/* What this place teaches, on a see-through card so the painting shows behind it. */}
        <span
          data-testid={`topic-${region.id}`}
          aria-hidden="true" // the button's own label already says all of this aloud
          className={`relative flex flex-col items-center rounded-2xl border-2 border-jg-ink/60 bg-white/85 leading-tight text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.25)] backdrop-blur-sm ${
            compact
              ? "w-full whitespace-normal px-1.5 py-0.5 pr-4 text-center"
              : "whitespace-nowrap bg-white/75 px-2.5 py-0.5 pr-6 short:px-2 short:py-0 short:pr-5"
          } ${focused && open ? "jg-pulse" : ""}`}
        >
          <span className="absolute top-0.5 right-1">
            <AreaDot state={dot} size={compact ? 10 : 12} />
          </span>
          {/* first line: a subject tag, grade pill, and topic */}
          <span
            className={`flex items-center justify-center font-black ${
              compact ? "flex-wrap gap-x-1 gap-y-0 text-[11px] leading-[1.08]" : "gap-1.5 text-[0.95rem] short:gap-1 short:text-[0.8rem]"
            }`}
          >
            {/* the place's colour as a small dot only; the words carry the meaning */}
            <span className={`block rounded-full border border-jg-ink ${compact ? "h-2 w-2" : "h-2.5 w-2.5"}`} style={{ background: look.colour }} />
            {/* the subject as a small dark tag, e.g. MATH */}
            <span className={`rounded-full bg-jg-ink uppercase tracking-wider text-white ${compact ? "px-1 text-[9px]" : "px-1.5 text-[0.62rem]"}`}>{look.subject}</span>
            {gradePill && (
              <span
                data-testid={`grade-${region.id}`}
                className={`rounded-full border border-jg-ink/60 bg-white font-black text-jg-ink ${compact ? "px-1 text-[8px]" : "px-1 text-[0.62rem]"}`}
              >
                {gradePill}
              </span>
            )}
            <span>{look.topic}</span>
          </span>
        </span>
      </span>
      <span id={`practise-${region.id}`} className="sr-only">
        {look.practise} with {guide.name}
      </span>
      {/* the guide on its stage, integrated with two-layer multiply contact shadow and grounded feet */}
      <span aria-hidden="true" className="relative block" style={{ width: guideSize, height: guideSize }}>
        <span className="absolute block" style={ambientShadowStyle} />
        <span className="absolute block" style={coreShadowStyle} />
        <span
          className="relative block"
          style={{
            opacity: open ? 1 : 0.75,
            filter: open ? (calm ? undefined : climate.ambientFilter) : "saturate(0.45)",
            transform: still
              ? `translate3d(0px, ${footDropPx}px, 0)`
              : `translate3d(${pose.dx.toFixed(1)}px, ${(pose.dy + footDropPx).toFixed(1)}px, 0) rotate(${pose.rotDeg.toFixed(2)}deg) scale(${pose.scaleX.toFixed(3)}, ${pose.scaleY.toFixed(3)})`,
            transformOrigin: "50% 94%",
            transition: still ? "none" : "transform 64ms linear",
          }}
        >
          <Character animal={region.guide} state={effectiveState} pulse={effectivePulse} size={guideSize} calm={calm} reducedMotion={reducedMotion} lively />
        </span>
      </span>
    </button>
  );
}
