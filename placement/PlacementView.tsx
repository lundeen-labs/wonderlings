/**
 * The first-launch warm-up plays a few items with a new child before the world map,
 * silently. No animal greets the child for the game (there is no companion, 2026-12-10):
 * the hello and goodbye are the narrator's plain cards, and each game is asked by the
 * animal of the place it belongs to, as it is everywhere else. The board is the real registered renderer for each item
 * (the same ten-frame, number line, number pad, blocks and seesaw the child will
 * meet later), but the chrome around it is deliberately NOT the ActivityPlayer's:
 * one answer per item, no hint ladder, no correction, no celebration, no stars.
 * Every answer — right or wrong — gets the same warm acknowledgement and a Next
 * button the child presses when ready (no timer moves them on).
 *
 * The view only reports first-try outcomes up through {@link advancePlacement};
 * what to seed is the shell's job (`onFinish(passedGates)`). "Skip warm-up" is a
 * big button on every screen and seeds nothing.
 */

import { SHOW_PLAY_GUIDES } from "../core/constants";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { BoardFitContext } from "../game/boardFit"; // the warm-up board scales into the room left on screen
import { useShortScreen } from "../game/viewport"; // sideways-phone detection
import type { Activity, SkillId } from "../core/types";
import { getRenderer } from "../player/registry";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { CharacterState } from "../game/characters";
import { BookIcon, HostSpeech, jungleButton } from "../game/environment/ui"; // the narrator's card carries a storybook, not an animal
import { guideFor } from "../game/guides"; // the animal of the place a warm-up game belongs to
import { storyFor } from "../game/story";
import {
  INITIAL_PLACEMENT,
  advancePlacement,
  currentPlacementItem,
  placementPlan,
  warmupAck,
  type PlacementState,
} from "./placement";

export interface PlacementViewProps {
  reducedMotion: boolean;
  calmMode: boolean;
  /** The warm-up ran to its end; `passedGates` is the clean prefix of the gate order. */
  onFinish: (passedGates: SkillId[]) => void;
  /** The grown-up or child chose to skip: placement is done, nothing is seeded. */
  onSkip: () => void;
}

type Stage = "intro" | "item" | "ack" | "end";

const primaryButton = `${jungleButton.primary} min-w-44`;
const secondaryButton = `${jungleButton.secondary} min-w-44`;
const TITLE = "Warm-up games";

/** The narrator's card for the hello and goodbye: words beside a storybook, no animal. */
function NarratorCard({ children, size }: { children: ReactNode; size: number }) {
  return (
    <div data-testid="warmup-speech" data-speaker="narrator" className="jg-plaque flex items-center gap-3 px-5 py-4">
      <span className="shrink-0"><BookIcon size={Math.round(size * 0.6)} /></span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export default function PlacementView({ reducedMotion, calmMode, onFinish, onSkip }: PlacementViewProps) {
  const plan = useMemo(() => placementPlan(), []);
  const [state, setState] = useState<PlacementState>(INITIAL_PLACEMENT);
  const [stage, setStage] = useState<Stage>("intro");
  const [shown, setShown] = useState(0); // items answered so far (rotates the acknowledgement)
  // The item just answered stays on screen (inert) through its acknowledgement, even
  // when that answer ended the warm-up and there is no next item.
  const [answered, setAnswered] = useState<Activity | null>(null);

  const upcoming = currentPlacementItem(state, plan);
  const item = stage === "ack" ? answered : upcoming;
  const Renderer = item ? getRenderer(item.type) : null;

  const onAnswer = (answer: Answer) => {
    if (stage !== "item" || !upcoming) return; // one answer per item; the board is inert after it
    const grade = gradeAnswer(upcoming, answer);
    setAnswered(upcoming);
    setState((s) => advancePlacement(s, grade.correct, plan));
    setStage("ack");
  };

  const next = () => {
    setShown((n) => n + 1);
    setStage(state.done ? "end" : "item");
  };

  const short = useShortScreen(); // a sideways phone: smaller hosts so everything fits one screen
  const hostBig = short ? 72 : 120; // the storybook on the hello and goodbye screens
  const hostSmall = short ? 56 : 88; // the place's animal beside the warm-up games
  const boardRef = useRef<HTMLDivElement>(null); // the fit box the warm-up board scales into

  const skip = (
    <button type="button" data-testid="placement-skip" data-wiggle="" onClick={onSkip} className={secondaryButton}>
      <span aria-hidden="true">⏭️</span>
      Skip warm-up
    </button>
  );

  if (stage === "intro") {
    return (
      <section data-testid="placement" aria-label={TITLE} className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col justify-center gap-3">
        <h1 className="jg-plaque m-0 max-w-full self-center px-4 py-1 text-center text-2xl font-black sm:text-3xl short:sr-only">{TITLE}</h1>
        <NarratorCard size={hostBig}>
          <p className="m-0 text-xl font-black leading-snug sm:text-2xl">
            Hello! Let&apos;s play a few warm-up games together. Show me how you do them.
          </p>
        </NarratorCard>
        <div className="flex flex-col items-center justify-center gap-2 sm:flex-row short:flex-row">
          <button type="button" data-testid="placement-start" data-wiggle="" onClick={() => setStage("item")} className={primaryButton}>
            <span aria-hidden="true">▶</span>
            Let&apos;s play
          </button>
          {skip}
        </div>
      </section>
    );
  }

  if (stage === "end" || !item) {
    return (
      <section data-testid="placement" aria-label={TITLE} className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col justify-center gap-3">
        <h1 className="jg-plaque m-0 max-w-full self-center px-4 py-1 text-center text-2xl font-black sm:text-3xl short:sr-only">{TITLE}</h1>
        <NarratorCard size={hostBig}>
          <p data-testid="placement-end" className="m-0 text-xl font-black leading-snug sm:text-2xl">
            Thanks for playing! Let&apos;s go and explore the jungle map.
          </p>
        </NarratorCard>
        <div className="flex justify-center">
          <button
            type="button"
            data-testid="placement-finish"
            data-wiggle=""
            onClick={() => onFinish(state.passed)}
            className={primaryButton}
          >
            <span aria-hidden="true">🗺️</span>
            Go to the map
          </button>
        </div>
      </section>
    );
  }

  const story = storyFor(item);
  const acknowledging = stage === "ack";
  // The spec's states: a demonstration as the first game starts, the same small nod for every
  // answer (the warm-up never shows whether an answer was right), and the breathing idle between.
  const hostState: CharacterState = acknowledging ? "celebrate1" : shown === 0 ? "demonstrate" : "idle";

  return (
    <section data-testid="placement" aria-label={TITLE} className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="jg-plaque m-0 px-4 py-1 text-xl font-black sm:text-2xl">{TITLE}</h1>
        {skip}
      </div>

      <HostSpeech animal={guideFor(item)} state={hostState} pulse={shown} size={hostSmall} reducedMotion={reducedMotion} calm={calmMode} testid="warmup-speech" figure={SHOW_PLAY_GUIDES}>
        {acknowledging ? (
          <output data-testid="placement-ack" aria-live="polite" className="m-0 block text-lg font-black leading-snug sm:text-2xl">
            {warmupAck(shown)}
          </output>
        ) : (
          <p data-testid="story-ask" className="m-0 text-lg font-black leading-snug sm:text-2xl">
            <span aria-hidden="true" className="mr-2">
              {story.icon}
            </span>
            {story.ask}
          </p>
        )}
      </HostSpeech>

      {acknowledging && (
        <div className="flex justify-center">
          <button type="button" data-testid="placement-next" data-wiggle="" onClick={next} className={primaryButton}>
            Next
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      <BoardFitContext.Provider value={boardRef}>
      <div
        ref={boardRef}
        data-testid="placement-board"
        inert={acknowledging}
        // Fills the room that is left, and the board scales into it: no scrolling to reach Done.
        className="jg-plaque relative min-h-0 flex-1 p-2 sm:p-4"
      >
        {Renderer ? (
          <Renderer
            key={item.id}
            activity={item}
            reducedMotion={reducedMotion}
            calmMode={calmMode}
            // Concrete for every probe: the warm-up measures the maths, not whether the
            // child can read a drawing or a bare numeral yet.
            cpaLevel="concrete"
            onAnswer={onAnswer}
          />
        ) : (
          <div role="alert" data-testid="renderer-missing">
            This activity isn’t ready yet.
          </div>
        )}
      </div>
      </BoardFitContext.Provider>
    </section>
  );
}
