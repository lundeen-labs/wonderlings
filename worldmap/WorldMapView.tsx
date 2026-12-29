/**
 * The home screen: the jungle journey map (Tyler's spec, "Learning Journey Maps"). A dirt trail
 * winds through the four stations, each guided by its jungle animal: Banana Grove (Beaker the
 * Monkey), Lily Pond (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla) and Seesaw River (Pixel
 * the Chameleon). Canopy & Glade holds Jaguar Rocks (Sage), Toucan Treetops (Palette) and Hammock
 * Hollow (Zen).
 *
 * Each station is one button: the guide, with a see-through card over its head saying the subject and
 * topic taught there ("MATH Counting"); the place's name is spoken, not printed. Every place is open (ALL_AREAS_OPEN): no
 * counters and no padlocks.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ALL_AREAS_OPEN } from "../core/constants";
import type { SkillId } from "../core/types";
import { usePoseOnly } from "../game/characters/motionGate";
import { JUNGLE_IDS, type JungleId } from "../game/characters/types";
import type { DisturbanceSource } from "../game/environment/habitat";
import { LockIcon } from "../game/environment/ui";
import { type HabitatResident, useHabitatInteraction } from "../game/environment/useHabitatInteraction";
import { InstallAppButton } from "../game/InstallAppButton";
import { fitPhoneGuideSize, type LabelOffset, resolveStationLabels, type StationAnchor, toLabelOffset } from "../game/stationLabels";
import { useMediaQuery, usePhoneScreen, useShortScreen } from "../game/viewport";
import { type BktState, isMastered } from "../mastery/bkt";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { type MasteryState, masteredSet } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { landById, livePlaces } from "../story/lands";
import { storyState } from "../story/progress";
import { HOME_LAND } from "../world/graph";
import { GlobeButton } from "../world/pieces";
import { Signposts } from "../world/Signposts";
import { areaDot, type AreaDot as AreaDotState } from "../world/state";
import { MapBackdrop, MapForeground } from "./JourneyScene";
import { CANOPY_STAGE_IDS, type JourneyLayout, journeyLayout, type JungleZone, mapPlacement, SHORT_FRAME } from "./journey";
import { JungleNav } from "./JungleNav";
import { MapStation, pctY, STATION_LOOK } from "./MapStation";

export { STATION_LOOK };

export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenSettings: () => void;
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
  /** The buddy the child picked: its picture and name, shown small in the title when present. */
  buddy?: { src: string; name: string };
}

/**
 * Is a region playable? Mirrors the item selector exactly: an item is offered only
 * when ALL its skills are unlocked, so a region is open when at least one of its
 * skills is unlocked (or the grown-up bypass is on).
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
  onOpenSettings,
  bypassLocks = ALL_AREAS_OPEN,
  reducedMotion = false,
  calmMode = false,
  returnTo = null,
  onOpenWorld,
  onSignpost,
  audioEnabled = false,
  greeting = "Tap a place to play!",
  buddy,
}: WorldMapViewProps) {
  const isPortrait = useMediaQuery(PORTRAIT_QUERY);
  const isPhone = usePhoneScreen();
  const phoneLayout = isPhone || isPortrait;
  const [zone, setZone] = useState<JungleZone>(() => (returnTo && CANOPY_STAGE_IDS.has(returnTo) ? "canopy" : "trail"));
  useEffect(() => {
    if (returnTo) {
      setZone(CANOPY_STAGE_IDS.has(returnTo) ? "canopy" : "trail");
      document.querySelector<HTMLElement>(`[data-testid="region-${returnTo}"]`)?.focus({ preventScroll: true });
    }
  }, [returnTo]);
  const layout: JourneyLayout = journeyLayout(isPortrait, zone);
  const shortScreen = useShortScreen() && layout.name === "landscape";
  const still = usePoseOnly(reducedMotion, calmMode);
  const [active, setActive] = useState(() => startStation(mastery, bypassLocks));
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [view, setView] = useState({ w: 1280, h: 800 });
  const [stageBox, setStageBox] = useState({ w: 390, h: 480, top: 64 });
  const [navTop, setNavTop] = useState(72);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      setView({ w: el.clientWidth || 1280, h: el.clientHeight || 800 });
      const stage = stageRef.current;
      if (stage) {
        const sTop = stage.offsetTop;
        setStageBox({ w: stage.clientWidth || el.clientWidth || 390, h: stage.clientHeight || 480, top: sTop });
      }
      const nav = navRef.current;
      if (nav && el.clientHeight) {
        setNavTop(Math.round(el.getBoundingClientRect().bottom - nav.getBoundingClientRect().top));
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (stageRef.current) ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [phoneLayout]);

  const stations = useMemo(
    () => [...REGIONS, ...EXTRA_STATIONS].filter((s) => layout.stages[s.id] !== undefined),
    [layout],
  );
  const stageW = phoneLayout ? stageBox.w : view.w;
  const stageH = phoneLayout ? stageBox.h : view.h;
  const rect = useMemo(
    () =>
      phoneLayout
        ? mapPlacement(layout, stageW, stageH, { top: 8, bottom: 12, banner: shortScreen ? 46 : 48 })
        : mapPlacement(layout, view.w, view.h, shortScreen ? SHORT_FRAME : undefined),
    [phoneLayout, layout, stageW, stageH, view.w, view.h, shortScreen],
  );
  const stationPx = useMemo(
    () => stations.map((s) => ({ id: s.id, x: rect.left + (layout.stages[s.id].x / layout.width) * rect.width, y: rect.top + (layout.stages[s.id].y / layout.height) * rect.height })),
    [stations, layout, rect],
  );
  const guideSize = useMemo(() => {
    const raw = Math.round(rect.width * layout.guideShare);
    return phoneLayout ? fitPhoneGuideSize(stationPx, raw, 36, shortScreen ? 46 : 58) : Math.max(56, raw);
  }, [phoneLayout, rect.width, layout.guideShare, stationPx, shortScreen]);
  const labelOffsets = useMemo<Record<string, LabelOffset>>(() => {
    if (!phoneLayout) return {};
    const labelW = layout.name === "portrait" ? 114 : 128;
    const labelH = 44;
    const anchors: StationAnchor[] = stationPx.map((p) => ({ id: p.id, x: p.x, y: p.y, guideSize, labelW, labelH }));
    const resolved = resolveStationLabels(anchors, stageW, stageH, 4);
    return Object.fromEntries(anchors.map((a) => [a.id, toLabelOffset(a, resolved[a.id])]));
  }, [phoneLayout, layout.name, stationPx, guideSize, stageW, stageH]);

  const fullW = layout.width + 2 * layout.artPad.x;
  const fullH = layout.height + 2 * layout.artPad.y;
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
  const compact = layout.name === "portrait" || shortScreen || phoneLayout;
  const backdropRect = phoneLayout ? { ...rect, top: rect.top + stageBox.top } : rect;

  const jungleLand = useMemo(() => landById(HOME_LAND), []);
  const jungleStory = useMemo(
    () =>
      storyState({
        pKnown: Object.fromEntries(Object.entries(mastery).map(([k, v]) => [k, v.pKnown])),
        bypassLocks,
      }),
    [mastery, bypassLocks],
  );
  const dotFor = useCallback(
    (regionId: string): AreaDotState => {
      const place = jungleLand?.places.find((p) => p.id === regionId);
      if (!jungleLand || !place) return "ring";
      return areaDot(jungleLand, place, jungleStory, mastery);
    },
    [jungleLand, jungleStory, mastery],
  );

  const journeyLayer = (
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
            key={region.id} region={region} index={index} layout={layout} guideSize={guideSize}
            open={open} waitingOn={waitingOn} focused={active === region.id} still={still}
            calm={calmMode} reducedMotion={reducedMotion} compact={phoneLayout} dot={dotFor(region.id)}
            labelOffset={phoneLayout ? labelOffsets[region.id] : undefined}
            gust={gust} phase={phase} reaction={reactions[region.guide]}
            onDisturb={onStationDisturb} onFocusStation={() => setActive(region.id)}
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
        <div
          className={`pointer-events-none z-40 flex justify-center px-3 ${layout.name === "portrait" ? "fixed inset-x-0 bottom-20" : "absolute inset-x-0"}`}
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
  );

  const toggleZone = () => {
    setLockedNotice(null);
    setZone((z) => (z === "trail" ? "canopy" : "trail"));
  };

  if (phoneLayout) {
    return (
      <div
        ref={rootRef}
        data-testid="world-map"
        data-zone={zone}
        data-still={still ? "true" : "false"}
        className="relative flex h-[100dvh] w-full select-none flex-col overflow-hidden"
      >
        <MapBackdrop layout={layout} rect={backdropRect} calm={calmMode} reducedMotion={reducedMotion} ripplesRef={ripplesRef} gustRef={gustRef} onTap={onBackdropTap} />
        <div className="relative z-30 flex w-fit max-w-[calc(100%-74px)] shrink-0 items-center gap-1.5 px-2 pt-1.5 pb-1 min-h-[64px] short:min-h-[56px] short:pt-1 short:pb-0.5">
          {onOpenWorld && <GlobeButton onOpen={onOpenWorld} />}
          <header className="flex min-w-0 flex-col rounded-2xl border-2 border-jg-ink/50 bg-white/80 px-2 py-0.5 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.2)] backdrop-blur-sm min-[540px]:flex-row min-[540px]:items-baseline min-[540px]:gap-2">
            <h1 className="m-0 flex items-center gap-1 whitespace-nowrap text-sm font-black tracking-tight min-[420px]:text-base short:text-sm">
              {buddy && <img data-testid="map-buddy" src={buddy.src} alt={`${buddy.name}, your buddy`} className="h-5 w-5 object-contain" />}
              Wonderlings Jungle
            </h1>
            <p data-testid="map-greeting" className="m-0 truncate text-[11px] font-bold opacity-80 min-[540px]:text-xs">{greeting}</p>
          </header>
        </div>
        <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
          {journeyLayer}
          <MapForeground layout={layout} rect={rect} gust={gust} still={still} />
        </div>
        {onSignpost && (
          <Signposts layout="strip" landId={HOME_LAND} onGo={onSignpost} audioEnabled={audioEnabled} calm={calmMode} reducedMotion={reducedMotion} />
        )}
        <JungleNav
          zone={zone}
          compact={compact}
          shortScreen={shortScreen}
          docked
          calmMode={calmMode}
          navRef={navRef}
          onToggleZone={toggleZone}
          onOpenSettings={onOpenSettings}
        />
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-testid="world-map"
      data-zone={zone}
      data-still={still ? "true" : "false"}
      className="relative h-[100dvh] w-full select-none overflow-hidden"
    >
      <MapBackdrop layout={layout} rect={rect} calm={calmMode} reducedMotion={reducedMotion} ripplesRef={ripplesRef} gustRef={gustRef} onTap={onBackdropTap} />
      {onOpenWorld && (
        <div className="absolute top-2 left-3 z-30">
          <GlobeButton onOpen={onOpenWorld} />
        </div>
      )}
      <header className={`absolute top-2 z-30 flex items-center gap-2 whitespace-nowrap ${onOpenWorld ? "left-[4.5rem]" : "left-3"} rounded-2xl border-2 border-jg-ink/50 bg-white/75 px-3 py-1 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.2)] backdrop-blur-sm`}>
        <h1 className="m-0 flex items-center gap-1.5 text-xl font-black tracking-tight md:text-2xl">
          {buddy && <img data-testid="map-buddy" src={buddy.src} alt={`${buddy.name}, your buddy`} className="h-7 w-7 object-contain" />}
          Wonderlings Jungle
        </h1>
        <p data-testid="map-greeting" className="m-0 text-sm font-bold opacity-80 md:text-base">{greeting}</p>
        <InstallAppButton compact />
      </header>
      {journeyLayer}
      <MapForeground layout={layout} rect={rect} gust={gust} still={still} />
      {onSignpost && (
        <Signposts
          landId={HOME_LAND}
          onGo={onSignpost}
          audioEnabled={audioEnabled}
          compact={compact}
          calm={calmMode}
          reducedMotion={reducedMotion}
          edgeStyle={{
            top: { top: 10, right: 78, left: "auto", translate: "none" },
            bottom: { bottom: navTop + 10 },
            right: { right: 10, top: zone === "canopy" ? "30%" : "48%" },
            left: { left: 10, top: zone === "canopy" ? "26%" : "48%" },
          }}
        />
      )}
      <JungleNav
        zone={zone}
        compact={compact}
        shortScreen={shortScreen}
        docked={false}
        calmMode={calmMode}
        navRef={navRef}
        onToggleZone={toggleZone}
        onOpenSettings={onOpenSettings}
      />
    </div>
  );
}
