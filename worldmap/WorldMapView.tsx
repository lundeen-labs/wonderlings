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

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ALL_AREAS_OPEN } from "../core/constants";
import type { SkillId } from "../core/types";
import { Character } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { JUNGLE_IDS, type JungleId } from "../game/characters/types"; // a place's guide is a jungle companion
import type { DisturbanceSource } from "../game/environment/habitat";
import { BlocksIcon, BookIcon, GearIcon, HeartIcon, jungleButton, LockIcon } from "../game/environment/ui";
import { type HabitatResident, useHabitatInteraction } from "../game/environment/useHabitatInteraction";
import { PALETTE } from "../game/palette";
import { useMediaQuery, useShortScreen } from "../game/viewport";
import { type BktState, isMastered } from "../mastery/bkt";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { type MasteryState, masteredSet } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { landById, livePlaces } from "../story/lands"; // the Jungle's places beyond its four regions (Jaguar Rocks, Toucan Treetops, Hammock Hollow)
import { HOME_LAND, worldLand } from "../world/graph"; // the Jungle's land id, whose signposts stand on this map, and its host
import { GlobeButton, HostFace } from "../world/pieces"; // the button that opens the World map, and a host's face
import { Signposts } from "../world/Signposts"; // the Jungle's signpost arrows to its neighbours
import { MapBackdrop, MapForeground } from "./JourneyScene";
import { CANOPY_STAGE_IDS, type JourneyLayout, journeyLayout, type JungleZone, mapPlacement, SHORT_FRAME } from "./journey";
import { MapStation, pctY, STATION_LOOK } from "./MapStation";

export { STATION_LOOK };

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

/** The Jungle's host, Beaker the Monkey, from the World's land table (so the name and sprite match the World map tile). */
const JUNGLE_HOST = worldLand(HOME_LAND)!.host;

const PORTRAIT_QUERY = "(max-width: 700px) and (orientation: portrait)";

/**
 * The Jungle's live places that are not one of its four regions (Jaguar Rocks, Toucan Treetops, Hammock Hollow),
 * as stations: each stands on the map once its layouts give it a stage (`journey.ts`), with its story guide hosting.
 */
export const EXTRA_STATIONS: Region[] = (() => {
  const jungle = landById("jungle");
  if (!jungle) return [];
  const regionIds = new Set(REGIONS.map((r) => r.id));
  const isJungleGuide = (id: string): id is JungleId => (JUNGLE_IDS as readonly string[]).includes(id);
  return livePlaces(jungle).flatMap((p) => {
    const guide = p.guide.cast;
    return regionIds.has(p.id) || !isJungleGuide(guide) ? [] : [{ id: p.id, name: p.name, skills: p.skills, guide }];
  });
})();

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
  const isPortrait = useMediaQuery(PORTRAIT_QUERY);
  const [zone, setZone] = useState<JungleZone>(() => (returnTo && CANOPY_STAGE_IDS.has(returnTo) ? "canopy" : "trail"));
  useEffect(() => {
    if (returnTo) {
      setZone(CANOPY_STAGE_IDS.has(returnTo) ? "canopy" : "trail");
      document.querySelector<HTMLElement>(`[data-testid="region-${returnTo}"]`)?.focus({ preventScroll: true });
    }
  }, [returnTo]);
  const layout: JourneyLayout = journeyLayout(isPortrait, zone);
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
  const fullW = layout.width + 2 * layout.artPad.x;
  const fullH = layout.height + 2 * layout.artPad.y;
  const stations = useMemo(
    () => [...REGIONS, ...EXTRA_STATIONS].filter((s) => layout.stages[s.id] !== undefined),
    [layout],
  );
  const residents = useMemo<HabitatResident[]>(
    () =>
      stations.flatMap((s) => {
        const pt = layout.stages[s.id];
        return pt ? [{ id: s.guide, u: (pt.x + layout.artPad.x) / fullW, v: (pt.y + layout.artPad.y) / fullH }] : [];
      }),
    [stations, layout, fullW, fullH],
  );
  const { ripplesRef, gustRef, gust, phase, reactions, emitDisturbance } = useHabitatInteraction("jungle", residents, still);
  const onBackdropTap = useCallback((u: number, v: number) => emitDisturbance(u, v, "tap"), [emitDisturbance]);
  const onStationDisturb = useCallback(
    (u: number, v: number, src: DisturbanceSource, id?: string) =>
      emitDisturbance((u * layout.width + layout.artPad.x) / fullW, (v * layout.height + layout.artPad.y) / fullH, src, id),
    [emitDisturbance, layout.width, layout.height, layout.artPad.x, layout.artPad.y, fullW, fullH],
  );
  // On an upright phone the buttons stand in one row, each friend above its word; on a sideways
  // phone each friend sits beside its word, so the row stays one button tall and covers no place.
  const compact = layout.name === "portrait" || shortScreen;
  const navIcon = shortScreen ? 36 : compact ? 40 : 50;
  const navButton = shortScreen
    ? `${jungleButton.secondary} min-w-0 flex-1 gap-1 px-2 text-base leading-tight`
    : compact
      ? `${jungleButton.secondary} min-w-0 flex-1 flex-col gap-0 px-0.5 py-1 text-[11px] leading-tight`
      : `${jungleButton.secondary} pl-2`;

  return (
    <div
      ref={rootRef}
      data-testid="world-map"
      data-zone={zone}
      data-still={still ? "true" : "false"}
      className="relative h-[100dvh] w-full select-none overflow-hidden"
    >
      <MapBackdrop layout={layout} rect={rect} calm={calmMode} reducedMotion={reducedMotion} ripplesRef={ripplesRef} gustRef={gustRef} onTap={onBackdropTap} />

      {/* The World map button, always in the top-left corner (the sound button has the top-right). */}
      {onOpenWorld && (
        <div className="absolute top-2 left-3 z-30 short:top-1 short:left-2">
          <GlobeButton onOpen={onOpenWorld} /> {/* opens the World map */}
        </div>
      )}
      {/* A small see-through title in the top-left corner (beside the globe), so the painting, not the words, fills the screen. */}
      <header
        className={`absolute top-2 z-30 flex items-baseline gap-2 whitespace-nowrap max-[480px]:flex-col max-[480px]:items-start max-[480px]:gap-0 ${onOpenWorld ? "left-[4.5rem] short:left-[4.25rem]" : "left-3"} rounded-2xl border-2 border-jg-ink/50 bg-white/70 ${layout.name === "portrait" ? "px-2" : "px-3"} py-1 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.2)] backdrop-blur-sm short:top-1 ${onOpenWorld ? "" : "short:left-2"} short:px-2 short:py-0.5`}
        style={layout.name === "portrait" ? { maxWidth: "calc(100% - 9rem)" } : undefined}
      >
        {/* the game's name, with the child's buddy beside it when one is picked */}
        <h1 className={`m-0 flex items-center gap-1 ${layout.name === "portrait" ? "text-base" : "text-xl md:text-2xl"} font-black tracking-tight short:text-base!`}>
          {buddy && <img data-testid="map-buddy" src={buddy.src} alt={`${buddy.name}, your buddy`} className="h-7 w-7 object-contain short:h-5 short:w-5" />} {/* the buddy, small */}
          Wonderlings Jungle
          <span data-testid="jungle-host" className="ml-1 inline-flex">
            <HostFace name={JUNGLE_HOST.name} sprite={JUNGLE_HOST.sprite} size={compact ? 22 : 30} calm={calmMode} reducedMotion /> {/* Beaker, the Jungle's host, beside its name as every land page shows its host */}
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
        {stations.map((region, index) => {
          const open = regionUnlocked(region.skills, mastery, bypassLocks);
          const waitingOn = open ? null : blockingRegion(region.skills, mastery);
          return (
            <MapStation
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
              gust={gust}
              phase={phase}
              reaction={reactions[region.guide]}
              onDisturb={onStationDisturb}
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

      <MapForeground layout={layout} rect={rect} gust={gust} still={still} />

      {/* The Jungle's signposts at the map's edges, placed clear of the title, the sound button, the stations and the button bar. */}
      {onSignpost && (
        <Signposts
          landId={HOME_LAND}
          onGo={onSignpost}
          audioEnabled={audioEnabled}
          compact={compact}
          calm={calmMode}
          reducedMotion={reducedMotion}
          edgeStyle={{
            top: layout.name === "portrait" ? { top: 82, right: 6, left: "auto", translate: "none" } : { top: shortScreen ? 4 : 10, right: 78, left: "auto", translate: "none" },
            bottom: layout.name === "portrait" ? { bottom: navTop + 6 } : { bottom: navTop + 10 },
            right: { right: 10, top: zone === "canopy" ? "30%" : layout.name === "portrait" ? "52%" : "48%" },
            left: { left: 10, top: zone === "canopy" ? "26%" : layout.name === "portrait" ? "52%" : "48%" },
          }}
        />
      )}

      <nav ref={navRef} aria-label="More" className={`absolute inset-x-3 bottom-3 z-30 flex justify-center short:bottom-2 ${compact ? "gap-2" : "flex-wrap gap-3"}`}>
        <button
          type="button"
          data-testid="toggle-jungle-zone"
          data-wiggle=""
          onClick={() => {
            setLockedNotice(null);
            setZone((z) => (z === "trail" ? "canopy" : "trail"));
          }}
          className={navButton}
          style={{ background: PALETTE.golden }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal={zone === "trail" ? "palette" : "beaker"} state="idle" size={navIcon} calm={calmMode} reducedMotion />
          </span>
          {zone === "trail" ? "Canopy & Glade" : "Jungle Trail"}
        </button>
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
