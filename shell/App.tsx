import { type ComponentType, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { IDBPDatabase } from "idb";
import type { Activity } from "../core/types";
import { ActivityPlayer } from "../player/ActivityPlayer";
import type { Grade, RendererProps } from "../player/kernel";
import { registerRenderer } from "../player/registry";
import { useDocumentFlags, useReducedMotion } from "../a11y/motion";
import { createSession, type Session } from "./session";
import {
  openWonderlingsDB,
  getCollection,
  getSetting,
  putSetting,
  getProfile, // the child's name row
  putProfile, // save the name
  deleteProfile, // remove the name and its recording together
  getNameAudio, // the grown-up's recording of the name
  putNameAudio, // save the recording
  deleteNameAudio, // remove the recording only
  getOwnedRewards, // every sticker, character, background and theme earned
  getChoices, // the child's picks (background, theme, buddy)
  putChoice, // save one pick
  type WonderlingsDB,
  type NameAudioRow,
} from "../persistence/db";
import { WELCOME_BACK } from "../profile/nameLines"; // the narrator's hello with the child's name
import { personalise } from "../profile/profile"; // put the name in a line, or take its slot out
import { speakTextWithName } from "../audio/speakWithName"; // says a line with the name in the grown-up's voice
import { type ChoiceKey, type Choices, effectiveChoice } from "../rewards/ChooserView"; // the child's picks
import { applyTheme } from "../rewards/applyTheme"; // sets the chosen colour theme on the page
import { rewardById } from "../rewards/rewardCatalog"; // a reward's name and picture, by id
import { rewardArtUrl } from "../rewards/rewardArt"; // the URL of a reward's picture
import { exportSnapshot, importSnapshot } from "../persistence/transfer";
import { loadSettings, saveSettings, DEFAULT_SETTINGS, soundLevels, type Settings } from "../settings/settings";
import { SoundButton } from "../audio/VolumeControl";
import { setMasterVolume } from "../audio/volume";
import { playSfx, previewSound, setAudioView, setSoundPrefs, soundscapeOn } from "../audio/sound"; // music and effects in every land
import WorldMapView from "../worldmap/WorldMapView";
import { FriendshipMoment } from "../rewards/FriendshipMoment";
import { JungleBackdrop, type JungleVariant, REGION_VARIANT } from "../game/environment";
import { GearIcon, HostSpeech, jungleButton, useTapWiggle } from "../game/environment/ui";
import { needsPlacement, seedPlacement } from "../placement/placement";
import type { MasteryState } from "../mastery/select";
import { isDueForReview } from "../mastery/retention";
import { dueBeats, localDay, nextBeat, storyState } from "../story/progress";
import { StoryMoment } from "../story/StoryMoment";
import type { Beat } from "../story/types";
import { regionUnlocked } from "../worldmap/WorldMapView";
import { usePlaceSuggestion } from "./usePlaceSuggestion"; // the suggested place and the on-ramp offer
import { LevelBanner } from "./LevelBanner"; // the endless-play cue on the play screen
import { OnRampOffer } from "./OnRampOffer"; // the on-ramp offer card
import type { Wonderling } from "../rewards/index";
import { WONDERLINGS } from "../rewards/catalog";
import { REGIONS } from "../rewards/catalog";
import type { SkillId } from "../core/types";
import type { SoundLandId } from "../audio/soundIds";
import { ALL_AREAS_OPEN, AUDIO_FEATURE_ENABLED, SHOW_PLAY_GUIDES } from "../core/constants";
import { masteredSkills } from "../story/progress"; // the skills at or above the mastery bar, for the grown-ups' World key
import { HOME_LAND } from "../world/graph"; // the Jungle, where the child starts
import { BiomePainting, OKABE_ITO, tint } from "../world/pieces"; // a land's painting and the World map's sea colours
import { landMap, landMapUrl } from "../world/landMaps"; // whether a land has its painted map, and its painting
import { openPlaceById } from "../story/lands"; // a place outside the Jungle, for its land's painting
import { landIsBuilt } from "../world/state"; // whether a land has anything to play yet
import { TripFade } from "../world/Trip"; // the fade between lands

// Register the renderers this build ships with. Adding a manipulative = one line
// here + one renderer component (spec §7). gradeAnswer covers every activity type.
/**
 * Every board is its own chunk, loaded when an activity first needs it, so the app entry does not grow with each
 * new activity kind (the entry was at 100% of its budget on 2026-11-29). The chunks are fetched in idle time after
 * start-up (`warmRenderers`), so opening an activity stays instant, and the service worker precaches them for offline play.
 */
const RENDERER_LOADERS = {
  ten_frame_build: () => import("../manipulatives/TenFrame"),
  number_line_jump: () => import("../manipulatives/NumberLine"),
  base_ten_compose: () => import("../manipulatives/BaseTenBlocks"),
  balance_equation: () => import("../manipulatives/BalanceScale"),
  compare_quantity: () => import("../manipulatives/Counters"),
  make_ten: () => import("../manipulatives/MakeTen"),
  fact_recall: () => import("../manipulatives/FactRecall"),
  number_path: () => import("../manipulatives/NumberPath"), // Octopus Cave: Inky's pearl path to 120
  bar_model: () => import("../manipulatives/BarModel"), // Coral Garden: Clementine's story problems on the bar model
  add_three: () => import("../manipulatives/AddThree"), // Coral Garden: three schools to add, make ten first
  pattern_strip: () => import("../manipulatives/PatternStrip"), // Toucan Treetops: Palette's patterns
  sort_bins: () => import("../manipulatives/SortBins"), // Toucan Treetops: sort, match and count
  number_bond: () => import("../manipulatives/NumberBond"), // Hammock Hollow: Zen's number bonds
  quick_look: () => import("../manipulatives/QuickLook"), // Jaguar Rocks: Sage's quick looks
} satisfies Record<Activity["type"], () => Promise<{ default: ComponentType<RendererProps> }>>;

/** A board behind its lazy chunk: renders nothing for the moment the chunk loads (from the offline cache). */
function lazyRenderer(load: () => Promise<{ default: ComponentType<RendererProps> }>): ComponentType<RendererProps> {
  const Board = lazy(load);
  return function LazyBoard(props: RendererProps) {
    return (
      <Suspense fallback={null}>
        <Board {...props} />
      </Suspense>
    );
  };
}
for (const [type, load] of Object.entries(RENDERER_LOADERS)) registerRenderer(type as Activity["type"], lazyRenderer(load));

/** Fetch every board's chunk once the app is idle, so the first activity opens without waiting. Changes nothing else. */
function warmRenderers(): void {
  const warm = () => {
    for (const load of Object.values(RENDERER_LOADERS)) void load().catch(() => {}); // a failed fetch is retried when the board is needed
  };
  if (typeof window === "undefined") return;
  if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 1500);
}
warmRenderers();

type View = "name" | "name-edit" | "placement" | "home" | "activity" | "sandbox" | "collection" | "journal" | "parent" | "settings" | "world" | "land"; // "world": the World map; "land": a land's page; "name": first launch; "name-edit": from the grown-ups' hub

/** The settings-store key saying the name screen has been shown once (true even when the grown-up skipped it). */
const NAME_ASKED_KEY = "nameAsked";

/** The Jungle map's one instruction, with the child's name when there is one. */
const MAP_GREETING = "Tap a place to play, {name}!"; // "Tap a place to play!" with no name

/** The background id that is the region painting each play screen would use anyway. */
const BACKGROUND_PREFIX = "background."; // ids look like "background.fact_forest"

/**
 * The painting behind screens without a scene of their own, from the child's background pick. Inputs:
 * the chosen background id, the motion flags. Returns the jungle painting for the starting path or a
 * place, or the whole-jungle map painting.
 */
function ChosenBackdrop({ backgroundId, calm, reducedMotion }: { backgroundId: string | undefined; calm: boolean; reducedMotion: boolean }) {
  const item = backgroundId ? rewardById(backgroundId) : undefined; // the chosen background, if it is a known one
  if (item && item.art.source === "jungle-scene" && backgroundId === `${BACKGROUND_PREFIX}jungle_map`) {
    // The whole jungle as one wide picture, covering the screen behind the content.
    return <div aria-hidden="true" data-testid="chosen-backdrop" data-background={backgroundId} className="absolute inset-0" style={{ backgroundImage: `url(${rewardArtUrl(item)})`, backgroundSize: "cover", backgroundPosition: "center" }} />;
  }
  const region = backgroundId?.startsWith(BACKGROUND_PREFIX) ? backgroundId.slice(BACKGROUND_PREFIX.length) : ""; // "fact_forest" from "background.fact_forest"
  return <JungleBackdrop variant={REGION_VARIANT[region] ?? "journey"} calm={calm} reducedMotion={reducedMotion} />; // a place's painting, or the jungle path
}

/** The field journal is opened from the map, so it loads on the first visit instead of with the app. */
const JournalView = lazy(() => import("../story/JournalView"));

// Screens a child reaches only after the map load on first visit (each its own chunk, precached for offline play),
// so the entry a tablet parses at launch holds only the map, the activity player and the manipulatives.
const NameView = lazy(() => import("../profile/NameView")); // first launch only: a grown-up types the child's name, and may record it
const PlacementView = lazy(() => import("../placement/PlacementView")); // first launch only: the silent warm-up
const MyJungleView = lazy(() => import("../rewards/MyJungleView")); // friends, sticker book and the chooser, in three tabs
const SandboxView = lazy(() => import("../sandbox/SandboxView")); // free play, opened from the map
const WorldView = lazy(() => import("../world/WorldView")); // the World map, opened from the globe button
const LandView = lazy(() => import("../world/LandView")); // a land's page, opened from the World map
const ParentalGate = lazy(() => import("../parent/ParentalGate")); // the grown-ups' math check
const ParentArea = lazy(() => import("../parent/ParentArea")); // the grown-ups' hub: backup, restore, World key
const CoPlayCards = lazy(() => import("../parent/CoPlayCards")); // play-together cards in the grown-ups' hub
const SettingsView = lazy(() => import("../settings/SettingsView")); // calm, motion and sound settings

/** The settings-store key holding the story moments already shown (story/progress.ts beat keys). */
const STORY_SEEN_KEY = "storySeen";

/**
 * The story's saved memory: the moments already shown, and the mastered skills due for review.
 * A learner from before the story existed (progress but no saved moments) is not greeted with a
 * backlog of thank-yous: the moments already earned count as seen; the prologue still plays.
 */
async function loadStoryMemory(
  db: IDBPDatabase<WonderlingsDB>,
  masteryRows: readonly { skill: SkillId; pKnown: number; lastSeenAt?: number }[],
  ownedIds: readonly string[],
): Promise<{ seen: Set<string>; due: Set<SkillId> }> {
  const raw = await getSetting(db, STORY_SEEN_KEY);
  const now = Date.now();
  const due = new Set(
    masteryRows.filter((r) => r.lastSeenAt !== undefined && isDueForReview({ pKnown: r.pKnown }, now - (r.lastSeenAt ?? now))).map((r) => r.skill),
  );
  if (Array.isArray(raw)) return { seen: new Set(raw.filter((k): k is string => typeof k === "string")), due };
  const pKnown = Object.fromEntries(masteryRows.map((r) => [r.skill, r.pKnown]));
  const earned = new Set(WONDERLINGS.filter((m) => ownedIds.includes(m.id)).map((m) => m.skill));
  const backlog = dueBeats({ pKnown, earned }).filter((b) => b.kind === "place_helped" || b.kind === "land_helped").map((b) => b.key);
  return { seen: new Set(backlog), due };
}

/**
 * Every screen but the map (which draws its own, to steer the parallax camera) stands in front of
 * the jungle backdrop, and slides in with a little bounce when it opens (Tyler's slide-in and
 * slide-and-bounce preferences; still under reduced motion and calm mode).
 */
function Screen({
  view,
  variant,
  background,
  calm,
  reducedMotion,
  grownUp = false,
  backdrop,
  children,
}: {
  view: string;
  /** This screen's own jungle scene; without one it stands in front of the child's chosen background. */
  variant?: JungleVariant;
  /** The child's chosen background id (My Jungle → Places), used when the screen has no scene of its own. */
  background?: string;
  calm: boolean;
  reducedMotion: boolean;
  /** A grown-up-only screen behind the parental gate: its long forms may scroll inside the frame. */
  grownUp?: boolean;
  /** A painting to stand in front of instead of the jungle (the World's sea, a land's biome). */
  backdrop?: ReactNode;
  children: ReactNode;
}) {
  return (
    // Exactly one screen tall and never scrolls (Tyler, 2026-11-01: "I don't want the kids to have to scroll at all"):
    // each view lays itself out inside this frame.
    <main className="relative flex h-[100dvh] flex-col overflow-hidden px-3 py-2 sm:px-8 sm:py-4">
      {backdrop ?? (variant ? <JungleBackdrop variant={variant} calm={calm} reducedMotion={reducedMotion} /> : <ChosenBackdrop backgroundId={background} calm={calm} reducedMotion={reducedMotion} />)} {/* the given painting, else this screen's scene, else the child's chosen background */}
      <div key={view} data-testid="screen" data-view={view} className={`jg-view-in relative z-10 flex min-h-0 flex-1 flex-col ${grownUp ? "overflow-y-auto" : ""}`}>
        <Suspense fallback={null}>{children}</Suspense> {/* a lazy screen shows nothing for the moment its chunk loads (from the offline cache) */}
      </div>
    </main>
  );
}

/**
 * App shell — a dep-free view-state machine over one shared IndexedDB connection.
 *   [first launch only] placement (the silent warm-up, or Skip) → home
 *   home (world map) → activity (a region's items) → back to map
 *   home → sandbox (free play: picker ↔ board; writes nothing) → back to map
 *   home → collection (kid-facing, ungated)
 *   home → [parental gate] → parent hub (play-together cards) → settings / export-restore
 * The session reuses the shared db, so it is never `close()`d here (that would
 * close the shared connection); the shell closes the db once on unmount.
 */
export default function App() {
  const osReducedMotion = useReducedMotion();
  const dbRef = useRef<IDBPDatabase<WonderlingsDB> | null>(null);
  const sessionRef = useRef<Session | null>(null);

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  // Every area is open (ALL_AREAS_OPEN); the saved grown-up toggle only matters if that is ever turned off.
  const openAllAreas = ALL_AREAS_OPEN || settings.bypassLocks;
  const [mastery, setMastery] = useState<MasteryState>({});
  const [owned, setOwned] = useState<ReadonlySet<string>>(new Set());
  const [view, setView] = useState<View>("home");
  const [gateOpen, setGateOpen] = useState(false);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [celebration, setCelebration] = useState<Wonderling[]>([]);
  const [regionId, setRegionId] = useState<string | null>(null);
  // The land the child is in (the Jungle until they travel), the trip being played, and whether the land page greets them.
  const [currentLandId, setCurrentLandId] = useState<string>(HOME_LAND); // the land the child is in, ringed on the World map
  const [trip, setTrip] = useState<{ landId: string; key: number } | null>(null); // the fade into a land, while it plays
  const [greetLand, setGreetLand] = useState(true); // false when the child came by signpost (the host's line is still playing)
  // Story moments already shown (saved on the device), and the mastered skills due for review at boot.
  const [storySeen, setStorySeen] = useState<ReadonlySet<string>>(new Set());
  const [dueReview, setDueReview] = useState<ReadonlySet<SkillId>>(new Set());
  useTapWiggle();
  // Items served in this session: the first one opens with the guide's demonstration.
  const [served, setServed] = useState(0);
  // The child's name (child data: on this device only) and the grown-up's recording of it.
  const [childName, setChildName] = useState<string | null>(null); // null until a grown-up gives one
  const [nameAudio, setNameAudio] = useState<NameAudioRow | undefined>(undefined); // the recording, when there is one
  const afterNameRef = useRef<View>("home"); // where the first-launch name screen goes next (the warm-up or the map)
  const welcomedRef = useRef(false); // the hello with the name was said this launch
  // Rewards: every id owned (stickers, characters, backgrounds, themes) and the child's picks.
  const [rewardIds, setRewardIds] = useState<ReadonlySet<string>>(new Set()); // the rewardsOwned store's ids
  const [choices, setChoices] = useState<Choices>({}); // background, theme and buddy picks
  const backgroundId = effectiveChoice(choices, "background"); // the background in effect (the jungle path by default)

  // Boot: open the DB once, load settings + mastery + collection for the home screen.
  useEffect(() => {
    let live = true;
    (async () => {
      const database = await openWonderlingsDB();
      const loadedSettings = await loadSettings(database);
      const masteryRows = await database.getAll("mastery");
      const m: MasteryState = {};
      for (const row of masteryRows) m[row.skill] = { pKnown: row.pKnown };
      const collected = await getCollection(database);
      const { seen, due } = await loadStoryMemory(database, masteryRows, collected.map((c) => c.id));
      const attempts = await database.count("attempts");
      const profile = await getProfile(database); // the child's name, when given
      const recording = await getNameAudio(database); // its recording, when made
      const nameAsked = (await getSetting(database, NAME_ASKED_KEY)) === true; // the name screen has been shown before
      const ownedRewards = await getOwnedRewards(database); // every reward earned so far
      const picks = (await getChoices(database)) as Choices; // the child's saved picks
      if (!live) {
        database.close();
        return;
      }
      dbRef.current = database;
      setSettings(loadedSettings);
      setMastery(m);
      setOwned(new Set(collected.map((c) => c.id)));
      setStorySeen(seen);
      setDueReview(due);
      setChildName(profile?.name ?? null); // the name the characters say
      setNameAudio(recording); // the grown-up's voice for it
      setRewardIds(new Set(ownedRewards.map((r) => r.id))); // what My Jungle shows as owned
      setChoices(picks); // the background, theme and buddy in effect
      applyTheme(effectiveChoice(picks, "theme") ?? "theme.default"); // the chosen colours, from the first frame
      const placement = needsPlacement({
        placementDone: loadedSettings.placementDone,
        masteryRows: masteryRows.length,
        attempts,
      }); // a first launch still owes the warm-up
      afterNameRef.current = placement ? "placement" : "home"; // where the name screen goes next
      if (!profile && !nameAsked) setView("name"); // first launch: the grown-up is asked for the name once, before anything else
      else if (placement) setView("placement"); // then the child's warm-up
      setReady(true);
    })();
    return () => {
      live = false;
      dbRef.current?.close();
      dbRef.current = null;
      sessionRef.current = null;
    };
  }, []);

  const reducedMotion = (osReducedMotion && !settings.playMotion) || settings.reducedMotion;

  useDocumentFlags(settings.calmMode, reducedMotion, settings.playMotion); // calm and motion flags on <html> for the a11y CSS

  const pKnown = useMemo(() => Object.fromEntries(Object.entries(mastery).map(([k, v]) => [k, v.pKnown])), [mastery]);
  // Skills whose Wonderling is collected count as helped for good, even after a review slip.
  const earned = useMemo(() => new Set(WONDERLINGS.filter((m) => owned.has(m.id)).map((m) => m.skill)), [owned]);
  const story = useMemo(() => storyState({ pKnown, earned, bypassLocks: openAllAreas }), [pKnown, earned, openAllAreas]);
  const beat = useMemo(
    () =>
      ready && view === "home" && !gateOpen
        ? nextBeat({ pKnown, earned, dueReview, bypassLocks: openAllAreas, today: localDay() }, storySeen)
        : null,
    [ready, view, gateOpen, pKnown, earned, dueReview, openAllAreas, storySeen],
  );

  // The suggested place on the map and the on-ramp offer in play (mastery/pick.ts), from what the child has shown.
  const { pick, onRamp, noteAnswer, stay } = usePlaceSuggestion({
    db: ready ? dbRef.current : null, // the shared database, once open
    pKnown,
    due: dueReview,
    playing: view === "activity" ? regionId : null, // the place being played, or none on the map
  });

  const startRegion = useCallback(async (regionId: string) => {
    const db = dbRef.current;
    if (!db) return;
    const s = await createSession(db, regionId, undefined, openAllAreas);
    sessionRef.current = s;
    setRegionId(regionId);
    setActivity(s.current());
    setCelebration([]);
    setServed(0);
    setView("activity");
  }, [openAllAreas]);

  // The answer is recorded as the celebration opens (so leaving mid-beat keeps it), and the next
  // item is shown when the beat ends. Whether it masters a skill is read before it is recorded.
  const pendingRef = useRef<{ id: string; mastered: boolean; earned: Promise<Wonderling[]> } | null>(null);

  const goHome = useCallback(() => {
    const s = sessionRef.current;
    if (s) {
      const refresh = () => {
        setMastery({ ...s.mastery() });
        setOwned(new Set(s.owned()));
      };
      refresh();
      // An answer recorded during the beat the child just left: show its effect once it is saved.
      pendingRef.current?.earned.then(refresh, refresh);
    }
    pendingRef.current = null;
    sessionRef.current = null;
    setActivity(null);
    setCelebration([]);
    setView(currentLandId === HOME_LAND ? "home" : "land"); // back to the map of the land the child is in
  }, [currentLandId]);

  // Travel to a land: the Jungle's own journey map, or any other land's page, with the fade into it.
  const openLand = useCallback((landId: string, via: "world" | "signpost") => {
    playSfx("travel", { to: landId as SoundLandId }); // the whoosh and the destination's tune, under the trip fade
    setCurrentLandId(landId); // the child is now in this land
    setGreetLand(via === "world"); // a signpost's host is still talking, so the page stays quiet
    setTrip((t) => ({ landId, key: (t?.key ?? 0) + 1 })); // play the trip
    setView(landId === HOME_LAND ? "home" : "land"); // the Jungle keeps its journey map; every other land has a page
  }, []);
  const endTrip = useCallback(() => setTrip(null), []); // the fade finished or was skipped

  // A story moment was answered or closed: it is seen for good. "Let's go!" walks straight into its
  // place when that place is open (a review visit or the next place the guide pointed to).
  const finishBeat = useCallback(
    (done: Beat, go: boolean) => {
      // Old review-visit keys are dropped (only today's matters), so the list never grows day by day.
      const next = new Set([...storySeen].filter((k) => !k.startsWith("visit_back:") || k === done.key));
      next.add(done.key);
      setStorySeen(next);
      const db = dbRef.current;
      if (db) void putSetting(db, STORY_SEEN_KEY, [...next]);
      const target = go ? REGIONS.find((r) => r.id === done.ask?.placeId) : undefined;
      if (target && regionUnlocked(target.skills, mastery, openAllAreas)) void startRegion(target.id);
    },
    [mastery, openAllAreas, startRegion, storySeen],
  );

  const handleAnswered = useCallback((_grade: Grade, firstTry: boolean) => {
    const s = sessionRef.current;
    const item = s?.current();
    if (!s || !item || pendingRef.current?.id === item.id) return;
    // The child always lands on the correct answer (retry-until-right, spec §8),
    // so the mastery signal is whether they got it on the first try. A miss-then-
    // correct is a slip → BKT sees correct:false and the skill stays in rotation.
    const mastered = s.wouldMaster(firstTry);
    const earned = s.submit({ correct: firstTry });
    noteAnswer(firstTry); // a run of first-try misses brings the on-ramp offer
    pendingRef.current = { id: item.id, mastered, earned };
    // A friend earned: the land's reward cue, inside this celebration beat (it takes over the celebration cue,
    // so a moment never stacks two; the next question is not asked over it). Once per moment.
    earned.then((friends) => {
      if (friends.length > 0) playSfx("reward");
    }, () => {});
  }, [noteAnswer]);

  const handleComplete = useCallback(async (grade: Grade, firstTry: boolean) => {
    const s = sessionRef.current;
    if (!s) return;
    try {
      if (!pendingRef.current) handleAnswered(grade, firstTry);
      const earned = (await pendingRef.current?.earned) ?? [];
      pendingRef.current = null;
      setServed((n) => n + 1);
      setCelebration(earned); // empty array clears any prior banner
      setMastery({ ...s.mastery() });
      setOwned(new Set(s.owned()));
      setActivity(s.current());
    } catch (err) {
      console.error("Critical error in game session loop during handleComplete:", err);
      // Attempt to advance to avoid locking the UI
      try {
        setActivity(s.current());
      } catch (nestedErr) {
        console.error("Failed to recover session activity:", nestedErr);
      }
    }
  }, [handleAnswered]);

  const persistSettings = useCallback((next: Settings) => {
    setSettings(next);
    const db = dbRef.current;
    if (db) void saveSettings(db, next);
  }, []);

  // Every sound (narration, device-voice fallback, music, effects) follows the saved volume; muted means 0.
  useEffect(() => {
    setMasterVolume(settings.audio ? settings.volume : 0); // push the current level to the audio modules
  }, [settings.audio, settings.volume]);

  // Music and effects follow the grown-up's levels (0 while Sound is off) and calm mode.
  const levels = soundLevels(settings);
  useEffect(() => {
    setSoundPrefs({ music: levels.music, effects: levels.effects, calm: levels.calm });
  }, [levels.music, levels.effects, levels.calm]);
  // And where the child is: each land's own music and nature sounds, silence on the name screens.
  useEffect(() => {
    setAudioView({ view: ready ? view : "loading", landId: currentLandId, regionId, gateOpen, storyMoment: beat !== null });
  }, [ready, view, currentLandId, regionId, gateOpen, beat]);

  // The speaker button: mute, quieter, louder. Only when the game has sound at all.
  const soundButton = AUDIO_FEATURE_ENABLED ? (
    <SoundButton
      on={settings.audio}
      volume={settings.volume}
      onChange={({ on, volume }) => persistSettings({ ...settings, audio: on, volume })} // save and apply
    />
  ) : null;

  // The warm-up ran to its end: seed the passed gates' prerequisites (the only
  // mastery write it makes), mark placement done, go to the map. A failed seed is
  // logged and skipped, never a dead "Go to the map" button: the child always
  // reaches the map, and an unseeded learner just starts at the prior.
  const finishPlacement = useCallback(
    async (passedGates: SkillId[]) => {
      const db = dbRef.current;
      if (db) {
        try {
          const seeded = await seedPlacement(db, passedGates);
          setMastery((m) => ({ ...m, ...seeded }));
        } catch (err) {
          console.error("Placement seeding failed; continuing to the map unseeded:", err);
        }
      }
      persistSettings({ ...settings, placementDone: true });
      setView("home");
    },
    [persistSettings, settings],
  );

  // Skip: placement is done, nothing is seeded.
  const skipPlacement = useCallback(() => {
    persistSettings({ ...settings, placementDone: true });
    setView("home");
  }, [persistSettings, settings]);

  /**
   * Save the name a grown-up typed (and the recording, when made) on this device, then move on.
   * Inputs: the cleaned name, the recording or null, and the view to show next. Writes the profile and
   * nameAudio stores (a null recording deletes any old one) and marks the name screen as shown.
   */
  const saveName = useCallback(async (name: string, audio: NameAudioRow | null, next: View) => {
    const db = dbRef.current;
    if (db) {
      await putProfile(db, { name, updatedAt: Date.now() }); // the name, child data on this device only
      if (audio) await putNameAudio(db, audio); // the grown-up's recording of it
      else await deleteNameAudio(db); // no recording now: an old one goes
      await putSetting(db, NAME_ASKED_KEY, true); // never asked again on its own
    }
    setChildName(name); // the characters say it from now on
    setNameAudio(audio ?? undefined); // in this voice, when recorded
    setView(next); // the warm-up, the map or back to the grown-ups
  }, []);

  /** Go on without a name: the screen is marked as shown so it never comes back on its own. Input: the next view. */
  const skipName = useCallback(async (next: View) => {
    const db = dbRef.current;
    if (db) await putSetting(db, NAME_ASKED_KEY, true); // asked once, answered "later"
    setView(next); // the warm-up or the map
  }, []);

  /** Remove the name and its recording (grown-ups' hub). Deletes both stores' rows together. */
  const removeName = useCallback(async () => {
    const db = dbRef.current;
    if (db) await deleteProfile(db); // the name and the recording, together
    setChildName(null); // lines go back to their no-name form
    setNameAudio(undefined); // no recording either
    setView("parent"); // back to the grown-ups
  }, []);

  /**
   * The child picked a background, theme or buddy in My Jungle. Inputs: the choice key and the item id.
   * Saves it to the choices store and applies a theme at once.
   */
  const chooseReward = useCallback((key: ChoiceKey, id: string) => {
    setChoices((c) => ({ ...c, [key]: id })); // shown at once
    const db = dbRef.current;
    if (db) void putChoice(db, key, id); // kept for the next launch
    if (key === "theme") applyTheme(id); // the colours change straight away
  }, []);

  /** Open My Jungle with the rewards saved so far (a session may have earned some since boot). Reads rewardsOwned. */
  const openCollection = useCallback(async () => {
    const db = dbRef.current;
    if (db) setRewardIds(new Set((await getOwnedRewards(db)).map((r) => r.id))); // fresh from the store
    setView("collection"); // the friends tab first
  }, []);

  // The narrator says hello with the child's name once per launch: Jungle map on screen, no story moment, sound on.
  useEffect(() => {
    if (!ready || view !== "home" || beat || welcomedRef.current || !childName) return; // not the moment
    if (!(AUDIO_FEATURE_ENABLED && settings.audio)) return; // silent: the map title still carries the name
    welcomedRef.current = true; // once per launch
    void speakTextWithName(WELCOME_BACK.template, childName, nameAudio, WELCOME_BACK.speaker); // "Welcome back," + the name
  }, [ready, view, beat, childName, nameAudio, settings.audio]);

  const handleExport = useCallback(async () => {
    const db = dbRef.current;
    if (!db) return;
    const snap = await exportSnapshot(db);
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wonderlings-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleRestoreFile = useCallback(async (file: File) => {
    const db = dbRef.current;
    if (!db) return;
    await importSnapshot(db, JSON.parse(await file.text()));
    // Re-read everything the restore replaced.
    const masteryRows = await db.getAll("mastery");
    const m: MasteryState = {};
    for (const row of masteryRows) m[row.skill] = { pKnown: row.pKnown };
    setMastery(m);
    const collected = await getCollection(db);
    setOwned(new Set(collected.map((c) => c.id)));
    setSettings(await loadSettings(db));
    const { seen, due } = await loadStoryMemory(db, masteryRows, collected.map((c) => c.id));
    setStorySeen(seen);
    setDueReview(due);
    setChildName((await getProfile(db))?.name ?? null); // the name, as the backup left it
    setNameAudio(await getNameAudio(db)); // and its recording
    setRewardIds(new Set((await getOwnedRewards(db)).map((r) => r.id))); // the restored rewards
    const picks = (await getChoices(db)) as Choices; // the restored picks
    setChoices(picks); // in effect at once
    applyTheme(effectiveChoice(picks, "theme") ?? "theme.default"); // with their colours
  }, []);

  const calm = settings.calmMode;
  const buddyItem = choices.companion ? rewardById(choices.companion) : undefined; // the buddy picked in My Jungle
  const buddy = buddyItem ? { src: rewardArtUrl(buddyItem), name: buddyItem.name } : undefined; // its picture and name, for the map title
  const speechOn = AUDIO_FEATURE_ENABLED && settings.audio; // the World's hosts speak only when sound is on
  // The fade into a land, laid over whichever map the child arrives on.
  const tripLayer = trip ? <TripFade key={trip.key} landId={trip.landId} still={reducedMotion || calm} onDone={endTrip} /> : null;
  // Skills mastered (or earned for good), for the grown-ups' World key.
  const masteredNow = new Set([...masteredSkills(pKnown), ...earned]);

  if (!ready) {
    return (
      <Screen background={backgroundId} view="loading" calm={calm} reducedMotion={reducedMotion}>
        <p className="jg-plaque mx-auto mt-24 max-w-xs px-6 py-4 text-center text-xl font-black">Loading…</p>
      </Screen>
    );
  }

  // The parental gate overlays any grown-up destination (settings + backup).
  if (gateOpen) {
    return (
      <Screen background={backgroundId} view="gate" calm={calm} reducedMotion={reducedMotion}>
        <ParentalGate
          reducedMotion={reducedMotion}
          calmMode={calm}
          onPass={() => {
            setGateOpen(false);
            setView("parent");
          }}
          onCancel={() => {
            setGateOpen(false);
            setView("home");
          }}
        />
      </Screen>
    );
  }

  if (view === "name" || view === "name-edit") {
    const editing = view === "name-edit"; // from the grown-ups' hub, not the first launch
    return (
      <Screen view={view} background={backgroundId} calm={calm} reducedMotion={reducedMotion}>
        <NameView
          initialName={childName ?? ""} // the name already saved, to change it
          initialAudio={nameAudio ?? null} // the recording already saved, to replay, replace or delete it
          onSave={(name, audio) => void saveName(name, audio, editing ? "parent" : afterNameRef.current)} // save, then go on
          onSkip={() => (editing ? setView("parent") : void skipName(afterNameRef.current))} // first launch: go on without a name; editing: leave it as it was
          skipLabel={editing ? "Back" : "Skip for now"} // editing returns to the grown-ups unchanged
          onRemove={editing && childName ? () => void removeName() : undefined} // a grown-up can take the name off the device altogether
        />
      </Screen>
    );
  }

  if (view === "placement") {
    return (
      <Screen background={backgroundId} view="placement" calm={calm} reducedMotion={reducedMotion}>
        <PlacementView reducedMotion={reducedMotion} calmMode={calm} onFinish={finishPlacement} onSkip={skipPlacement} />
      </Screen>
    );
  }

  if (view === "sandbox") {
    // Free play gets no db and no session: nothing it does can be saved.
    return (
      <Screen view="sandbox" variant="grove" calm={calm} reducedMotion={reducedMotion}>
        <SandboxView reducedMotion={reducedMotion} calmMode={calm} onExit={goHome} />
      </Screen>
    );
  }

  if (view === "journal") {
    return (
      <Screen background={backgroundId} view="journal" calm={calm} reducedMotion={reducedMotion}>
        <Suspense fallback={null}>
          <JournalView story={story} onBack={goHome} reducedMotion={reducedMotion} calmMode={calm} />
        </Suspense>
      </Screen>
    );
  }

  if (view === "collection") {
    return (
      <Screen view="collection" background={backgroundId} calm={calm} reducedMotion={reducedMotion}>
        <MyJungleView
          owned={new Set([...owned, ...rewardIds])} // Wonderlings collected plus every reward saved (the same ids for characters)
          choices={choices} // the picks in effect
          onChoose={chooseReward} // save a pick, apply a theme
          onBack={goHome}
          reducedMotion={reducedMotion}
          calmMode={calm}
        />
      </Screen>
    );
  }

  if (view === "settings") {
    return (
      <Screen view="settings" variant="cliffs" calm={calm} reducedMotion={reducedMotion} grownUp>
        <SettingsView
          settings={settings}
          onChange={persistSettings}
          onBack={() => setView("parent")}
          soundAvailable={AUDIO_FEATURE_ENABLED}
          soundscapeAvailable={soundscapeOn()} // the Music and Sound effects rows, once the soundscape is on
          onPreview={previewSound} // hear a new level
          deviceReducesMotion={osReducedMotion}
        />
      </Screen>
    );
  }

  if (view === "parent") {
    return (
      <Screen view="parent" variant="cliffs" calm={calm} reducedMotion={reducedMotion} grownUp>
        <section data-testid="parent-hub" className="mx-auto flex max-w-3xl flex-col items-stretch gap-6">
          <h1 className="jg-plaque m-0 self-center px-8 py-2 text-3xl font-black">Grown-ups</h1>
          <HostSpeech icon={<GearIcon size={84} />} state="welcome" size={120} reducedMotion={reducedMotion} calm={calm} testid="parent-host">
            <p className="m-0 text-xl font-bold leading-snug">
              Hello! Here are little maths games to play together at home, your settings, and a way to
              back up progress.
            </p>
          </HostSpeech>
          <button
            type="button"
            data-testid="parent-open-settings"
            data-wiggle=""
            onClick={() => setView("settings")}
            className={`${jungleButton.primary} self-center`}
          >
            Settings
          </button>
          <button
            type="button"
            data-testid="parent-open-name"
            data-wiggle=""
            onClick={() => setView("name-edit")} // change, record or remove the child's name
            className={`${jungleButton.secondary} self-center`}
          >
            {childName ? "Change your child's name" : "Add your child's name"}
          </button>
          <CoPlayCards />
          <ParentArea onExport={handleExport} onRestoreFile={handleRestoreFile} onBack={goHome} story={story} mastered={masteredNow} pickReason={pick?.reason} />
        </section>
      </Screen>
    );
  }

  if (view === "activity") {
    const picked = choices.background !== undefined; // the child chose a background in My Jungle
    // The play screen stands in the child's chosen background when there is one, else in its place's own painting.
    const variant = picked ? undefined : (regionId && REGION_VARIANT[regionId]) || "journey";
    // A place in another land (the Coral Reef) stands on that land's painting instead of the jungle path.
    const awayLand = !picked && regionId && !REGION_VARIANT[regionId] ? openPlaceById(regionId)?.land.id : undefined;
    const awayBackdrop =
      awayLand && landMap(awayLand) ? <div aria-hidden="true" data-testid="land-backdrop" data-land={awayLand} className="absolute inset-0" style={{ backgroundImage: `url(${landMapUrl(awayLand)})`, backgroundSize: "cover", backgroundPosition: "center" }} /> : undefined;
    if (!activity) {
      const placeAnimal = regionId ? (REGIONS.find((r) => r.id === regionId)?.guide ?? openPlaceById(regionId)?.place.guide.sprite) : undefined; // the animal of the place the child tapped; no place known: no animal (no companion)
      return (
        <Screen background={backgroundId} view="activity-empty" variant={variant} backdrop={awayBackdrop} calm={calm} reducedMotion={reducedMotion}>
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6">
            <HostSpeech animal={placeAnimal ?? "beaker"} state="celebrate1" reducedMotion={reducedMotion} calm={calm} figure={SHOW_PLAY_GUIDES && placeAnimal !== undefined}>
              <output className="block text-xl font-bold leading-snug">
                Nothing to practise here right now. Come back later and there will be more to review!
              </output>
            </HostSpeech>
            <button type="button" data-wiggle="" onClick={goHome} className={jungleButton.primary}>
              Back to the map
            </button>
          </div>
        </Screen>
      );
    }
    return (
      <Screen background={backgroundId} view="activity" variant={variant} backdrop={awayBackdrop} calm={calm} reducedMotion={reducedMotion}>
        {/* The sound button sits in the top-right corner, beside the words; on a sideways phone it moves next to
            the Map button at the top of the words column, so the board on the right is never under it. */}
        <div className="absolute top-0 right-0 z-30 short:right-auto short:left-[8.5rem]">{soundButton}</div>
        <button
          type="button"
          data-testid="activity-back"
          data-wiggle=""
          onClick={goHome}
          // Floats in the top-left corner over the scene, so the board gets the whole height.
          className={`${jungleButton.secondary} absolute top-0 left-0 z-30`}
        >
          <span aria-hidden="true">← </span>Map
        </button>
        <LevelBanner ladder={sessionRef.current?.ladder() ?? null} /> {/* endless play past mastery: a calm cue, never a count */}
        <FriendshipMoment earned={celebration} owned={owned} reducedMotion={reducedMotion} calmMode={calm} />
        <OnRampOffer offer={onRamp} speak={AUDIO_FEATURE_ENABLED && settings.audio} onGo={(id) => void startRegion(id)} onStay={stay} />
        <ActivityPlayer
          key={activity.id}
          activity={activity}
          reducedMotion={reducedMotion}
          audioEnabled={AUDIO_FEATURE_ENABLED && settings.audio}
          calmMode={calm}
          skillMastery={activity.skills.length ? mastery[activity.skills[0]]?.pKnown : undefined}
          firstOfSession={served === 0}
          masteredBy={(firstTry) => {
            const pending = pendingRef.current;
            if (pending?.id === activity.id) return firstTry && pending.mastered;
            return sessionRef.current?.wouldMaster(firstTry) ?? false;
          }}
          onAnswered={handleAnswered}
          onComplete={handleComplete}
        />
      </Screen>
    );
  }

  if (view === "world") {
    return (
      // The World map stands on a calm sea, so the lands read as one continent.
      <Screen view="world" calm={calm} reducedMotion={reducedMotion} backdrop={<div aria-hidden="true" className="absolute inset-0" style={{ background: tint(OKABE_ITO.sky, 0.55) }} />}>
        <div className="absolute top-0 right-0 z-30">{soundButton}</div> {/* the sound button, top-right as on every map */}
        <WorldView
          story={story}
          mastery={mastery}
          currentLandId={currentLandId}
          onOpenLand={(id) => openLand(id, "world")} // travel to the tapped land
          audioEnabled={speechOn}
          calmMode={calm}
        />
      </Screen>
    );
  }

  if (view === "land") {
    return (
      // A land's page stands in front of its own painting: the land's painted map, which LandView draws edge to edge
      // (so the screen behind it is only a plain colour, sparing the GPU a picture no one sees), or else its biome
      // picture (muted while the land is being painted).
      <Screen
        view={`land-${currentLandId}`}
        calm={calm}
        reducedMotion={reducedMotion}
        backdrop={landMap(currentLandId) ? <div aria-hidden="true" className="absolute inset-0 bg-[#2f6f8f]" /> : <BiomePainting landId={currentLandId} muted={!landIsBuilt(currentLandId)} />}
      >
        <div className="absolute top-0 right-0 z-30">{soundButton}</div> {/* the sound button, top-right as on every map */}
        <LandView
          key={currentLandId}
          landId={currentLandId}
          story={story}
          mastery={mastery}
          onOpenWorld={() => setView("world")} // the globe
          onGo={(to) => openLand(to, "signpost")} // a signpost
          onStartArea={(placeId) => void startRegion(placeId)} // a playable area of a built land
          greet={greetLand}
          audioEnabled={speechOn}
          reducedMotion={reducedMotion}
          calmMode={calm}
        />
        {tripLayer} {/* the fade into this land */}
      </Screen>
    );
  }

  // view === "home": the journey map draws its own backdrop, so it can steer the parallax camera.
  return (
    <main className="relative">
      <div inert={beat !== null}>
      {/* The sound button in the map's top-right corner, clear of the title pill on the left. */}
      <div className="absolute top-2 right-3 z-30 short:top-1">{soundButton}</div>
      <WorldMapView
        mastery={mastery}
        onStartRegion={startRegion}
        onOpenCollection={() => void openCollection()} // My Jungle, with the rewards saved so far
        onOpenJournal={() => setView("journal")}
        onOpenSandbox={() => setView("sandbox")}
        onOpenSettings={() => setGateOpen(true)}
        bypassLocks={openAllAreas}
        reducedMotion={reducedMotion}
        calmMode={calm}
        returnTo={regionId}
        onOpenWorld={() => setView("world")} // the globe opens the World map
        onSignpost={(to) => openLand(to, "signpost")} // the Jungle's arrows lead to its neighbours
        audioEnabled={speechOn}
        greeting={personalise(MAP_GREETING, childName)} // "Tap a place to play, Mia!" (or without the name)
        buddy={buddy} // the Wonderling the child picked to keep them company, in the title
        suggested={pick?.placeId ?? null} // the suggested place glows on the map (never a lock)
      />
      </div>
      {tripLayer} {/* the fade into the Jungle when the child arrives from another land */}
      {beat && (
        <StoryMoment beat={beat} onDone={finishBeat} reducedMotion={reducedMotion} calmMode={calm} audioEnabled={AUDIO_FEATURE_ENABLED && settings.audio} />
      )}
    </main>
  );
}
