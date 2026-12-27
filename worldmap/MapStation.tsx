import type { CSSProperties } from "react";
import { Character, type CharacterState, ANIMALS } from "../game/characters";
import { biomeFor } from "../game/environment/biomes";
import { type DisturbanceSource, habitatPoseStyle } from "../game/environment/habitat";
import type { ActiveReaction } from "../game/environment/useHabitatInteraction";
import { PALETTE } from "../game/palette";
import type { Region } from "../rewards/catalog";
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
  gust?: number;
  phase?: number;
  reaction?: ActiveReaction;
  onDisturb?: (u: number, v: number, source: DisturbanceSource, targetAnimalId?: string) => void;
  onChoose: () => void;
  onFocusStation: () => void;
  /** The suggested place (mastery/pick.ts): a soft ring at the guide's feet, still with reduced motion or calm mode. */
  suggested?: boolean;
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
  gust = 0.3,
  phase = 0,
  reaction,
  onDisturb,
  onChoose,
  onFocusStation,
  suggested = false,
}: MapStationProps) {
  const look = STATION_LOOK[region.id] ?? STATION_LOOK.number_meadow;
  const stage = layout.stages[region.id];
  const guide = ANIMALS[region.guide];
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
  const shadowStyle: CSSProperties = {
    left: "16%",
    right: "16%",
    bottom: -3,
    height: "14%",
    borderRadius: "50%",
    background: climate.shadowTint,
    filter: "blur(2.5px)",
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
      data-suggested={suggested ? "true" : undefined}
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
      className={`jg-station jg-card-in absolute flex cursor-pointer flex-col items-center border-0 bg-transparent p-0 ${focused ? "z-30" : "z-10"}`}
      style={style}
    >
      {/* the banner over the guide's head, kept inside the map when the place is near its edge */}
      <span
        className={`pointer-events-none absolute bottom-full mb-1 flex flex-col ${edge === "right" ? "items-end" : edge === "left" ? "items-start" : "items-center"}`}
        style={edge === "right" ? { right: -6 } : edge === "left" ? { left: -6 } : { left: "50%", transform: "translateX(-50%)" }}
      >
        {/* What this place teaches, on a see-through card so the painting shows behind it. */}
        <span
          data-testid={`topic-${region.id}`}
          aria-hidden="true" // the button's own label already says all of this aloud
          className={`relative flex flex-col items-center whitespace-nowrap rounded-2xl border-2 border-jg-ink/60 bg-white/75 px-2.5 py-0.5 leading-tight text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.25)] backdrop-blur-sm short:px-2 short:py-0 ${focused && open ? "jg-pulse" : ""}`}
        >
          {/* first line: a subject tag and the topic, the part a grown-up scans for */}
          <span className="flex items-center gap-1.5 text-[0.95rem] font-black short:gap-1 short:text-[0.8rem]">
            {/* the place's colour as a small dot only; the words carry the meaning */}
            <span className="block h-2.5 w-2.5 rounded-full border border-jg-ink" style={{ background: look.colour }} />
            {/* the subject as a small dark tag, e.g. MATH */}
            <span className="rounded-full bg-jg-ink px-1.5 text-[0.62rem] uppercase tracking-wider text-white">{look.subject}</span>
            {look.topic}
          </span>
        </span>
      </span>
      <span id={`practise-${region.id}`} className="sr-only">
        {look.practise} with {guide.name}
      </span>
      {/* the guide on its stage, integrated with biome shadow and ecological home motion */}
      <span aria-hidden="true" className="relative block" style={{ width: guideSize, height: guideSize }}>
        <span className="absolute block" style={shadowStyle} />
        {suggested && <SuggestedRing still={still} />}
        <span
          className="relative block"
          style={{
            opacity: open ? 1 : 0.75,
            filter: open ? (calm ? undefined : climate.ambientFilter) : "saturate(0.45)",
            transform: still ? undefined : `translate3d(${pose.dx.toFixed(1)}px, ${pose.dy.toFixed(1)}px, 0) rotate(${pose.rotDeg.toFixed(2)}deg) scale(${pose.scaleX.toFixed(3)}, ${pose.scaleY.toFixed(3)})`,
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

/**
 * The suggested place's ring: a soft golden ellipse at the guide's feet that breathes slowly, or stays
 * still with reduced motion or calm mode. It marks a suggestion, never a lock, and carries no words;
 * the place's own button label is unchanged.
 */
function SuggestedRing({ still }: { still: boolean }) {
  return (
    <span
      data-testid="suggested-place"
      className={`absolute block rounded-[50%] border-4 border-jg-golden ${still ? "" : "jg-pulse"}`}
      style={{ left: "6%", right: "6%", bottom: -8, height: "20%", boxShadow: "0 0 12px 2px rgba(255, 200, 60, 0.7)" }}
    />
  );
}
