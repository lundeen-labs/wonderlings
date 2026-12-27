import { useCallback } from "react";
import type { Activity } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import { PieceArt } from "../game/art";
import { useMediaQuery } from "../game/viewport";

type CompareSpec = Extract<Activity, { type: "compare_quantity" }>;

/** Narrow the activity union inline (Counters has no scene). */
function asCompare(activity: Activity): CompareSpec {
  if (activity.type !== "compare_quantity") {
    throw new Error(`Counters expected compare_quantity, got ${activity.type}`);
  }
  return activity;
}

const BANANA = 40; // one banana's box (the groups stay well clear of the ≥44px choice targets below)
const BANANA_SMALL = 30; // on a phone, so both bunches fit side by side above the choices

/**
 * Shared interaction hook: a single CHOICE commit. Unlike the build-then-commit
 * manipulatives there is no local toggle state — the child taps a bunch or one of
 * three buttons and that tap is the answer.
 */
function useCounterChoice(onAnswer: (a: Answer) => void) {
  return useCallback(
    (value: "a" | "b" | "equal") => {
      onAnswer({ kind: "choice", value });
    },
    [onAnswer],
  );
}

/**
 * One banana bunch on a leaf mat, with its letter and its count written under it. The whole card is a
 * button (Tyler, 2026-12-06: tapping bunch B did nothing): tapping it answers that this bunch has more.
 * An empty bunch says "no bananas" instead of showing a blank mat.
 */
function Bunch({ side, label, count, mat, banana, onChoose }: { side: "a" | "b"; label: string; count: number; mat: string; banana: number; onChoose: () => void }) {
  const noun = count === 1 ? "banana" : "bananas";
  return (
    <button
      type="button"
      data-testid={`group-${side}`}
      data-count={count}
      aria-label={`bunch ${label} has ${count} ${noun}. Bunch ${label} has more`}
      onClick={onChoose}
      className="m-0 flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-[24px] border-[3px] border-jg-ink px-2 pb-2 pt-1 text-jg-ink transition-transform duration-100 hover:scale-[1.03] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-jg-ink active:translate-y-1 sm:max-w-64 sm:px-4"
      style={{ background: mat, boxShadow: "0 5px 0 var(--color-jg-ink), inset 0 3px 0 rgba(255,255,255,0.72)" }}
    >
      <span aria-hidden="true" className="text-lg font-black">
        Bunch {label}
      </span>
      {count === 0 ? (
        <span
          data-testid={`${side}-empty`}
          aria-hidden="true"
          className="flex items-center justify-center rounded-2xl border-[3px] border-dashed border-jg-ink/60 px-3 text-center text-base font-bold"
          style={{ minHeight: banana * 2, minWidth: banana * 3 }}
        >
          no bananas
        </span>
      ) : (
        <span
          aria-hidden="true"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 4,
            maxWidth: banana * 3 + 4 * 2,
            minHeight: banana,
          }}
        >
          {Array.from({ length: count }, (_, i) => (
            <span key={i} data-testid={`${side}-dot`} style={{ width: banana, height: banana }}>
              <PieceArt skin="banana" w={banana} h={banana} />
            </span>
          ))}
        </span>
      )}
      <span aria-hidden="true" style={{ fontSize: banana < BANANA ? 24 : 30, fontWeight: 900, lineHeight: 1.1 }}>
        {count}
      </span>
    </button>
  );
}

const choiceClass =
  "min-h-14 min-w-0 cursor-pointer rounded-[18px] border-[3px] border-jg-ink bg-white px-3 py-2 text-lg font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink),inset_0_2px_0_rgba(255,255,255,0.85)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)] sm:min-w-24 sm:px-5 sm:text-xl";

export interface CountersProps extends RendererProps {
  /** Accepted for prop-shape parity with other renderers; Counters has no scene. */
  testHarness?: boolean;
}

/**
 * Compare-quantity in Banana Grove. Two banana bunches sit side by side (bunch A has
 * `a` bananas, bunch B has `b`). The child taps the bunch that has MORE (or its button),
 * or that they are the SAME. A single CHOICE commits on tap (no Done button). Colour is
 * never the only cue: each bunch shows its letter and its count and has an aria-label,
 * and each choice button carries an explicit aria-label. The renderer never grades.
 */
export default function Counters({ activity, onAnswer }: CountersProps) {
  const spec = asCompare(activity);
  const choose = useCounterChoice(onAnswer);
  const phone = useMediaQuery("(max-width: 639px), (max-height: 500px)"); // smaller bananas on a phone
  const banana = phone ? BANANA_SMALL : BANANA;

  return (
    <div data-testid="counters" className="flex flex-col items-center gap-4 px-1 pb-2">
      <div className="flex w-full max-w-xl items-start justify-center gap-3 sm:gap-8">
        <Bunch side="a" label="A" count={spec.a} mat="#FFF9DA" banana={banana} onChoose={() => choose("a")} />
        <Bunch side="b" label="B" count={spec.b} mat="#F3EEFF" banana={banana} onChoose={() => choose("b")} />
      </div>
      <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
        <button type="button" data-testid="choose-a" aria-label="bunch A has more" onClick={() => choose("a")} className={choiceClass}>
          A has more
        </button>
        <button type="button" data-testid="choose-equal" aria-label="they are the same" onClick={() => choose("equal")} className={choiceClass}>
          Same
        </button>
        <button type="button" data-testid="choose-b" aria-label="bunch B has more" onClick={() => choose("b")} className={choiceClass}>
          B has more
        </button>
      </div>
    </div>
  );
}
