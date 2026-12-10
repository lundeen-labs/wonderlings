import { useCallback, useEffect, useReducer, useRef } from "react";
import { CELEBRATE_MS, CELEBRATE_MS_CALM } from "../core/constants";
import type { Activity } from "../core/types";
import { playSfx } from "../audio/sound";
import { gradeAnswer, type Answer, type Grade } from "./kernel";
import { initialPhase, reduceActivity, type ActivityPhase } from "./lifecycle";

/**
 * The React hook that owns the gap between an attempt and the advance.
 *
 * Why this exists: today `ActivityPlayer` calls `onComplete` synchronously on a
 * correct answer, so the next activity swaps in the same render tick — no
 * feedback beat ever renders ("flashcard feel"). This hook wraps the pure
 * `reduceActivity` machine and adds the two things a pure reducer cannot own: a
 * real-time **celebration timer** (so `celebrating` is held long enough to be
 * seen before `advancing`) and the **side effects** (the answer's sound effect, the single
 * `onComplete` call). The reducer stays the single source of truth for phase
 * transitions and for the `firstTry` derivation — this hook never recomputes it.
 */
export interface ActivityMachine {
  phase: ActivityPhase;
  /** Grade via `gradeAnswer`, dispatch COMMIT, play the try-again sound on a miss (a win sounds as its beat opens). */
  commit(answer: Answer): void;
  /** Dispatch HINT_REQUESTED (open the hint ladder without a miss). */
  requestHint(): void;
  /** Dispatch BEAT_DONE early — tap-to-continue cuts the celebration short. */
  skipBeat(): void;
  /** Dispatch RETRY — dismiss the hint and return to the manipulative. */
  retry(): void;
  /** Dispatch PROMPT_DONE — exposed for the caller; also auto-fired on mount. */
  promptDone(): void;
}

export function useActivityMachine(args: {
  activity: Activity;
  audioEnabled: boolean;
  reducedMotion: boolean;
  calmMode: boolean;
  /**
   * Extra time the celebration beat must last so spoken praise is heard in full
   * (milliseconds, given whether the win was first-try). The beat holds for the
   * longer of this and its normal duration; omitted means the normal duration.
   */
  beatHoldMs?: (firstTry: boolean) => number;
  /**
   * How long the celebration beat lasts (milliseconds, given whether the win was first-try): the
   * guide's celebration state length (1.5 s after a hint, 2.5 s on a first try, 3.5 s for a
   * mastered skill). Omitted, the beat uses CELEBRATE_MS (CELEBRATE_MS_CALM under reduced motion
   * or calm mode).
   */
  beatMs?: (firstTry: boolean) => number;
  /**
   * The sound a win makes (given whether it was a first try): the correct-answer sound, or for a mastered
   * skill the land's celebration cue instead of it (never both: docs/plans/specs/audio-music-sfx.md, critique
   * H3). Omitted, every win plays the correct-answer sound.
   */
  winSound?: (firstTry: boolean) => "correct" | "celebrate";
  /** Called once as the celebration opens, so the answer is saved even if the child leaves mid-beat. */
  onAnswered?: (grade: Grade, firstTry: boolean) => void;
  onComplete: (grade: Grade, firstTry: boolean) => void;
}): ActivityMachine {
  const { activity, audioEnabled, reducedMotion, calmMode, beatHoldMs, beatMs: beatLength, winSound, onAnswered, onComplete } = args;

  const [phase, dispatch] = useReducer(reduceActivity, undefined, initialPhase);

  // Keep the latest onComplete without re-arming effects when the caller passes
  // a fresh closure each render — onComplete must fire exactly once per advance.
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onAnsweredRef = useRef(onAnswered);
  onAnsweredRef.current = onAnswered;
  const beatHoldRef = useRef(beatHoldMs);
  beatHoldRef.current = beatHoldMs;
  const beatLengthRef = useRef(beatLength);
  beatLengthRef.current = beatLength;
  const winSoundRef = useRef(winSound);
  winSoundRef.current = winSound;
  const audioRef = useRef(audioEnabled);
  audioRef.current = audioEnabled;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Auto-advance presenting -> awaitingAttempt on mount. The renderer stays
  // interactive throughout; this just clears the prompt-setup state so the child
  // can commit immediately (prompt narration is owned by ActivityPlayer, A3).
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new `activity` is the trigger
  useEffect(() => {
    dispatch({ type: "PROMPT_DONE" });
  }, [activity]);

  // The celebration timer — the crux. When (and only when) the phase becomes
  // `celebrating`, hold for the beat duration, then dispatch BEAT_DONE. Cleanup
  // clears the timer on unmount or any phase change, so it can neither leak nor
  // double-fire (skipBeat dispatches BEAT_DONE itself, which changes the phase
  // away from `celebrating` and tears this timer down).
  // biome-ignore lint/correctness/useExhaustiveDependencies: grade/firstTry are fixed while celebrating; keying on them could re-arm the beat
  useEffect(() => {
    if (phase.name !== "celebrating") return;
    // The win's sound, as the beat opens (before the praise asks to speak, so the praise waits for its first notes).
    if (audioRef.current) playSfx(winSoundRef.current?.(phase.firstTry) ?? "correct");
    onAnsweredRef.current?.(phase.grade, phase.firstTry);
    // Every win moves on by itself once the praise has been heard (Tyler, 2026-11-05: "They don't need to press
    // next"), keyboard included; "Keep going" still ends the beat early, and the praise is spoken as well as shown.
    const baseMs =
      beatLengthRef.current?.(phase.firstTry) ?? (reducedMotion || calmMode ? CELEBRATE_MS_CALM : CELEBRATE_MS);
    const beatMs = Math.max(baseMs, beatHoldRef.current?.(phase.firstTry) ?? 0);
    const id = setTimeout(() => dispatch({ type: "BEAT_DONE" }), beatMs);
    return () => clearTimeout(id);
    // `phase.firstTry` is fixed for the lifetime of a `celebrating` phase, so the
    // effect needs no dependency on it.
  }, [phase.name, reducedMotion, calmMode]);

  // The ONE place onComplete is called: on entering `advancing`. Keyed on the
  // phase name so a re-render in `advancing` (e.g. a parent re-render) cannot
  // call it twice. `grade`/`firstTry` come straight off the reducer's phase.
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the phase name so onComplete fires exactly once per advance
  useEffect(() => {
    if (phase.name !== "advancing") return;
    onCompleteRef.current(phase.grade, phase.firstTry);
    // Intentionally keyed only on the phase name — `phase.grade`/`firstTry` are
    // stable for the lifetime of this `advancing` phase.
  }, [phase.name]);

  const commit = useCallback(
    (answer: Answer) => {
      const grade = gradeAnswer(activity, answer);
      const settled = phaseRef.current.name === "celebrating" || phaseRef.current.name === "advancing"; // the reducer ignores it
      dispatch({ type: "COMMIT", grade });
      // A miss sounds a soft, rising "hmm?" (never a buzzer) as the hints open; a win sounds as its beat opens.
      if (audioEnabled && !grade.correct && !settled) playSfx("tryAgain");
    },
    [activity, audioEnabled],
  );

  const requestHint = useCallback(() => dispatch({ type: "HINT_REQUESTED" }), []);
  const skipBeat = useCallback(() => dispatch({ type: "BEAT_DONE" }), []);
  const retry = useCallback(() => dispatch({ type: "RETRY" }), []);
  const promptDone = useCallback(() => dispatch({ type: "PROMPT_DONE" }), []);

  return { phase, commit, requestHint, skipBeat, retry, promptDone };
}
