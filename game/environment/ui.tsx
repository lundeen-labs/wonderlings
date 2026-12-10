/**
 * The jungle screens' shared pieces: a host animal with a speech bubble, the sparkle-filling
 * progress bar, the padlock, heart, book, blocks, gear and star icons, the button styles and the tap wiggle. The look
 * and motion follow Tyler's age-band animation preferences (soft pop-ups, softly pulsing buttons,
 * wiggle on tap, sparkles, progress bars filling with sparkles); every animation lives in
 * `src/index.css` under "Jungle world", where reduced motion and calm mode stop it.
 */

import { type ReactNode, useEffect } from "react";
import { Character, type CharacterState } from "../characters";
import type { AnimalId } from "../characters/types";
import { PALETTE } from "../palette";

const base =
  "jg-btn inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-full border-[3px] border-jg-ink px-6 text-xl font-black text-jg-ink no-underline";

/** Button looks: a golden primary that softly pulses, a white secondary, and a mint quiet one. */
export const jungleButton = {
  primary: `${base} jg-pulse bg-jg-golden`,
  secondary: `${base} bg-white`,
  quiet: `${base} bg-jg-mint`,
} as const;

/**
 * Wiggle on tap: any element marked `data-wiggle` gives a little shake when pressed. One listener
 * on the document serves the whole app; the CSS animation is stopped by reduced motion and calm mode.
 */
export function useTapWiggle(): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onDown = (event: Event) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-wiggle]") : null;
      if (!target) return;
      target.classList.remove("jg-wiggling");
      // Reading the width restarts the animation when the same button is pressed again.
      void target.offsetWidth;
      target.classList.add("jg-wiggling");
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.animationName === "jg-wiggle" && event.target instanceof Element) event.target.classList.remove("jg-wiggling");
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("animationend", onEnd);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("animationend", onEnd);
    };
  }, []);
}

export interface HostSpeechProps {
  /** The place's own animal; leave it out on a screen that is no animal's place (an icon stands there instead). */
  animal?: AnimalId;
  /** What stands beside the bubble when there is no animal (a neutral icon). */
  icon?: ReactNode;
  state: CharacterState;
  /** Replays the state (and pops the bubble again) when it changes. */
  pulse?: number;
  size?: number;
  reducedMotion?: boolean;
  calm?: boolean;
  children: ReactNode;
  testid?: string;
  /** Pops the bubble again when it changes (defaults to `pulse`). */
  bubbleKey?: number | string;
  /** false: the bubble alone, with no animal drawn beside it (the play screen while SHOW_PLAY_GUIDES is off). */
  figure?: boolean;
}

/**
 * A host animal (or, on a screen that is no animal's place, a neutral icon) beside a speech bubble that
 * pops in. The words carry the meaning; the animal or icon is decorative.
 */
export function HostSpeech({ animal, icon, state, pulse = 0, size = 112, reducedMotion, calm, children, testid = "host", bubbleKey, figure = true }: HostSpeechProps) {
  const drawn = figure && animal !== undefined; // the animal is drawn only where figures are shown
  return (
    <div className="flex items-end gap-3" data-testid={testid} data-animal={drawn ? animal : undefined} data-state={state}>
      {(drawn || icon !== undefined) && (
        <div aria-hidden="true" className="flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
          {drawn ? <Character animal={animal} state={state} pulse={pulse} size={size} reducedMotion={reducedMotion} calm={calm} /> : icon}
        </div>
      )}
      <div
        key={bubbleKey ?? pulse}
        className="jg-pop jg-speech relative mb-3 min-w-0 flex-1 rounded-[28px] border-[3px] border-jg-ink bg-white px-5 py-4 text-jg-ink"
      >
        {children}
      </div>
    </div>
  );
}

/** A padlock: the shape says "locked", so it never relies on colour. */
export function LockIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24">
      <path d="M 7,11 V 8 a 5,5 0 0 1 10,0 v 3" fill="none" stroke={PALETTE.ink} strokeWidth={2.6} strokeLinecap="round" />
      <rect x={4.5} y={10.5} width={15} height={11} rx={3} fill={PALETTE.golden} stroke={PALETTE.ink} strokeWidth={2.2} />
      <circle cx={12} cy={15.2} r={1.7} fill={PALETTE.ink} />
      <path d="M 12,16 V 18.4" stroke={PALETTE.ink} strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

/** A heart, filled or only outlined: the fill and the dashed outline (not the colour) say whether it is earned. */
export function HeartIcon({ filled, size = 24 }: { filled: boolean; size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-filled={filled ? "true" : "false"}>
      <path
        d="M 12,20.5 C 6,16.2 2.8,12.8 2.8,9 A 4.6,4.6 0 0 1 12,6.6 A 4.6,4.6 0 0 1 21.2,9 C 21.2,12.8 18,16.2 12,20.5 Z"
        fill={filled ? PALETTE.coral : "#FFFFFF"}
        stroke={PALETTE.ink}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeDasharray={filled ? undefined : "3 2.4"}
      />
      {filled && <path d="M 7,8.6 Q 7.8,7 9.6,7.2" fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />}
    </svg>
  );
}

/** An open storybook: the narrator's mark, where a story line is told by no animal. */
export function BookIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-icon="book">
      <path d="M 12,6.4 C 9.4,4.6 6,4.4 2.8,5.2 V 19 C 6,18.2 9.4,18.4 12,20.2 Z" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M 12,6.4 C 14.6,4.6 18,4.4 21.2,5.2 V 19 C 18,18.2 14.6,18.4 12,20.2 Z" fill={PALETTE.golden} stroke={PALETTE.ink} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M 5.4,9 Q 7.6,8.4 9.6,9.4 M 5.4,12.2 Q 7.6,11.6 9.6,12.6" fill="none" stroke={PALETTE.ink} strokeWidth={1.3} strokeLinecap="round" />
    </svg>
  );
}

/** A light bulb: the hint button's mark (the shape, not the colour, says "a hint"). */
export function HintIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-icon="hint">
      <path d="M 12,2.8 A 6.6,6.6 0 0 1 16,14.6 V 16.6 H 8 V 14.6 A 6.6,6.6 0 0 1 12,2.8 Z" fill={PALETTE.golden} stroke={PALETTE.ink} strokeWidth={2} strokeLinejoin="round" />
      <path d="M 8.6,19 H 15.4 M 9.8,21.4 H 14.2" stroke={PALETTE.ink} strokeWidth={2} strokeLinecap="round" />
      <path d="M 10,7.6 Q 10.8,6.2 12.4,6.2" fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  );
}

/** Three stacked toy blocks: the Free play button's mark (no animal: free play is no animal's place). */
export function BlocksIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-icon="blocks" stroke={PALETTE.ink} strokeWidth={2} strokeLinejoin="round">
      <rect x={2.5} y={12.5} width={9} height={9} rx={2} fill={PALETTE.coral} />
      <rect x={12.5} y={12.5} width={9} height={9} rx={2} fill={PALETTE.golden} />
      <rect x={7.5} y={2.5} width={9} height={9} rx={2} fill={PALETTE.mint} />
    </svg>
  );
}

/** A gear: the Grown-ups button's mark (settings and the grown-ups' hub; no animal). */
export function GearIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-icon="gear">
      <circle cx={12} cy={12} r={8.6} fill="none" stroke={PALETTE.ink} strokeWidth={4.4} strokeDasharray="3.4 3.35" />
      <circle cx={12} cy={12} r={6.4} fill={PALETTE.lavender} stroke={PALETTE.ink} strokeWidth={2} />
      <circle cx={12} cy={12} r={2.4} fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={1.8} />
    </svg>
  );
}

/** A star badge for "all done". */
export function StarIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24">
      <path
        d="M 12,2.6 L 14.8,8.6 L 21.3,9.3 L 16.4,13.7 L 17.8,20.2 L 12,16.9 L 6.2,20.2 L 7.6,13.7 L 2.7,9.3 L 9.2,8.6 Z"
        fill={PALETTE.golden}
        stroke={PALETTE.ink}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

