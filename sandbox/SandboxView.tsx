/**
 * Free play — the picker and the open board. Reached from the world map's "Free
 * play" button; nothing on either screen is graded, timed or saved.
 *   picker  → choose one of the five manipulatives → board
 *   board   → Clear (a fresh, empty board) · Back (to the picker)
 *   picker  → Back to the map
 */

import { type CSSProperties, useId, useRef, useState } from "react";
import { BoardFitContext } from "../game/boardFit"; // the board scales into the room left on screen
import { BlocksIcon, HostSpeech, jungleButton } from "../game/environment/ui";
import { PagedGrid } from "../game/PagedGrid"; // pages with arrows instead of scrolling
import SandboxBoard from "./SandboxBoard";
import { SANDBOX_BOARDS, type SandboxKind } from "./boards";

export interface SandboxViewProps {
  reducedMotion: boolean;
  calmMode: boolean;
  /** Leave free play for the world map. */
  onExit: () => void;
}

const primaryButton = jungleButton.primary;
const secondaryButton = jungleButton.secondary;

export default function SandboxView({ reducedMotion, calmMode, onExit }: SandboxViewProps) {
  const [kind, setKind] = useState<SandboxKind | null>(null);
  // Bumped by Clear: the board is keyed on it, so it remounts with a fresh scene.
  const [fresh, setFresh] = useState(0);
  const uid = useId();
  const boardRef = useRef<HTMLDivElement>(null); // the fit box the open board scales into

  if (kind === null) {
    return (
      // One screen, no scrolling: a slim header, a short hello beside toy blocks (no animal: free play is no animal's place), then the toys on pages turned with arrows.
      <section data-testid="sandbox-picker" aria-labelledby={`${uid}-picker`} className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col gap-2">
        <div className="flex items-center gap-3">
          <button type="button" data-testid="sandbox-exit" data-wiggle="" onClick={onExit} className={secondaryButton}>
            <span aria-hidden="true">←</span>
            Map
          </button>
          <h1 id={`${uid}-picker`} className="jg-plaque m-0 px-5 py-1 text-2xl font-black">
            Free play
          </h1>
        </div>
        <div className="short:hidden">
          <HostSpeech icon={<BlocksIcon size={52} />} state="welcome" size={72} reducedMotion={reducedMotion} calm={calmMode} testid="sandbox-host">
            <p className="m-0 text-lg font-bold">Pick something and build anything you like!</p>
          </HostSpeech>
        </div>
        <PagedGrid
          items={SANDBOX_BOARDS}
          keyOf={(b) => b.kind}
          minCardWidth={150}
          cardHeight={120}
          noun="toys"
          testId="sandbox-grid"
          renderItem={(b, i) => (
            <div className="jg-card-in h-full" style={{ "--i": i } as CSSProperties}>
              <button
                type="button"
                data-testid={`sandbox-pick-${b.kind}`}
                data-wiggle=""
                onClick={() => {
                  setFresh(0);
                  setKind(b.kind);
                }}
                className="jg-btn flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-[22px] border-[3px] border-jg-ink bg-white p-2 text-center text-jg-ink"
              >
                <span aria-hidden="true" className="text-4xl">
                  {b.icon}
                </span>
                <span className="text-lg font-black leading-tight">{b.title}</span>
                <span className="sr-only">{b.blurb}</span>
              </button>
            </div>
          )}
        />
      </section>
    );
  }

  const info = SANDBOX_BOARDS.find((b) => b.kind === kind) ?? SANDBOX_BOARDS[0];
  return (
    // One screen: the controls in a slim row, the board filling the rest (it scales to fit, Clear always in view).
    <section data-testid="sandbox" aria-labelledby={`${uid}-board`} className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <button type="button" data-testid="sandbox-back" data-wiggle="" onClick={() => setKind(null)} className={secondaryButton}>
          <span aria-hidden="true">←</span>
          Back
        </button>
        {/* on a narrow phone the name wraps and the icon steps aside, so the board's name is never cut to "S…" */}
        <h1 id={`${uid}-board`} className="jg-plaque m-0 min-w-0 px-4 py-1 text-center text-xl leading-tight font-black max-sm:px-2 max-sm:text-base sm:text-2xl">
          <span aria-hidden="true" className="max-sm:hidden">{info.icon} </span>
          {info.title}
        </h1>
        <button type="button" data-testid="sandbox-clear" data-wiggle="" onClick={() => setFresh((n) => n + 1)} className={primaryButton}>
          <span aria-hidden="true">🧹</span>
          Clear
        </button>
      </div>
      <BoardFitContext.Provider value={boardRef}>
        <div ref={boardRef} className="relative min-h-0 flex-1">
          <SandboxBoard key={`${kind}-${fresh}`} kind={kind} reducedMotion={reducedMotion} calmMode={calmMode} />
        </div>
      </BoardFitContext.Provider>
    </section>
  );
}
