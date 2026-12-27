/**
 * The character director: which state a jungle animal is in, from what the child just did.
 *
 * A pure reducer (`directorReducer`) maps game events onto the spec's animation trigger system:
 *
 * | event                              | state        | ms   | spec line                              |
 * |------------------------------------|--------------|------|----------------------------------------|
 * | open (activity area opens)         | welcome      | 2000 | proximity trigger, welcome animation   |
 * | firstItem (first item of a session)| demonstrate  | 3000 | activity start, demonstration          |
 * | correct after a hint               | celebrate1   | 1500 | level 1, small celebration             |
 * | correct on the first try           | celebrate2   | 2500 | level 2, medium celebration            |
 * | mastered (a skill is mastered)     | celebrate3   | 3500 | level 3, big celebration with confetti |
 * | miss, first attempt                | encourage    | 2000 | gentle encouragement                   |
 * | miss, second attempt               | hint         | 3000 | helpful hint gesture                   |
 * | miss, third attempt or later       | support      | 4000 | extended support animation             |
 * | 30 s with no touch, while idle     | attention    | 2000 | timeout, attention-getting animation   |
 *
 * When a state's time is up the animal returns to idle (or plays the demonstration that was
 * waiting behind the welcome). Nothing here is ever shown as a number: the 30 s wait is internal
 * and no countdown appears anywhere.
 *
 * Reduced motion and calm mode do not change this mapping. The same states fire for the same
 * lengths, so the meaning reaches every child; the character shows each one as a still pose.
 */

import { useContext, useEffect, useReducer, useRef } from "react";
import { type Clock, ClockContext } from "./clock";
import { type CharacterState, STATE_DURATION_MS } from "./types";

/** No touch for this long while idle brings the attention state (spec: 30 seconds). */
export const ATTENTION_AFTER_MS = 30_000;

export type DirectorEvent =
  | { type: "open" }
  | { type: "firstItem" }
  | { type: "correct"; firstTry: boolean; afterHint: boolean }
  | { type: "mastered" }
  | { type: "miss"; n: number }
  | { type: "touch" }
  | { type: "idleTick" };

export interface DirectorState {
  state: CharacterState;
  /** Increments on every state entry, so the same state twice in a row replays. */
  pulse: number;
  /** When the current state began (clock ms). */
  since: number;
  /** When the current state ends; Infinity while idle. */
  until: number;
  /** A state queued behind the current one (the demonstration after the welcome). */
  next: CharacterState | null;
  lastTouchAt: number;
}

export interface DirectorOptions {
  attentionAfterMs?: number;
}

export function createDirectorState(now: number): DirectorState {
  return { state: "idle", pulse: 0, since: now, until: Number.POSITIVE_INFINITY, next: null, lastTouchAt: now };
}

function enter(s: DirectorState, state: CharacterState, now: number, next: CharacterState | null = null): DirectorState {
  const until = state === "idle" ? Number.POSITIVE_INFINITY : now + STATE_DURATION_MS[state];
  return { ...s, state, pulse: s.pulse + 1, since: now, until, next };
}

/** Celebrations rank by size; a smaller one never cuts a bigger one short. */
const CELEBRATION_RANK: Partial<Record<CharacterState, number>> = { celebrate1: 1, celebrate2: 2, celebrate3: 3 };

export function stateForEvent(event: DirectorEvent): CharacterState | null {
  switch (event.type) {
    case "open":
      return "welcome";
    case "firstItem":
      return "demonstrate";
    case "correct":
      return event.afterHint ? "celebrate1" : event.firstTry ? "celebrate2" : "celebrate1";
    case "mastered":
      return "celebrate3";
    case "miss":
      return event.n <= 1 ? "encourage" : event.n === 2 ? "hint" : "support";
    default:
      return null;
  }
}

export function directorReducer(
  s: DirectorState,
  event: DirectorEvent,
  now: number,
  options: DirectorOptions = {},
): DirectorState {
  const attentionAfter = options.attentionAfterMs ?? ATTENTION_AFTER_MS;
  // Every child action counts as a touch, and resets the 30 s attention wait.
  const touched = event.type === "idleTick" ? s : { ...s, lastTouchAt: now };

  if (event.type === "idleTick") {
    if (s.state !== "idle" && now >= s.until) {
      // The state's time is up: play what was queued, or rest. The new state starts at the
      // exact end of the old one, so timing does not drift with how often ticks arrive.
      if (s.next) return { ...enter(s, s.next, s.until), lastTouchAt: s.until };
      return { ...enter(s, "idle", s.until), lastTouchAt: Math.max(s.lastTouchAt, s.until) };
    }
    if (s.state === "idle" && now - s.lastTouchAt >= attentionAfter) {
      const at = s.lastTouchAt + attentionAfter;
      return { ...enter(s, "attention", at), lastTouchAt: at };
    }
    return s;
  }

  if (event.type === "touch") return touched;

  const target = stateForEvent(event);
  if (target === null) return touched;

  if (event.type === "firstItem" && s.state === "welcome" && now < s.until) {
    // The demonstration waits for the welcome to finish (spec: Welcome, then Demonstrate).
    return { ...touched, next: "demonstrate" };
  }

  const currentRank = CELEBRATION_RANK[s.state] ?? 0;
  const targetRank = CELEBRATION_RANK[target] ?? 0;
  if (now < s.until && currentRank > targetRank && targetRank > 0) return touched;

  return enter(touched, target, now);
}

export interface CharacterDirector {
  state: CharacterState;
  /** Pass to `<Character pulse>` so a repeated state replays. */
  pulse: number;
  signal(event: DirectorEvent): void;
}

export interface UseCharacterDirectorOptions extends DirectorOptions {
  /** Time source; defaults to the clock in context (the shared animation frame loop). */
  clock?: Clock;
}

/**
 * Touches closer together than this collapse into one: the attention wait is 30 s, so a finer
 * record changes nothing, and a drag would otherwise re-render the screen on every pointer move.
 */
const TOUCH_EVERY_MS = 250;

/**
 * React binding of {@link directorReducer}. `signal(event)` reports what the child did; the
 * returned `state` and `pulse` feed straight into `<Character>`.
 *
 * The director looks at the clock on every frame but dispatches only when something is due (a
 * state's time is up, or the attention wait has passed), so a queued state such as the
 * demonstration after the welcome follows on the very next frame and the `<Character>` never
 * shows a stray idle beat between them or has its next state cut short.
 */
export function useCharacterDirector(opts: UseCharacterDirectorOptions = {}): CharacterDirector {
  const contextClock = useContext(ClockContext);
  const clock = opts.clock ?? contextClock;
  const optionsRef = useRef<DirectorOptions>(opts);
  optionsRef.current = opts;

  const [s, dispatch] = useReducer(
    (prev: DirectorState, action: { event: DirectorEvent; now: number }) =>
      directorReducer(prev, action.event, action.now, optionsRef.current),
    clock,
    (c: Clock) => createDirectorState(c.now()),
  );
  const stateRef = useRef(s);
  stateRef.current = s;

  useEffect(
    () =>
      clock.subscribe((now) => {
        const cur = stateRef.current;
        const attentionAfter = optionsRef.current.attentionAfterMs ?? ATTENTION_AFTER_MS;
        const due = cur.state === "idle" ? now - cur.lastTouchAt >= attentionAfter : now >= cur.until;
        if (due) dispatch({ event: { type: "idleTick" }, now });
      }),
    [clock],
  );

  const lastTouch = useRef(Number.NEGATIVE_INFINITY);
  const send = (event: DirectorEvent) => {
    const now = clock.now();
    if (event.type === "touch") {
      if (now - lastTouch.current < TOUCH_EVERY_MS) return;
      lastTouch.current = now;
    }
    dispatch({ event, now });
  };
  const signalRef = useRef(send);
  signalRef.current = send;
  const stable = useRef((event: DirectorEvent) => signalRef.current(event));

  return { state: s.state, pulse: s.pulse, signal: stable.current };
}
