import { useEffect, useState } from "react";

/** Wrong answers in a row before the gate rests, and how long it rests. */
export const GATE_TRIES = 3;
export const GATE_REST_MS = 30_000;
import { GearIcon, HostSpeech, jungleButton } from "../game/environment/ui";
import { checkGate, makeGateChallenge } from "./gate";

export interface ParentalGateProps {
  /** Called once the adult answers the challenge correctly. */
  onPass: () => void;
  /** Called when the adult backs out of the gate. */
  onCancel: () => void;
  reducedMotion?: boolean;
  calmMode?: boolean;
}

/**
 * Parental gate (spec §203). A gear beside a speech bubble (no animal: Sage lives in Jaguar Rocks only) asks for a grown-up
 * and shows a single-digit multiplication problem; a correct answer calls `onPass`, a wrong one
 * surfaces a gentle retry message (aria-live) and asks a new question, so a child cannot reach the
 * answer by trying numbers in turn; after three wrong answers in a row the gate rests for 30 s.
 * Cancel calls `onCancel`. Re-renders never reshuffle the question mid-attempt.
 *
 * This view owns no app state beyond the local challenge + input — navigation,
 * persistence, and what lies behind the gate are all the shell's responsibility.
 */
export default function ParentalGate({ onPass, onCancel, reducedMotion, calmMode }: ParentalGateProps) {
  const [challenge, setChallenge] = useState(() => makeGateChallenge());
  const [input, setInput] = useState("");
  const [showError, setShowError] = useState(false);
  const [misses, setMisses] = useState(0);
  const resting = misses >= GATE_TRIES;

  useEffect(() => {
    if (!resting) return;
    const id = setTimeout(() => setMisses(0), GATE_REST_MS);
    return () => clearTimeout(id);
  }, [resting]);

  function submit() {
    if (resting) return;
    if (checkGate(challenge, input)) {
      onPass();
    } else {
      setShowError(true);
      setInput("");
      setMisses((n) => n + 1);
      setChallenge(makeGateChallenge());
    }
  }

  return (
    <div data-testid="parental-gate" className="mx-auto flex h-full min-h-0 max-w-xl flex-col justify-center gap-3 text-jg-ink short:gap-1">
      <HostSpeech icon={<GearIcon size={56} />} state="idle" size={80} reducedMotion={reducedMotion} calm={calmMode} testid="gate-host">
        <p className="m-0 text-2xl font-black">Ask a grown-up</p>
        <p className="m-0 text-sm font-bold sm:text-base short:sr-only">This part is for grown-ups. Please solve this to continue.</p>
      </HostSpeech>
      <div className="jg-plaque flex flex-col items-center gap-2 px-4 py-3 text-center short:gap-1 short:py-2">
        <p className="m-0 text-3xl font-black">{challenge.question}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col items-center gap-3 short:flex-row short:gap-2"
        >
          <input
            data-testid="gate-input"
            inputMode="numeric"
            aria-label="Answer to the math problem"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-14 w-40 rounded-2xl border-[3px] border-jg-ink bg-white px-4 py-3 text-center text-3xl font-black text-jg-ink"
          />

          {showError ? (
            <output data-testid="gate-error" aria-live="polite" className="m-0 block text-base font-black text-jg-ink">
              <span aria-hidden="true">↻ </span>
              {resting ? "Too many tries. Please wait half a minute, then try the new question." : "Not quite — here is a new question."}
            </output>
          ) : null}

          <div className="flex justify-center gap-2">
            <button type="submit" data-testid="gate-submit" data-wiggle="" disabled={resting} className={jungleButton.primary}>
              Submit
            </button>
            <button type="button" data-testid="gate-cancel" data-wiggle="" onClick={onCancel} className={jungleButton.secondary}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
