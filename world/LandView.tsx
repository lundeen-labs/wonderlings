/**
 * The page of any land other than the Jungle (design: `docs/product/world-design.md` §4, "A land's own
 * map"): a slim header (the globe, the land's name, its subject badge), the land's host with a short line,
 * the land's areas as cards (guide, name, "SUBJECT · Topic" card and its progress dot), and the signpost
 * arrows at the edges. Everything fits one screen: more cards than fit are paged with big arrows.
 *
 * A land with a painted map (`world/landMaps.ts`) is drawn like the Jungle: held sideways, its painting fills the page,
 * alive, and each area's guide stands on the stage painted for it with its card overhead; upright, the painting is the
 * page's backdrop behind the cards. A land whose painting is not packed yet shows the cards on the plain page.
 *
 * A land being painted says so through its host ("This land is still being painted!"); its cards show
 * what is coming and are not buttons. A built land's playable areas are buttons that start the area.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { speakText } from "../audio/narration";
import { usePoseOnly } from "../game/characters/motionGate";
import { type HabitatAnchor, isAquaticHabitat } from "../game/environment/habitat";
import { coverRect } from "../game/environment/LivingPainting";
import { type HabitatResident, useHabitatInteraction } from "../game/environment/useHabitatInteraction";
import { PagedGrid } from "../game/PagedGrid";
import { useMediaQuery } from "../game/viewport";
import type { StoryState } from "../story/progress";
import type { Place } from "../story/types";
import { SUBJECT_LOOK } from "./graph";
import { LandLevelBadge } from "./LandLevelBadge"; // the child's level in this land (step 3)
import { fitLandPlacement, paintingRoomy, LAND_GUIDE_SHARE, landMap } from "./landMaps";
import { type Bleed, LandBackdrop, LandStation, NO_BLEED } from "./LandPainting";
import { AreaDot, GlobeButton, HostFace, SubjectBadge, SubjectIcon } from "./pieces";
import { EDGE_OF, edgesWithArrows, SIGNPOST_COMPACT_W, SIGNPOST_H, SIGNPOST_W, Signposts } from "./Signposts";
import { type AreaDot as AreaDotState, areaDot, guideHello, hostLine, hostVoice, landIsBuilt, mapLand, type SkillProgress, shownSignposts, storyLand } from "./state";

export interface LandViewProps {
  /** The land this page shows. */
  landId: string;
  /** Where the child is in the story (which areas are helped). */
  story: StoryState;
  /** The child's mastery rows (which skills have been practised). */
  mastery: SkillProgress;
  /** Open the World map. */
  onOpenWorld: () => void;
  /** Take a signpost to a neighbouring land. */
  onGo: (to: string) => void;
  /** Start a playable area of a built land. */
  onStartArea: (placeId: string) => void;
  /** Speak the host's line when the page opens (off when the child arrived by signpost, whose line is still playing). */
  greet?: boolean;
  /** Speech is on. */
  audioEnabled?: boolean;
  reducedMotion?: boolean;
  calmMode?: boolean;
}

/** What a screen reader hears for each dot state. */
const DOT_WORDS: Record<AreaDotState, string> = {
  ring: "not started", // an empty ring
  half: "started", // a half-filled ring
  star: "helped", // a star: every skill mastered
};

/** Room kept clear on an edge that carries signposts: vertical and horizontal gutters in CSS px. */
const GUTTER_Y = SIGNPOST_H + 12; // 72 px for top/bottom plaques

/**
 * One area's card: its guide, its name, its "SUBJECT · Topic" card and its dot. Inputs: the area, its
 * dot, the land's subject, whether it can be played, and how to start it. Returns a button for a playable
 * area and a plain card otherwise.
 */
function AreaCard({ place, dot, subject, playable, onStart, onHello, onDisturb }: { place: Place; dot: AreaDotState; subject: ReturnType<typeof mapLand>["subject"]; playable: boolean; onStart: () => void; onHello: () => void; onDisturb?: () => void }) {
  const look = SUBJECT_LOOK[subject]; // the subject's word and colour
  const inside = (
    <>
      <span className="absolute top-1 right-1">
        <AreaDot state={dot} size={14} /> {/* how far the child has come here, in the corner */}
      </span>
      {/* The guide beside the area's name. */}
      <span className="flex w-full min-w-0 items-center gap-1 pr-4">
        <HostFace name={place.guide.name} sprite={place.guide.sprite} size={26} /> {/* the area's guide */}
        <span className="min-w-0 text-left text-[0.75rem] font-black leading-tight">{place.name}</span> {/* the area's name; 12 px so the longest word ("Octopus") fits beside the guide without breaking */}
      </span>
      {/* The topic card: the subject's icon and word, then the topic (it may wrap onto a second line). */}
      <span className="flex w-full min-w-0 items-center gap-1 rounded-xl border-2 bg-white px-1 text-left text-[0.65rem] font-black leading-tight" style={{ borderColor: look.colour }}>
        <SubjectIcon subject={subject} size={12} /> {/* the subject's picture */}
        <span className="min-w-0">
          {look.word.toUpperCase()} · {place.topic ?? place.name} {/* e.g. MATH · Taking Away */}
        </span>
      </span>
      <span className="sr-only">{`, ${DOT_WORDS[dot]}${playable ? "" : ", being painted"}`}</span> {/* the dot and the state, in words */}
    </>
  );
  const frame = "relative flex h-full w-full flex-col items-stretch justify-center gap-1 rounded-2xl border-[3px] border-jg-ink bg-white/90 p-1.5 text-jg-ink"; // the card's look
  if (playable) {
    return (
      // A playable area: the whole card starts it.
      <button
        type="button"
        data-testid={`area-${place.id}`}
        data-dot={dot}
        data-wiggle=""
        aria-label={`${place.name}: ${look.word}, ${place.topic ?? place.name}, ${DOT_WORDS[dot]}`}
        onPointerEnter={() => onDisturb?.()}
        onClick={() => {
          onDisturb?.();
          onStart();
        }}
        className={`${frame} cursor-pointer`}
      >
        {inside} {/* the card's contents */}
      </button>
    );
  }
  return (
    // Being painted: the card cannot be played yet, so tapping it lets the area's guide say hello in its own voice.
    <button
      type="button"
      data-testid={`area-${place.id}`}
      data-dot={dot}
      data-hello=""
      aria-label={`${place.name}: ${look.word}, ${place.topic ?? place.name}, being painted. Hear ${place.guide.name}.`}
      onPointerEnter={() => onDisturb?.()}
      onClick={() => {
        onDisturb?.();
        onHello();
      }}
      className={`${frame} cursor-pointer opacity-90`}
    >
      {inside} {/* the card's contents */}
    </button>
  );
}

/**
 * The land page described at the top of this file. Inputs: see `LandViewProps`. Returns the page, which
 * fills the screen frame it is placed in. Speaks the host's line once when `greet` and audio are on.
 */
export default function LandView({ landId, story, mastery, onOpenWorld, onGo, onStartArea, greet = true, audioEnabled = false, reducedMotion = false, calmMode = false }: LandViewProps) {
  const land = storyLand(landId); // the land's story: name, places
  const place = mapLand(landId); // its subject and host
  const built = landIsBuilt(landId); // something here can be played
  const line = hostLine(landId); // what the host says
  const sideways = !useMediaQuery("(orientation: portrait)"); // held sideways
  const edges = edgesWithArrows(landId); // which edges carry arrows
  const topCount = shownSignposts(landId).filter((s) => EDGE_OF[s.dir] === "top").length; // arrows on the top edge
  const topWidth = (compactTop: boolean) => topCount * (compactTop ? 132 : SIGNPOST_W) + Math.max(0, topCount - 1) * 8; // their row's width in CSS px (8 px gaps; a compact pill is at least 132 wide)
  const headerRef = useRef<HTMLElement | null>(null); // the header, measured so a north arrow never stands on it
  const [headerWidth, setHeaderWidth] = useState(0); // its width in CSS px
  useLayoutEffect(() => {
    const el = headerRef.current; // the header
    if (!el) return; // not mounted
    const measure = () => setHeaderWidth(el.offsetWidth); // read its width
    measure(); // once now
    if (typeof ResizeObserver === "undefined") return; // a test DOM without observers
    const ro = new ResizeObserver(measure); // and when it changes (rotation, font load)
    ro.observe(el); // watch it
    return () => ro.disconnect(); // stop watching when the page goes
  }, []);

  const map = landMap(landId); // the land's painted map, or null before it is painted
  const areaRef = useRef<HTMLDivElement | null>(null); // the map area, measured so the painting fits it
  const hostRef = useRef<HTMLDivElement | null>(null); // the host's row, measured so no guide's card hides under it
  const [area, setArea] = useState({ w: 1280, h: 720, hostBottom: 64 }); // the map area's size and the host row's bottom edge, CSS px
  const sectionRef = useRef<HTMLElement | null>(null); // the whole page, for the upright backdrop
  const [bleed, setBleed] = useState<{ area: Bleed; section: Bleed }>({ area: NO_BLEED, section: NO_BLEED }); // how far each box sits inside the screen's edges
  useLayoutEffect(() => {
    const el = areaRef.current; // the map area
    if (!el) return; // not mounted
    const measure = () => {
      const host = hostRef.current; // the host's row
      const hostBottom = host ? host.getBoundingClientRect().bottom - el.getBoundingClientRect().top : 64; // its bottom, from the area's top
      setArea({ w: el.clientWidth || 1280, h: el.clientHeight || 720, hostBottom: Math.max(0, Math.round(hostBottom)) }); // read the sizes
      const screen = el.closest("main"); // the screen the page stands on
      const gap = (box: HTMLElement | null): Bleed => {
        if (!screen || !box) return NO_BLEED; // nothing to measure against
        let left = 0; // the box's distance from the screen's left edge
        let top = 0; // and from its top edge
        // Offsets, not on-screen rectangles: they ignore the slide-in animation's transform, which is still running
        // when the page is first measured and would leave a strip of the screen bare.
        for (let n: HTMLElement | null = box; n && n !== screen; n = n.offsetParent as HTMLElement | null) {
          left += n.offsetLeft; // step out to the next positioned ancestor
          top += n.offsetTop;
        }
        return { left: Math.max(0, left), top: Math.max(0, top), right: Math.max(0, screen.clientWidth - left - box.offsetWidth), bottom: Math.max(0, screen.clientHeight - top - box.offsetHeight) }; // its distance from each screen edge
      };
      setBleed({ area: gap(el), section: gap(sectionRef.current) }); // so the painting reaches the screen's edges, past the page's margin
    };
    measure(); // once now
    if (typeof ResizeObserver === "undefined") return; // a test DOM without observers
    const ro = new ResizeObserver(measure); // and on every resize or rotation
    ro.observe(el); // watch it
    return () => ro.disconnect(); // stop when the page goes
  }, []);

  useEffect(() => {
    if (greet && audioEnabled) void speakText(line, hostVoice(landId)); // the host says its line once
  }, [greet, audioEnabled, line, landId]);

  const top = edges.has("top") || edges.has("topRight"); // arrows along the top
  const bottom = edges.has("bottom") || edges.has("bottomLeft"); // arrows along the bottom
  const wideGutter = SIGNPOST_W + 12; // 236 px side lanes beside a painting held sideways
  const paddingBottom = bottom ? GUTTER_Y : 0; // clear of the bottom arrows
  const hasTopCenter = edges.has("top");
  const hasTopRight = edges.has("topRight");
  const hasBottomCenter = edges.has("bottom");
  const hasBottomLeft = edges.has("bottomLeft");
  const hasLeft = edges.has("left");
  const hasRight = edges.has("right");
  const fitted = useMemo(
    () =>
      sideways && map
        ? fitLandPlacement(map, area.w, area.h, {
            top: area.hostBottom + 4,
            bottom: paddingBottom + 4,
            hasTop: hasTopCenter,
            hasTopRight,
            hasBottom: hasBottomCenter,
            hasBottomLeft,
            headerWidth,
            hasLeft,
            hasRight,
            sideGutter: wideGutter,
            signpostHeight: SIGNPOST_H,
          })
        : null,
    [sideways, map, area.w, area.h, area.hostBottom, paddingBottom, hasTopCenter, hasTopRight, hasBottomCenter, hasBottomLeft, headerWidth, hasLeft, hasRight, wideGutter],
  ); // where the painting goes so every guide and its card fit between the host and the arrows
  // Held sideways with a painting roomy enough, the areas stand on the map itself; on a short screen (a phone held
  // sideways) the painting would shrink under MIN_PAINTING, so the page lays out as it does upright: compact
  // signposts, the painting behind, the areas as cards.
  const painted = fitted !== null && paintingRoomy(fitted);
  const rect = painted ? fitted : null;
  const wide = sideways && (painted || map === null); // the sideways layout: header in the top row, wide signposts
  const gutterX = wide ? wideGutter : SIGNPOST_COMPACT_W + 6; // 236 px desktop / 90 px compact side lanes
  // An upright phone has no room for a north and a north-east plaque side by side: the north-east one stands in the
  // empty east lane instead, level with the west arrows (Word Waterfall's Storybook Town at 320-390 px; 2026-12-27).
  const eastLaneNE = hasTopRight && !hasRight && ((sideways && !wide) || (!sideways && area.w < 480));
  const pad = {
    paddingTop: sideways ? GUTTER_Y : top ? GUTTER_Y : 0, // sideways the header row is always there; upright only when arrows are
    paddingBottom,
    paddingLeft: edges.has("left") ? gutterX : 0, // clear of the west arrows
    paddingRight: hasRight || eastLaneNE ? gutterX : 0, // clear of the east arrows (and a north-east plaque moved into that lane)
  };
  const guideSize = rect && map ? Math.max(48, Math.round(rect.width * LAND_GUIDE_SHARE)) : 0; // a guide's height on screen
  const still = usePoseOnly(reducedMotion, calmMode);
  const residents = useMemo<HabitatResident[]>(() => {
    if (!map) return [];
    return land.places.flatMap((p) => {
      const st = map.stages[p.id];
      return st ? [{ id: p.guide.cast, u: st.x / map.width, v: st.y / map.height }] : [];
    });
  }, [land.places, map]);
  const habitats = useMemo<HabitatAnchor[]>(
    () =>
      residents.map((r) => ({
        u: r.u,
        v: r.v,
        radiusUv: 0.055,
        aquatic: isAquaticHabitat(r.id, landId),
      })),
    [residents, landId],
  );
  const { ripplesRef, gustRef, gust, phase, reactions, emitDisturbance } = useHabitatInteraction(landId, residents, still);

  return (
    <section
      ref={sectionRef}
      data-testid="land-view"
      data-land={landId}
      data-built={built ? "true" : "false"}
      data-painted={map ? "true" : "false"}
      aria-labelledby="land-title"
      className="relative flex min-h-0 flex-1 flex-col"
      onPointerDown={(e) => {
        if (!map) return;
        if (painted && rect && areaRef.current) {
          const box = areaRef.current.getBoundingClientRect();
          emitDisturbance((e.clientX - box.left - rect.left) / Math.max(1, rect.width), (e.clientY - box.top - rect.top) / Math.max(1, rect.height), "tap");
          return;
        }
        if (sectionRef.current) {
          const sBox = sectionRef.current.getBoundingClientRect();
          const bW = Math.max(1, (sectionRef.current.clientWidth || sBox.width) + bleed.section.left + bleed.section.right);
          const bH = Math.max(1, (sectionRef.current.clientHeight || sBox.height) + bleed.section.top + bleed.section.bottom);
          const c = coverRect(map.width / map.height, bW, bH);
          emitDisturbance((e.clientX - sBox.left + bleed.section.left - c.left) / Math.max(1, c.width), (e.clientY - sBox.top + bleed.section.top - c.top) / Math.max(1, c.height), "tap");
        }
      }}
    >
      {map && !wide && <LandBackdrop map={map} rect={null} bleed={bleed.section} calm={calmMode} reducedMotion={reducedMotion} ripplesRef={ripplesRef} gustRef={gustRef} habitats={habitats} />} {/* upright: the painting behind the cards */}
      {/* The slim header: the globe, the land's name and its subject. Sideways it floats in the top row beside the north arrows. */}
      <header ref={headerRef} className={`z-30 flex h-14 shrink-0 items-center gap-2 ${sideways ? "absolute top-0 left-0" : "pr-16"}`}>
        <GlobeButton onOpen={onOpenWorld} /> {/* back to the World map */}
        <h1 id="land-title" className="m-0 whitespace-nowrap rounded-2xl border-2 border-jg-ink/50 bg-white/85 px-2 py-0.5 text-lg font-black leading-tight text-jg-ink short:text-base">
          {land.name} {/* e.g. Coral Reef */}
        </h1>
        <SubjectBadge subject={place.subject} compact testId="land-subject" /> {/* the land's subject as its icon (its word is in the label), so a long name never pushes it under the sound button */}
        <LandLevelBadge landId={landId} landName={land.name} /> {/* the child's level here, its own skills only, in kind */}
      </header>
      {/* The map area: arrows on its edges, the host and the cards inside. */}
      <div ref={areaRef} className="relative min-h-0 flex-1">
        {painted && map && <LandBackdrop map={map} rect={rect} bleed={bleed.area} calm={calmMode} reducedMotion={reducedMotion} ripplesRef={ripplesRef} gustRef={gustRef} habitats={habitats} />} {/* sideways: the painting placed so every stage shows */}
        <Signposts
          landId={landId}
          onGo={onGo}
          audioEnabled={audioEnabled}
          compact={!wide}
          stackEdges={eastLaneNE ? ["topRight"] : []} // a short or narrow screen: the north-east plaque stands in the east lane
          calm={calmMode}
          reducedMotion={reducedMotion}
          edgeStyle={
            sideways
              ? {
                  topRight: wide ? { right: 76 } : { top: 64, right: 4 }, // sideways, the north-east signpost stands left of the sound button (under it on a short screen)
                  top: { left: `max(calc(50% - ${topWidth(!wide) / 2}px), ${headerWidth + 8}px)`, translate: "none" }, // and the north signposts stay centred unless the header reaches them, then stand just right of it
                }
              : eastLaneNE
                ? { topRight: { top: "50%", right: 4, translate: "0 -50%" } } // upright and narrow: level with the west arrows
                : undefined
          }
        />
        <div className="absolute inset-0 flex min-h-0 flex-col gap-1" style={pad}>
          {/* The host and a short line. */}
          {/* Upright, the host's line may use the side lanes too (the side arrows stand lower down), so on a 320 px phone it
              reads in two lines, not one word per line over the cards. */}
          <div ref={hostRef} data-testid="land-host" className="relative z-20 flex shrink-0 items-center gap-2 self-center" style={sideways ? undefined : { marginLeft: Math.min(0, 8 - pad.paddingLeft), marginRight: Math.min(0, 8 - pad.paddingRight) }}>
            <HostFace name={place.host.name} sprite={place.host.sprite} size={painted ? 28 : wide ? 34 : 44} calm={calmMode} reducedMotion={reducedMotion} /> {/* the land's host; smaller held sideways and on wide painted maps so it clears upper station pills */}
            <p className={`jg-speech relative m-0 rounded-2xl border-[3px] border-jg-ink bg-white font-bold leading-snug text-jg-ink ${painted ? "max-w-[330px] px-2.5 py-0.5 text-[13px]" : "px-3 py-1 text-sm min-[420px]:text-base short:text-sm"}`}>
              {line} {/* e.g. "This land is still being painted!" */}
            </p>
          </div>
          {/* The land's areas: on its painting when it has one and is held sideways, otherwise as cards, paged so they always fit. */}
          {!painted && (
          <PagedGrid
            items={land.places}
            keyOf={(p) => p.id}
            minCardWidth={118}
            cardHeight={100} // room for the name and a topic that wraps to three lines ("READING · First, Last & Middle Sounds")
            gap={8}
            noun="places"
            testId="land-areas"
            renderItem={(p) => {
              const dot = areaDot(land, p, story, mastery); // this area's dot
              const playable = built && !p.charted; // a live area of a built land
              return (
                <AreaCard
                  place={p}
                  dot={dot}
                  subject={place.subject}
                  playable={playable}
                  onDisturb={() => {
                    const st = map?.stages[p.id];
                    emitDisturbance(st && map ? st.x / map.width : 0.5, st && map ? st.y / map.height : 0.5, "animal", p.guide.cast);
                  }}
                  onStart={() => onStartArea(p.id)}
                  onHello={() => audioEnabled && void speakText(guideHello(p), p.guide.cast)}
                />
              ); // the card; a painted-only card says its guide's hello
            }}
          />
          )}
        </div>
        {painted && map && rect && (
          // The painting's rectangle, with each area's guide on its stage (the stations place themselves by share).
          <div data-testid="land-map" className="absolute z-10" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}>
            {land.places.map((p, index) => (
              <LandStation
                key={p.id}
                place={p}
                map={map}
                subject={place.subject}
                dot={areaDot(land, p, story, mastery)}
                playable={built && !p.charted}
                guideSize={guideSize}
                calm={calmMode}
                reducedMotion={reducedMotion}
                index={index}
                gust={gust}
                phase={phase}
                reaction={reactions[p.guide.cast]}
                onDisturb={emitDisturbance}
                onStart={() => onStartArea(p.id)}
                onHello={() => audioEnabled && void speakText(guideHello(p), p.guide.cast)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
