import { useCallback, useEffect, useRef, useState } from "react";
import { CELEBRATE_MS_CALM, NARRATION_RATE, SHOW_PLAY_GUIDES } from "../core/constants";
import type { Activity, CpaLevel } from "../core/types";
import type { Grade } from "./kernel";
import { getRenderer } from "./registry";
import { useActivityMachine } from "./useActivityMachine";
import { FeedbackBeat } from "./feedback/FeedbackBeat";
import { HintPanel } from "./feedback/HintPanel";
import { CorrectionPanel } from "./feedback/CorrectionPanel";
import { CalmBreath } from "./feedback/CalmBreath";
import { ConsequenceBanner, describeConsequence } from "./feedback/ConsequenceBanner";
import { selectHint } from "./hints";
import { effectiveLevel } from "./cpa";
import { correctionFor } from "../content/misconceptions";
import { narrationDurationMs, speakPrompt, speakText, stopSpeaking } from "../audio/narration";
import { PropIcon } from "../game/art";
import { Character, STATE_DURATION_MS, useCharacterDirector } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { StageHost } from "../game/environment/StageHost";
import { guideFor, MILESTONE, regionOf } from "../game/guides";
import { placeThemeFor } from "../game/placeThemes";
import { praiseFor, storyFor } from "../game/story";
import { CONCRETE_NOUN } from "../game/storyExtra";
import { openPlaceById } from "../story/lands";
import { useMediaQuery, useShortScreen } from "../game/viewport";
import { BoardFitContext } from "../game/boardFit"; // the box the board must fit (no scrolling)
import { FitToBox } from "./FitToBox";
import { PlayWords } from "./PlayWords"; // the task, hint and praise in their own row, never over the board
import { TAP_ME_LINE } from "./guideTalk"; // the guide's "tap me" offer
import { abstractHint, isSpatialActivity } from "../manipulatives/abstractSentence";
import "../game/jungle.css";

/** Silence left after a spoken praise line before the next activity swaps in. */
const PRAISE_BREATH_MS = 400;
/**
 * The celebration never holds longer than this, however long the praise clip: the old 8 s ceiling
 * stretched by the playback rate (about 11.4 s at 0.7x), so even a long praise line is heard to
 * the end; the excited human-reference praise clips run a few seconds when recorded.
 */
const PRAISE_HOLD_CAP_MS = 8000 / NARRATION_RATE;
/** Gap left after a correction finishes speaking before the hint speaks aloud. */
const CORRECTION_GAP_MS = 250;
/** Default fallback estimate when correction clip length is unavailable (device voice). */
const CORRECTION_EST_MS = 2200;

type Celebration = "celebrate1" | "celebrate2" | "celebrate3";

export interface ActivityPlayerProps {
  activity: Activity;
  reducedMotion: boolean;
  audioEnabled: boolean;
  /** Calm mode: every character changes pose without moving, and the board throws no confetti. */
  calmMode: boolean;
  /**
   * P(known) for this activity's primary skill, from the live mastery model. Feeds
   * the CPA progression policy (a confident learner is shown a more abstract
   * presentation); `undefined` leaves the authored level untouched.
   */
  skillMastery?: number;
  /**
   * The first item of a session: after the welcome the guide demonstrates how to play (the spec's
   * "Activity Start: demonstration animation, 3 seconds").
   */
  firstOfSession?: boolean;
  /**
   * Whether a correct answer now would master a skill (given whether it was a first try). A
   * mastered skill gets the big celebration: confetti and Journey the Butterfly. Read-only: the
   * mastery model itself is updated by the session after the beat, exactly as before.
   */
  masteredBy?: (firstTry: boolean) => boolean;
  /**
   * Called once the child answers correctly, with the winning grade and whether
   * it was a first-try success. `firstTry` is the real mastery signal: a correct
   * answer that followed one or more misses is a slip, so the mastery engine must
   * treat it as not-yet-known rather than a clean success.
   *
   * It fires only after the celebration **beat** (the machine holds `celebrating`
   * for the guide's celebration length before `advancing`), so the feedback is seen
   * before the next activity swaps in: the fix for the "flashcard feel" bug.
   */
  /** Optional brief skippable consequence beat duration (ms) before praise or hint. */
  consequenceBeatMs?: number;
  /** Fired as the celebration opens, so the answer is recorded even if the child leaves mid-beat. */
  onAnswered?: (grade: Grade, firstTry: boolean) => void;
  onComplete: (grade: Grade, firstTry: boolean) => void;
}

/** The guide's celebration for a correct answer (the spec's levels 1 to 3). */
export function celebrationState(firstTry: boolean, mastered: boolean): Celebration {
  if (firstTry && mastered) return "celebrate3";
  return firstTry ? "celebrate2" : "celebrate1";
}

/**
 * Boards that need the screen's whole width (ten pearls to a string, the bar model's long rooms, two ten-frames side by side): on a sideways phone their words sit in
 * the top band beside the Map and sound buttons rather than in a column beside the board.
 */
const WIDE_BOARDS: ReadonlySet<Activity["type"]> = new Set<Activity["type"]>(["number_path", "bar_model", "add_three", "balance_equation"]);

/** Boards laid out as plain HTML and answered by taps only: `FitToBox` may shrink these to their box. */
const TAP_BOARDS: ReadonlySet<Activity["type"]> = new Set<Activity["type"]>(["compare_quantity", "fact_recall", "quick_look"]);

/**
 * Mounts the registered renderer for `activity` and drives it through the activity lifecycle via
 * `useActivityMachine` (grading, sound effects, the celebration timer and the single `onComplete` call).
 *
 * This component owns the jungle around the board: the region's guide asking for the favour in a
 * speech bubble, Echo's read-again control, Newton's hints, Zen's breath, Journey's milestone
 * flight, the region's scenery, and the character director that turns the lifecycle into the
 * spec's animation states:
 *
 *   open -> welcome (2 s); first item of a session -> demonstrate (3 s) after the welcome;
 *   correct after a hint -> celebrate1 (1.5 s); first try -> celebrate2 (2.5 s);
 *   a mastered skill -> celebrate3 (3.5 s, confetti, Journey); miss 1 -> encourage (2 s);
 *   miss 2 -> hint (3 s); miss 3 and on -> support (4 s, Zen); 30 s with no touch -> attention (2 s).
 *
 * The celebration beat holds for exactly the celebration state's length before advancing.
 * Feedback is colour **and** icon and words, never a buzzer (spec §11); a miss never auto-solves
 * (spec §8).
 */
export function ActivityPlayer({
  activity,
  reducedMotion,
  audioEnabled,
  calmMode,
  skillMastery,
  firstOfSession = false,
  masteredBy,
  consequenceBeatMs,
  onAnswered,
  onComplete,
}: ActivityPlayerProps) {
  const [speaking, setSpeaking] = useState(false);
  const [forcedConcrete, setForcedConcrete] = useState(false);
  const [forcedConcreteAtMiss, setForcedConcreteAtMiss] = useState<number | null>(null);
  const motion = !usePoseOnly(reducedMotion, calmMode);
  const narrow = useMediaQuery("(max-width: 639px)"); // a phone held upright
  const short = useShortScreen(); // a phone held sideways
  const compact = narrow || short; // the words row tightens on a phone
  const wideBoard = WIDE_BOARDS.has(activity.type); // on a sideways phone its words go above it, not beside it

  const region = regionOf(activity);
  const guide = guideFor(activity);
  const placeTheme = placeThemeFor(activity);
  const inJungle = activity.place === undefined || openPlaceById(activity.place)?.land.id === "jungle";
  // Every animal hosts, speaks hints, and cheers in its own voice (no Newton hijack inside other places).
  const hintVoice = guide;
  // Suppress StageHost only when the active animal itself IS the hopping piece on the board.
  const guideIsBoardPiece = SHOW_PLAY_GUIDES && ((activity.type === "number_path" && guide === "inky") || (activity.type === "number_line_jump" && (activity.unit ?? "ones") === "ones" && (guide === "rhythm" || guide === "beaker" || guide === "shelly" || guide === "otto")));
  const showStageHost = SHOW_PLAY_GUIDES && !guideIsBoardPiece;
  const speakLine = useCallback((text: string) => { void speakText(text, hintVoice); }, [hintVoice]);
  const speak = audioEnabled ? speakLine : undefined;
  const masteredByRef = useRef(masteredBy);
  masteredByRef.current = masteredBy;
  const celebrationFor = useCallback((firstTry: boolean) => celebrationState(firstTry, firstTry && (masteredByRef.current?.(true) ?? false)), []);

  // The CPA level on screen, for the words spoken (set below, once it is known this render).
  const levelRef = useRef<CpaLevel>(activity.cpa);
  // Spoken praise is heard in full: the celebration beat stays up for the praise
  // clip's length (plus a breath) when the sprite knows it. Unknown length (the
  // on-device voice fallback) leaves the normal beat.
  const beatHoldMs = useCallback(
    (firstTry: boolean) => {
      if (!audioEnabled) return 0;
      const clipMs = narrationDurationMs(praiseFor(activity, firstTry, levelRef.current), guide);
      return clipMs === null ? 0 : Math.min(clipMs + PRAISE_BREATH_MS, PRAISE_HOLD_CAP_MS);
    },
    [activity, audioEnabled, guide],
  );
  // The beat lasts the guide's celebration; with motion off there is no animation to wait for, so
  // it is the short calm beat.
  const beatMs = useCallback(
    (firstTry: boolean) => (motion ? STATE_DURATION_MS[celebrationFor(firstTry)] : CELEBRATE_MS_CALM),
    [celebrationFor, motion],
  );
  // A mastered skill's win (the big celebration) plays the land's celebration cue in place of the correct-answer sound.
  const winSound = useCallback((firstTry: boolean) => (celebrationFor(firstTry) === "celebrate3" ? "celebrate" : "correct") as "correct" | "celebrate", [celebrationFor]);
  const machine = useActivityMachine({ activity, audioEnabled, reducedMotion, calmMode, beatHoldMs, beatMs, winSound, consequenceBeatMs, onAnswered, onComplete });
  const Renderer = getRenderer(activity.type);
  const { phase } = machine;

  // ---- the character director: lifecycle -> the spec's animation states ----
  const director = useCharacterDirector();
  const { signal } = director;
  // The guide waves hello once per session, not again on every item.
  const firstRef = useRef(firstOfSession);
  useEffect(() => {
    if (firstRef.current) {
      signal({ type: "open" });
      signal({ type: "firstItem" });
    }
  }, [signal]);

  // A new item (the first one too): keyboard focus moves to its question, so a screen reader reads
  // it and the next Tab starts on this item's board instead of the top of the page.
  const askRef = useRef<HTMLParagraphElement>(null);
  const boardRef = useRef<HTMLDivElement>(null); // the fit box the board scales into
  useEffect(() => {
    askRef.current?.focus({ preventScroll: true });
  }, []);

  const missesSignalled = useRef(0);
  useEffect(() => {
    if (phase.name !== "hinting" || phase.missCount <= missesSignalled.current) return;
    missesSignalled.current = phase.missCount;
    signal({ type: "miss", n: phase.missCount });
  }, [phase, signal]);

  const [won, setWon] = useState<Celebration | null>(null);
  const celebratingFirstTry = phase.name === "celebrating" ? phase.firstTry : null;
  useEffect(() => {
    if (celebratingFirstTry === null) return;
    const level = celebrationFor(celebratingFirstTry);
    setWon(level);
    if (level === "celebrate3") signal({ type: "mastered" });
    else signal({ type: "correct", firstTry: celebratingFirstTry, afterHint: !celebratingFirstTry });
  }, [celebratingFirstTry, celebrationFor, signal]);

  const [quietKey, setQuietKey] = useState(0); // bumps on every touch: the guide's quiet clock restarts
  const touch = useCallback(() => {
    signal({ type: "touch" }); // the director's own idle timer
    setQuietKey((n) => n + 1); // and the guide corner's
  }, [signal]);

  // Misses on this item drive both the CPA fallback and the hint rung. The
  // celebrating/advancing phases carry no miss count, so the peak is held for the
  // item: a child who dropped from abstract to pictorial celebrates on the board
  // they solved it on, instead of the tier snapping back mid-beat. (App keys this
  // component on the activity id, so the peak resets per item.)
  const phaseMisses =
    phase.name === "awaitingAttempt" || phase.name === "hinting" || phase.name === "diagnosing" ? phase.missCount : 0;
  const [peakMisses, setPeakMisses] = useState(0);
  if (phaseMisses > peakMisses) setPeakMisses(phaseMisses);
  const missCount = Math.max(phaseMisses, peakMisses);

  // A miss gives the board a small "not yet" nudge (motion-gated by CSS), so the
  // child sees the response where their eyes already are.
  const missSeen = useRef(0);
  const [nudging, setNudging] = useState(false);
  const liveMisses = phase.name === "hinting" ? phase.missCount : 0;
  useEffect(() => {
    if (liveMisses <= missSeen.current) return;
    missSeen.current = liveMisses;
    setNudging(true);
    const id = setTimeout(() => setNudging(false), 450);
    return () => clearTimeout(id);
  }, [liveMisses]);

  // Say the process praise as the celebration beat opens (the text is on screen too).
  useEffect(() => {
    if (audioEnabled && celebratingFirstTry !== null) void speakText(praiseFor(activity, celebratingFirstTry, levelRef.current), guide);
  }, [activity, audioEnabled, celebratingFirstTry, guide]);

  // Narrate prompt on mount/load.
  useEffect(() => {
    if (audioEnabled) {
      speakPrompt(activity, levelRef.current, guide);
      setSpeaking(true);
      const sayMs = narrationDurationMs(storyFor(activity, levelRef.current).ask, guide) ?? 3000; // the prompt's real length at the current speed, or 3 s for the device voice
      const timer = setTimeout(() => setSpeaking(false), sayMs); // the highlight lasts as long as the line
      return () => {
        clearTimeout(timer);
        stopSpeaking();
      };
    }
  }, [activity, audioEnabled, guide]);

  // Tapping the guide says the task again, in the guide's own voice (its clip is already in the sprite).
  const sayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (sayTimerRef.current !== null) clearTimeout(sayTimerRef.current);
  }, []);
  const sayAskAgain = useCallback(() => {
    if (!audioEnabled) return; // sound off: the bubble alone carries it
    speakPrompt(activity, levelRef.current, guide);
    setSpeaking(true);
    const sayMs = narrationDurationMs(storyFor(activity, levelRef.current).ask, guide) ?? 3000;
    if (sayTimerRef.current !== null) clearTimeout(sayTimerRef.current);
    sayTimerRef.current = setTimeout(() => setSpeaking(false), sayMs);
  }, [activity, audioEnabled, guide]);
  // The guide's offer to explain again, said in its voice.
  const sayNudge = useCallback(() => {
    if (audioEnabled) void speakText(TAP_ME_LINE, guide);
  }, [audioEnabled, guide]);

  // Sequence CorrectionPanel -> HintPanel speech so neither is muted nor concatenated.
  const [hintSerial, setHintSerial] = useState(0);
  useEffect(() => {
    if (phase.name === "hinting") setHintSerial((n) => n + 1);
  }, [phase]);
  const rawTag = phase.name === "hinting" ? phase.misconceptionTag : undefined;
  const rawMiss = phase.name === "hinting" ? phase.missCount : 0;
  const tagSeen = useRef<{ miss: number; tag: string | undefined; before: string | undefined }>({ miss: 0, tag: undefined, before: undefined });
  if (rawMiss > tagSeen.current.miss) tagSeen.current = { miss: rawMiss, tag: rawTag, before: tagSeen.current.tag };
  const repeatedTag = rawTag !== undefined && tagSeen.current.before === rawTag;
  const rawCorrection = phase.name === "hinting" && !repeatedTag ? correctionFor(rawTag) : undefined;
  const [hintReadySerial, setHintReadySerial] = useState<number | null>(null);
  const hintSpeakReady = !rawCorrection || !audioEnabled || hintReadySerial === hintSerial;
  useEffect(() => {
    if (phase.name !== "hinting" || !rawCorrection || !audioEnabled) return;
    const waitMs = (narrationDurationMs(rawCorrection.speech, hintVoice) ?? CORRECTION_EST_MS) + CORRECTION_GAP_MS;
    const serial = hintSerial;
    const id = setTimeout(() => setHintReadySerial(serial), waitMs);
    return () => clearTimeout(id);
  }, [phase.name, hintSerial, rawCorrection, audioEnabled, hintVoice]);

  if (!Renderer) {
    // Safe fallback for an unregistered activity type (spec §17).
    return (
      <div role="alert" data-testid="renderer-missing">
        This activity isn’t ready yet.
      </div>
    );
  }

  // Through the celebration the board stays up and celebrates (same mounted
  // renderer, so what the child built stays on screen), but it is inert: the child
  // cannot re-answer mid-beat, and the reducer ignores a COMMIT there anyway.
  const celebrating = phase.name === "celebrating" || phase.name === "advancing";
  const bigCelebration = celebrating && won === "celebrate3";

  // Effective presentation level: authored start, nudged by mastery, dropped toward
  // concrete on repeated misses, diagnosed drop-to-concrete hint, or on demand.
  const cpaLevel = effectiveLevel({
    authored: activity.cpa,
    skillMastery,
    missCount,
    forcedConcrete,
    cpaHint: rawCorrection?.cpaHint,
  });
  levelRef.current = cpaLevel;
  // The ask follows what is on screen: story pieces, plain marks, or the sentence.
  const story = storyFor(activity, cpaLevel);

  // Graduated hint + misconception correction for the current rung (hinting only).
  // On the abstract pad there is no board, so the rung is re-said about the sentence
  // and the board-specific correction ("recount your hops") is held back.
  const onPad = cpaLevel === "abstract" && isSpatialActivity(activity);
  const rung = phase.name === "hinting" ? selectHint(activity, phase.step) : null;
  const hint = rung !== null && onPad ? abstractHint(activity, rung) : rung;
  // Dropping onto an empty base-ten board right after an abstract miss must not show stale "recount the singles" copy.
  const staleBaseTenCorrection = activity.type === "base_ten_compose" && forcedConcreteAtMiss === rawMiss;
  const correction = !onPad && !staleBaseTenCorrection ? rawCorrection : undefined;
  const hintMisses = phase.name === "hinting" ? phase.missCount : 0;
  const concreteProp = storyFor(activity).prop;
  const consequenceNode =
    phase.name === "consequence" && machine.lastAnswer !== null ? (
      <ConsequenceBanner
        message={describeConsequence(activity, machine.lastAnswer, phase.grade)}
        correct={phase.grade.correct}
        motion={motion}
        onSkip={machine.skipConsequence}
      />
    ) : null;

  // Support bubble after a miss: correction + sequenced hint + calm breath after 3rd miss + drop-to-concrete offer.
  const hintNode =
    phase.name === "hinting" ? (
      <>
        {correction && (
          <CorrectionPanel
            correction={correction}
            audioEnabled={audioEnabled}
            onSpeak={speak}
            onReplay={speak ? () => speak(correction.speech) : undefined}
          />
        )}
        {hint && (
          <HintPanel
            key={hintSerial}
            hint={hint}
            audioEnabled={audioEnabled}
            onSpeak={hintSpeakReady ? speak : undefined}
            onReplay={speak ? () => speak(hint.speech) : undefined}
          />
        )}
        {hintMisses >= 3 && (
          <CalmBreath
            misses={hintMisses}
            motion={motion}
            reducedMotion={reducedMotion}
            calm={calmMode}
            audioEnabled={audioEnabled}
            guide={guide}
            inJungle={inJungle}
            onSpeak={hintSpeakReady ? speak : undefined}
          />
        )}
        {cpaLevel !== "concrete" && (isSpatialActivity(activity) || activity.type === "fact_recall") && (
          <button
            type="button"
            data-testid="drop-to-concrete"
            onClick={() => { setForcedConcrete(true); setForcedConcreteAtMiss(rawMiss); }}
            className="flex min-h-14 cursor-pointer items-center gap-2 self-start rounded-2xl border-[3px] border-jg-ink bg-jg-mint px-4 py-2 font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-150 hover:scale-105 active:translate-y-1"
          >
            <PropIcon skin={concreteProp} size={26} figures={SHOW_PLAY_GUIDES} />
            Show me with {CONCRETE_NOUN[concreteProp]}
          </button>
        )}
      </>
    ) : null;

  const praiseCard =
    phase.name === "celebrating" ? (
      <FeedbackBeat
        grade={phase.grade}
        firstTry={phase.firstTry}
        praise={praiseFor(activity, phase.firstTry, cpaLevel)}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        onContinue={machine.skipBeat}
        compact={compact}
      />
    ) : null;

  return (
    <section
      aria-label="activity"
      data-cpa={activity.cpa}
      data-cpa-level={cpaLevel}
      data-region={region}
      data-guide={guide}
      data-guide-state={director.state}
      data-activity-type={activity.type}
      // The whole activity is one screen tall and never scrolls. The words take their own row (a column on a
      // sideways phone) and the board takes the room that is left, so nothing ever sits on top of the board.
      className={`relative flex h-full min-h-0 flex-col ${wideBoard ? "" : "short:flex-row short:gap-3"}`}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
    >
      {/* The words: under the Map and sound buttons on an upright phone, between them on a tablet, in a
          column below the Map button on a sideways phone (a board that needs the whole width, like the pearl
          path's strings of ten, keeps the words in the top band beside the two buttons instead). */}
      <div
        data-testid="words-column"
        className={`relative z-20 flex shrink-0 flex-col pt-16 sm:min-h-16 sm:pl-40 sm:pr-20 sm:pt-0 ${
          wideBoard
            ? "short:min-h-14 short:pl-[12.25rem] short:pr-0 short:pt-0 short:[&_[data-testid=story-ask]]:py-0.5 short:[&_[data-testid=story-ask]]:text-[13px] short:[&_[data-testid=story-ask]]:leading-tight"
            : "short:w-[clamp(12rem,38vw,19rem)] short:min-h-0 short:overflow-y-auto short:pl-0 short:pr-0 short:pt-16 short:[&_[data-testid=story-ask]]:text-sm"
        }`}
      >
        <PlayWords
          ask={story.ask}
          askRef={askRef}
          speaking={speaking}
          onSayAsk={sayAskAgain}
          onSayNudge={sayNudge}
          hint={hintNode ?? consequenceNode}
          praise={praiseCard}
          quietKey={quietKey}
          awaiting={phase.name === "awaitingAttempt" || phase.name === "hinting"}
          compact={compact}
          motion={motion}
          guide={guide}
          hintGuide={hintVoice}
          guideState={director.state}
          pulse={director.pulse}
          reducedMotion={reducedMotion}
          calm={calmMode}
        />
      </div>

      {/* The board and its live grounded host share a clean non-overlapping flex row. */}
      <div
        className={`relative flex min-h-0 min-w-0 flex-1 items-stretch gap-2 pt-2 ${
          wideBoard ? "short:pt-0" : "short:pt-1"
        }`}
      >
        {showStageHost && placeTheme.hostSide === "left" && (
          <div className="relative z-10 flex shrink-0 items-end pb-2">
            <StageHost
              animal={guide}
              state={director.state}
              pulse={director.pulse}
              speaking={speaking}
              calm={calmMode}
              reducedMotion={reducedMotion}
              side="left"
              onTap={sayAskAgain}
            />
          </div>
        )}
        <BoardFitContext.Provider value={boardRef}>
          <div
            ref={boardRef}
            data-testid="board"
            data-celebrating={celebrating ? "true" : undefined}
            inert={celebrating}
            // No frame and no glow: the pieces sit straight on the place's stage in the scene.
            className={`relative min-h-0 min-w-0 flex-1 ${nudging ? "board-nudge" : ""}`}
          >
            <FitToBox enabled={TAP_BOARDS.has(activity.type) || cpaLevel === "abstract"}>
              <Renderer
                activity={activity}
                reducedMotion={reducedMotion}
                calmMode={calmMode}
                celebrating={celebrating}
                bigCelebration={bigCelebration}
                demonstrating={director.state === "demonstrate"}
                onAnswer={machine.commit}
                onUntouchedDone={machine.requestHint}
                onSceneEvent={touch}
                cpaLevel={cpaLevel}
                hintHighlight={hint?.highlight}
              />
            </FitToBox>
          </div>
        </BoardFitContext.Provider>
        {showStageHost && placeTheme.hostSide === "right" && (
          <div className="relative z-10 flex shrink-0 items-end pb-2">
            <StageHost
              animal={guide}
              state={director.state}
              pulse={director.pulse}
              speaking={speaking}
              calm={calmMode}
              reducedMotion={reducedMotion}
              side="right"
              onTap={sayAskAgain}
            />
          </div>
        )}

        {/* A mastered skill in any land: Journey the Butterfly flies in to celebrate growth. */}
        {SHOW_PLAY_GUIDES && phase.name === "celebrating" && won === "celebrate3" && (
          <div aria-hidden="true" data-testid="journey" data-animal={MILESTONE} className="pointer-events-none absolute right-[4%] top-0 z-30">
            <div className={motion ? "journey-flight" : undefined}>
              <Character animal={MILESTONE} state="celebrate3" size={120} reducedMotion={reducedMotion} calm={calmMode} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
