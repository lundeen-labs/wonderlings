/**
 * The play screen's words (Tyler, 2026-12-06: words never cover the scene or the board, and nothing may
 * cover a control). The task, the hint after a miss and the praise card sit in their own row in the page's
 * layout, above the board (beside it on a sideways phone), so the board is sized around them and every
 * piece and button stays in view and tappable.
 *
 * - The task is always shown in words, and a "say it again" button beside it says it again.
 * - After a miss the hint (and any correction, Zen's breath and "Show me with ...") takes the task's place;
 *   the task's words stay in the page for a screen reader.
 * - During the celebration the praise card takes the place, with its "Keep going" button.
 * - After quiet time the "say it again" button glows and the offer is spoken and announced.
 *
 * With SHOW_PLAY_GUIDES on, the place's guide is drawn as the "say it again" button and again beside
 * the hint, as before; with it off (the default) there is no character figure here at all.
 */
import { type ReactNode, type RefObject, useEffect, useState } from "react";
import { NUDGE_FIRST_MS, NUDGE_REPEAT_MS, NUDGE_SHOW_MS, SHOW_PLAY_GUIDES } from "../core/constants";
import { type AnimalId, Character, type CharacterState } from "../game/characters";
import { TAP_ME_LINE } from "./guideTalk";

export interface PlayWordsProps {
  /** The task in words, and where focus lands on a new item (for a screen reader). */
  ask: string;
  askRef: RefObject<HTMLParagraphElement | null>;
  /** True while the task is being spoken (the words are highlighted). */
  speaking: boolean;
  /** Say the task again. */
  onSayAsk: () => void;
  /** Say the quiet-time offer (no-op with sound off). */
  onSayNudge: () => void;
  /** The hint panels for the current miss, or null. */
  hint: ReactNode | null;
  /** The praise card during the celebration, or null. */
  praise: ReactNode | null;
  /** A control under the task while it is shown (the tap back to objects when the board shows pictures or numbers). */
  tool?: ReactNode;
  /** Changes whenever the child touches the board or a key: quiet time restarts. */
  quietKey: number;
  /** True while the child can act on the task. */
  awaiting: boolean;
  /** Smaller type and padding (phones). */
  compact: boolean;
  /** Entrance and glow animations allowed (not calm, not reduced motion). */
  motion: boolean;
  /** The place's guide, who also gives its hints, drawn only when SHOW_PLAY_GUIDES is on. */
  guide: AnimalId;
  hintGuide: AnimalId;
  guideState: CharacterState;
  pulse: number;
  reducedMotion: boolean;
  calm: boolean;
}

/**
 * "Say it again": a speech bubble with a replay arrow (decorative: the button's label says what it does).
 * Drawn unlike the sound button's speaker so the two are never confused.
 */
function SayAgainIcon() {
  return (
    <svg aria-hidden="true" width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      <path d="M15.5 10a3.5 3.5 0 1 1-1.2-2.6" />
      <path d="M15.2 6.2v2.4h-2.4" />
    </svg>
  );
}

export function PlayWords(props: PlayWordsProps) {
  const { ask, askRef, speaking, onSayAsk, onSayNudge, hint, praise, tool, quietKey, awaiting, compact, motion, guide, hintGuide, guideState, pulse, reducedMotion, calm } = props;
  const [nudging, setNudging] = useState(false); // the quiet-time offer is up
  const [nudges, setNudges] = useState(0); // offers made since the child last touched anything

  // Any touch means the child is working: the quiet clock restarts from the first offer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `quietKey` is the trigger: any touch restarts the quiet clock
  useEffect(() => {
    setNudges(0);
    setNudging(false);
  }, [quietKey]);

  // Quiet for a while: offer to say it again, then again after more quiet time.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `quietKey` re-arms the wait after a touch
  useEffect(() => {
    if (!awaiting || nudging) return;
    const wait = nudges === 0 ? NUDGE_FIRST_MS : NUDGE_REPEAT_MS;
    const id = setTimeout(() => {
      setNudging(true);
      setNudges((n) => n + 1);
      onSayNudge();
    }, wait);
    return () => clearTimeout(id);
  }, [awaiting, nudging, nudges, quietKey, onSayNudge]);

  // The offer's glow fades on its own.
  useEffect(() => {
    if (!nudging) return;
    const id = setTimeout(() => setNudging(false), NUDGE_SHOW_MS);
    return () => clearTimeout(id);
  }, [nudging]);

  const replaced = praise !== null || hint !== null; // the task's words make room for the hint or the praise
  const size = compact ? 52 : 64; // a big round target, never under 44 px
  return (
    <div
      data-testid="play-words"
      className={`relative z-20 flex shrink-0 items-start gap-2 ${compact ? "text-base" : "text-lg sm:text-xl"}`}
    >
      <button
        type="button"
        data-testid="say-again"
        data-animal={SHOW_PLAY_GUIDES ? guide : undefined} // a drawn guide plays its sting when tapped
        aria-label="Hear what to do again"
        onClick={onSayAsk}
        className={`${nudging && motion ? "soft-pulse " : ""}flex shrink-0 cursor-pointer items-center justify-center rounded-full border-[3px] ${nudging ? "border-jg-golden ring-4 ring-jg-golden" : "border-jg-ink"} ${SHOW_PLAY_GUIDES ? "bg-transparent p-0" : "bg-white"} text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:scale-95`}
        style={{ width: size, height: size }}
      >
        {SHOW_PLAY_GUIDES ? (
          <Character animal={guide} state={nudging ? "attention" : guideState} pulse={pulse} size={size} reducedMotion={reducedMotion} calm={calm} />
        ) : (
          <SayAgainIcon />
        )}
      </button>
      {nudging && (
        <output data-testid="guide-nudge" className="sr-only">
          {TAP_ME_LINE}
        </output>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p
          ref={askRef}
          tabIndex={-1}
          data-testid="story-ask"
          data-speaking={speaking ? "true" : undefined}
          className={
            replaced
              ? "sr-only"
              : `m-0 rounded-[20px] border-[3px] border-jg-ink bg-white px-3 py-1.5 font-black leading-snug text-jg-ink ${speaking ? "outline outline-4 outline-jg-golden" : ""}`
          }
        >
          {ask}
        </p>
        {!replaced && tool}
        {praise}
        {praise === null && hint !== null && (
          <div
            data-testid="hint-area"
            data-animal={SHOW_PLAY_GUIDES ? hintGuide : undefined}
            className={`${motion ? "bubble-pop " : ""}flex flex-col gap-2 ${compact ? "play-words-compact" : ""}`}
          >
            {SHOW_PLAY_GUIDES && (
              <span aria-hidden="true" data-testid="hint-guide" className="block self-start">
                <Character animal={hintGuide} state="idle" pulse={pulse} size={compact ? 48 : 64} reducedMotion={reducedMotion} calm={calm} />
              </span>
            )}
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}
