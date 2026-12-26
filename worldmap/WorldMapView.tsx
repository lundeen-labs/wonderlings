/**
 * The home screen: the jungle journey map (Tyler's spec, "Learning Journey Maps"). A dirt trail
 * winds through the four stations, each guided by its jungle animal: Banana Grove (Beaker the
 * Monkey), Lily Pond (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla) and Seesaw River (Pixel
 * the Chameleon). Beaker the Monkey, the Jungle's host (its first place's animal), shows beside the
 * Jungle's name, as every land page shows its host. No companion animal stands on the map (2026-12-10).
 *
 * Each station is one button: the guide, with a see-through card over its head saying the subject and
 * topic taught there ("MATH Counting"); the place's name is spoken, not printed. Every place is open (ALL_AREAS_OPEN): no
 * counters and no padlocks.
 */

import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ALL_AREAS_OPEN } from "../core/constants";
import type { SkillId } from "../core/types";
import { ANIMALS, Character, type CharacterState } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { HOME_LAND, worldLand } from "../world/graph"; // the Jungle's land id, whose signposts stand on this map, and its host
import { GlobeButton, HostFace } from "../world/pieces"; // the button that opens the World map, and a host's face
import { Signposts } from "../world/Signposts"; // the Jungle's signpost arrows to its neighbours
import { BlocksIcon, BookIcon, GearIcon, HeartIcon, jungleButton, LockIcon } from "../game/environment/ui";
import { PALETTE } from "../game/palette";
import { useMediaQuery, useShortScreen } from "../game/viewport";
import { type BktState, isMastered } from "../mastery/bkt";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { type MasteryState, masteredSet } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { type JourneyLayout, LANDSCAPE, mapPlacement, PORTRAIT, SHORT_FRAME } from "./journey";
import { MapBackdrop } from "./JourneyScene";

export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
  /** Open the field journal (story/JournalView.tsx). */
  onOpenJournal?: () => void;
  onOpenSettings: () => void;
  /** Open free play (the no-fail sandbox). The button only shows when this is given. */
  onOpenSandbox?: () => void;
  /** Grown-up override: every region playable regardless of prerequisites. */
  bypassLocks?: boolean;
  reducedMotion?: boolean;
  calmMode?: boolean;
  /** The station the child just came back from: keyboard focus returns to it instead of the page top. */
  returnTo?: string | null;
  /** Open the World map: the globe button shows only when this is given. */
  onOpenWorld?: () => void;
  /** Take one of the Jungle's signposts to a neighbouring land: the arrows show only when this is given. */
  onSignpost?: (to: string) => void;
  /** Speak the host's line when a signpost is tapped. */
  audioEnabled?: boolean;
  /** The map's one instruction, already holding the child's name when there is one ("Tap a place to play, Mia!"). */
  greeting?: string;
  /** The buddy the child picked in My Jungle: its picture and name, shown small in the title. */
  buddy?: { src: string; name: string };
}

/**
 * Is a region playable? Mirrors the item selector exactly: an item is offered only
 * when ALL its skills are unlocked, so a region is open when at least one of its
 * skills is unlocked (or the grown-up bypass is on). A locked region used to look
 * tappable and open a dead-end "nothing to practice" page.
 */
export function regionUnlocked(skills: SkillId[], mastery: MasteryState, bypassLocks = false): boolean {
  if (bypassLocks) return true;
  const mastered = masteredSet(mastery);
  return skills.some((s) => isUnlocked(s, mastered));
}

/** The region a locked region is waiting on (the home of its first unmet prerequisite). */
export function blockingRegion(skills: SkillId[], mastery: MasteryState): string | null {
  const mastered = masteredSet(mastery);
  for (const s of skills) {
    for (const pre of prerequisitesOf(s)) {
      if (mastered.has(pre)) continue;
      const home = REGIONS.find((r) => r.skills.includes(pre));
      if (home) return home.name;
    }
  }
  return null;
}

/** Count region skills the learner has mastered. */
function regionProgress(mastery: MasteryState, skills: SkillId[]): number {
  return skills.reduce((count, skill) => {
    const state: BktState | undefined = mastery[skill];
    return state && isMastered(state) ? count + 1 : count;
  }, 0);
}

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
};

/**
 * The station the map starts on (the one a keyboard player lands on first): the first open station that is
 * not finished yet, where the child will most likely play, or the first station.
 */
export function startStation(mastery: MasteryState, bypassLocks = false): string {
  const next = REGIONS.find(
    (r) => regionUnlocked(r.skills, mastery, bypassLocks) && regionProgress(mastery, r.skills) < r.skills.length,
  );
  return (next ?? REGIONS[0]).id;
}

const PORTRAIT_QUERY = "(max-width: 700px) and (orientation: portrait)";

function useLayout(): JourneyLayout {
  return useMediaQuery(PORTRAIT_QUERY) ? PORTRAIT : LANDSCAPE;
}

const pctX = (layout: JourneyLayout, x: number) => `${(x / layout.width) * 100}%`;
const pctY = (layout: JourneyLayout, y: number) => `${(y / layout.height) * 100}%`;

/** The Jungle's host, Beaker the Monkey, from the World's land table (so the name and sprite match the World map tile). */
const JUNGLE_HOST = worldLand(HOME_LAND)!.host;

const GROUND_SHADOW: CSSProperties = {
  left: "16%",
  right: "16%",
  bottom: -3,
  height: "14%",
  borderRadius: "50%",
  background: "radial-gradient(closest-side, rgba(20, 40, 20, 0.5), rgba(20, 40, 20, 0))",
};

interface StationProps {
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
  onChoose: () => void;
  onFocusStation: () => void;
}

/**
 * One place on the map, like a storybook adventure map: the region's guide stands on the stage
 * painted for it (Rhythm on the giant lily pad, Beaker on the grove's platform), with a small
 * banner over its head naming the place and how far the child has come. The whole place is the
 * button. A locked place keeps its guide, faded, with a padlock on the banner.
 */
function Station({ region, index, layout, guideSize, open, waitingOn, focused, still, calm, reducedMotion, onChoose, onFocusStation }: StationProps) {
  const look = STATION_LOOK[region.id] ?? STATION_LOOK.number_meadow;
  const stage = layout.stages[region.id];
  const guide = ANIMALS[region.guide];
  // The guide waves each time the child comes to the place.
  const [pulse, setPulse] = useState(0);
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current) setPulse((p) => p + 1);
    wasFocused.current = focused;
  }, [focused]);
  const guideState: CharacterState = focused && pulse > 0 ? "welcome" : "idle";
  const edge = stage.x > layout.width * 0.8 ? "right" : stage.x < layout.width * 0.2 ? "left" : "middle";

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
      onClick={onChoose}
      onMouseEnter={onFocusStation}
      onTouchStart={onFocusStation}
      onFocus={onFocusStation}
      className={`jg-station jg-card-in absolute flex cursor-pointer flex-col items-center border-0 bg-transparent p-0 ${focused ? "z-30" : "z-10"}`}
      style={style}
    >
      {/* the banner over the guide's head, kept inside the map when the place is near its edge */}
      <span
        className={`absolute bottom-full mb-1 flex flex-col ${edge === "right" ? "items-end" : edge === "left" ? "items-start" : "items-center"}`}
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
      {/* the guide on its stage */}
      <span aria-hidden="true" className="relative block" style={{ width: guideSize, height: guideSize }}>
        <span className="absolute block" style={GROUND_SHADOW} />
        <span className="relative block" style={{ opacity: open ? 1 : 0.75, filter: open ? undefined : "saturate(0.45)" }}>
          <Character animal={region.guide} state={guideState} pulse={pulse} size={guideSize} calm={calm} reducedMotion={reducedMotion} />
        </span>
      </span>
    </button>
  );
}

export default function WorldMapView({
  mastery,
  onStartRegion,
  onOpenCollection,
  onOpenJournal,
  onOpenSettings,
  onOpenSandbox,
  bypassLocks = ALL_AREAS_OPEN, // every area open unless a caller asks otherwise
  reducedMotion = false,
  calmMode = false,
  returnTo = null,
  onOpenWorld,
  onSignpost,
  audioEnabled = false,
  greeting = "Tap a place to play!", // the instruction when the shell gives none
  buddy,
}: WorldMapViewProps) {
  // Back from a region: focus its station again, so a keyboard player keeps their place.
  useEffect(() => {
    if (returnTo) document.querySelector<HTMLElement>(`[data-testid="region-${returnTo}"]`)?.focus({ preventScroll: true });
  }, [returnTo]);
  const layout = useLayout();
  const still = usePoseOnly(reducedMotion, calmMode);
  const [active, setActive] = useState(() => startStation(mastery, bypassLocks));
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  // The painting fills the screen (`mapPlacement`); the stations are laid over the same rectangle, and
  // guides are drawn at a share of the painting's width, so they stand on their stages on every screen.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null); // the button bar along the bottom, measured so the south arrow stands above it
  const [view, setView] = useState({ w: 1280, h: 800 });
  const [navTop, setNavTop] = useState(72); // how far the button bar's top edge is from the bottom of the map, in CSS px
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      setView({ w: el.clientWidth || 1280, h: el.clientHeight || 800 });
      const nav = navRef.current; // the button bar
      if (nav && el.clientHeight) setNavTop(Math.round(el.getBoundingClientRect().bottom - nav.getBoundingClientRect().top)); // its top edge, measured from the map's bottom
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // A sideways phone: compact header, one-row buttons and smaller banners give the map more height.
  const shortScreen = useShortScreen() && layout.name === "landscape";
  const rect = useMemo(
    () => mapPlacement(layout, view.w, view.h, shortScreen ? SHORT_FRAME : undefined),
    [layout, view.w, view.h, shortScreen],
  );
  const guideSize = Math.max(56, Math.round(rect.width * layout.guideShare));
  // On an upright phone the buttons stand in one row, each friend above its word; on a sideways
  // phone each friend sits beside its word, so the row stays one button tall and covers no place.
  const compact = layout.name === "portrait" || shortScreen;
  const navIcon = shortScreen ? 36 : compact ? 40 : 50;
  const navButton = shortScreen
    ? `${jungleButton.secondary} min-w-0 flex-1 gap-1 px-2 text-base leading-tight`
    : compact
      ? `${jungleButton.secondary} min-w-0 flex-1 flex-col gap-0 px-1 py-1 text-sm leading-tight`
      : `${jungleButton.secondary} pl-2`;

  return (
    <div
      ref={rootRef}
      data-testid="world-map"
      data-still={still ? "true" : "false"}
      className="relative h-[100dvh] w-full select-none overflow-hidden"
    >
      <MapBackdrop layout={layout} rect={rect} calm={calmMode} reducedMotion={reducedMotion} />

      {/* The World map button, always in the top-left corner (the sound button has the top-right). */}
      {onOpenWorld && (
        <div className="absolute top-2 left-3 z-30 short:top-1 short:left-2">
          <GlobeButton onOpen={onOpenWorld} /> {/* opens the World map */}
        </div>
      )}
      {/* A small see-through title in the top-left corner (beside the globe), so the painting, not the words, fills the screen. */}
      <header className={`absolute top-2 z-20 flex items-baseline gap-2 whitespace-nowrap max-[480px]:flex-col max-[480px]:items-start max-[480px]:gap-0 ${onOpenWorld ? "left-[4.5rem] short:left-[4.25rem]" : "left-3"} rounded-2xl border-2 border-jg-ink/50 bg-white/70 px-3 py-1 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.2)] backdrop-blur-sm short:top-1 ${onOpenWorld ? "" : "short:left-2"} short:px-2 short:py-0.5`}>
        {/* the game's name, with the child's buddy beside it when one is picked */}
        <h1 className="m-0 flex items-center gap-1 text-xl font-black tracking-tight md:text-2xl short:text-base!">
          {buddy && <img data-testid="map-buddy" src={buddy.src} alt={`${buddy.name}, your buddy`} className="h-7 w-7 object-contain short:h-5 short:w-5" />} {/* the buddy, small */}
          Wonderlings Jungle
          <span data-testid="jungle-host" className="ml-1 inline-flex">
            <HostFace name={JUNGLE_HOST.name} sprite={JUNGLE_HOST.sprite} size={shortScreen ? 22 : 30} calm={calmMode} reducedMotion /> {/* Beaker, the Jungle's host, beside its name as every land page shows its host */}
          </span>
        </h1>
        {/* the one instruction, smaller, with the child's name when there is one */}
        <p data-testid="map-greeting" className="m-0 text-sm font-bold opacity-80 md:text-base short:text-xs!">{greeting}</p>
      </header>

      <div
        data-testid="journey"
        data-layout={layout.name}
        className="absolute z-10"
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
      >
        {REGIONS.map((region, index) => {
          const open = regionUnlocked(region.skills, mastery, bypassLocks);
          const waitingOn = open ? null : blockingRegion(region.skills, mastery);
          return (
            <Station
              key={region.id}
              region={region}
              index={index}
              layout={layout}
              guideSize={guideSize}
              open={open}
              waitingOn={waitingOn}
              focused={active === region.id}
              still={still}
              calm={calmMode}
              reducedMotion={reducedMotion}
              onFocusStation={() => setActive(region.id)}
              onChoose={() => {
                setActive(region.id);
                if (open) {
                  setLockedNotice(null);
                  onStartRegion(region.id);
                } else {
                  setLockedNotice(`${region.name} opens after a little more practice in ${waitingOn ?? "the grove"}. Keep going!`);
                }
              }}
            />
          );
        })}
        {lockedNotice && (
          // Laid over the clearing (or pinned to the bottom of a phone screen) so it never pushes the map
          // or the buttons below it out of view.
          <div
            className={`pointer-events-none z-40 flex justify-center px-3 ${layout.name === "portrait" ? "fixed inset-x-0 bottom-4" : "absolute inset-x-0"}`}
            style={layout.name === "portrait" ? undefined : { top: pctY(layout, layout.props.noticeY) }}
          >
            <output
              key={lockedNotice}
              data-testid="locked-notice"
              className="jg-pop jg-plaque pointer-events-auto m-0 flex max-w-xl items-center gap-2 px-5 py-3 text-lg font-black"
            >
              <LockIcon size={26} />
              {lockedNotice}
            </output>
          </div>
        )}
      </div>


      {/* The Jungle's signposts at the map's edges, placed clear of the title, the sound button, the stations and the button bar. */}
      {onSignpost && (
        <Signposts
          landId={HOME_LAND}
          onGo={onSignpost}
          audioEnabled={audioEnabled}
          calm={calmMode}
          reducedMotion={reducedMotion}
          edgeStyle={{
            // The north arrow stands at the top right, clear of the stations' cards in the middle: upright below the sound button, sideways left of it.
            top: layout.name === "portrait" ? { top: 64, right: 4, left: "auto", translate: "none" } : { top: shortScreen ? 2 : 6, right: 72, left: "auto", translate: "none" },
            // The south arrow stands just above the button bar; upright it moves to the right corner, clear of the first station.
            bottom: layout.name === "portrait" ? { bottom: navTop + 4, right: 4, left: "auto", translate: "none" } : { bottom: navTop + 4 },
            right: { right: 4 }, // a little in from the right edge
            left: { left: 4 }, // a little in from the left edge
          }}
        />
      )}

      <nav ref={navRef} aria-label="More" className={`absolute inset-x-3 bottom-3 z-20 flex justify-center short:bottom-2 ${compact ? "gap-2" : "flex-wrap gap-3"}`}>
        {onOpenSandbox && (
          <button type="button" data-testid="open-sandbox" data-wiggle="" onClick={onOpenSandbox} className={navButton}>
            <span aria-hidden="true" data-testid="sandbox-icon" className="block">
              <BlocksIcon size={Math.round(navIcon * 0.6)} /> {/* toy blocks, no animal: Palette lives in Toucan Treetops only */}
            </span>
            Free play
          </button>
        )}
        <button
          type="button"
          data-testid="open-collection"
          data-wiggle=""
          onClick={onOpenCollection}
          className={navButton}
          style={{ background: PALETTE.peach }}
        >
          <span aria-hidden="true" data-testid="friends-icon" className="block">
            <HeartIcon filled size={Math.round(navIcon * 0.6)} /> {/* a heart, no animal: Journey lives in Butterfly Meadow only */}
          </span>
          Jungle Friends
        </button>
        {onOpenJournal && (
          <button
            type="button"
            data-testid="open-journal"
            data-wiggle=""
            onClick={onOpenJournal}
            className={navButton}
            style={{ background: PALETTE.mint }}
          >
            <span aria-hidden="true" data-testid="journal-icon" className="block">
              <BookIcon size={Math.round(navIcon * 0.6)} /> {/* a book, no animal: Echo lives in Parrot Perch only */}
            </span>
            My Journal
          </button>
        )}
        <button
          type="button"
          data-testid="open-settings"
          data-wiggle=""
          aria-label="Grown-ups"
          onClick={onOpenSettings}
          className={navButton}
          style={{ background: PALETTE.lavender }}
        >
          <span aria-hidden="true" data-testid="grown-ups-icon" className="block">
            <GearIcon size={Math.round(navIcon * 0.6)} /> {/* a gear, no animal: Sage lives in Jaguar Rocks only */}
          </span>
          Grown-ups
        </button>
      </nav>
    </div>
  );
}
