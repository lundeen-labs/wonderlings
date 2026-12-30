import { useCallback } from "react";
import type { Activity } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import { PieceArt } from "../game/art";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";
import type { PieceSkin } from "../game/story";
import { useMediaQuery } from "../game/viewport";
import BoardConfetti from "./BoardConfetti";

type CompareSpec = Extract<Activity, { type: "compare_quantity" }>;

/** Narrow the activity union inline (Counters has no scene). */
function asCompare(activity: Activity): CompareSpec {
  if (activity.type !== "compare_quantity") {
    throw new Error(`Counters expected compare_quantity, got ${activity.type}`);
  }
  return activity;
}

const BANANA = 40;
const BANANA_SMALL = 30;

function useCounterChoice(onAnswer: (a: Answer) => void) {
  return useCallback(
    (value: "a" | "b" | "equal") => {
      onAnswer({ kind: "choice", value });
    },
    [onAnswer],
  );
}

function Bunch({
  side,
  label,
  displayLabel,
  count,
  mat,
  banana,
  skin,
  nounOne,
  nounMany,
  numeralsOnly,
  highlighted,
  pulse,
  onChoose,
}: {
  side: "a" | "b";
  label: string;
  displayLabel: string;
  count: number;
  mat: string;
  banana: number;
  skin: PieceSkin;
  nounOne: string;
  nounMany: string;
  numeralsOnly: boolean;
  highlighted: boolean;
  pulse: boolean;
  onChoose: () => void;
}) {
  const noun = count === 1 ? nounOne : nounMany;
  const aria = numeralsOnly
    ? `${displayLabel} is ${count}. ${displayLabel} has more`
    : `bunch ${label} has ${count} ${noun}. Bunch ${label} has more`;
  return (
    <button
      type="button"
      data-testid={`group-${side}`}
      data-count={count}
      data-highlight={highlighted ? "true" : undefined}
      aria-label={aria}
      onClick={onChoose}
      className={`relative m-0 flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-[24px] border-[3px] border-jg-ink px-2 pb-2 pt-1 text-jg-ink backdrop-blur-sm transition-transform duration-100 hover:scale-[1.03] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-jg-ink active:translate-y-1 active:scale-95 sm:max-w-64 sm:px-4 ${highlighted ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${highlighted && pulse ? "hint-ring-pulse" : ""}`}
      style={{ background: mat, boxShadow: "0 5px 0 var(--color-jg-ink)" }}
    >
      <span aria-hidden="true" className="text-lg font-black">
        {displayLabel}
      </span>
      {numeralsOnly ? (
        <span
          aria-hidden="true"
          data-testid={`${side}-numeral`}
          className="flex items-center justify-center py-4 font-black tabular-nums"
          style={{ fontSize: 56, lineHeight: 1 }}
        >
          {count}
        </span>
      ) : (
        <>
          {count === 0 ? (
            <span
              data-testid={`${side}-empty`}
              aria-hidden="true"
              className="flex items-center justify-center rounded-2xl border-[3px] border-dashed border-jg-ink/60 px-3 text-center text-base font-bold"
              style={{ minHeight: banana * 2, minWidth: banana * 3 }}
            >
              no {nounMany}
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
                  <PieceArt skin={skin} w={banana} h={banana} />
                </span>
              ))}
            </span>
          )}
          <span aria-hidden="true" style={{ fontSize: banana < BANANA ? 24 : 30, fontWeight: 900, lineHeight: 1.1 }}>
            {count}
          </span>
        </>
      )}
    </button>
  );
}

const choiceClass =
  "min-h-14 min-w-0 cursor-pointer rounded-[18px] border-[3px] border-jg-ink bg-white px-3 py-2 text-lg font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)] sm:min-w-24 sm:px-5 sm:text-xl";

export interface CountersProps extends RendererProps {
  /** Accepted for prop-shape parity with other renderers; Counters has no scene. */
  testHarness?: boolean;
}

/**
 * Compare-quantity in Banana Grove (and Oasis numeral comparison when `mode === "numerals"`).
 */
export default function Counters({
  activity,
  onAnswer,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  hintHighlight,
}: CountersProps) {
  const spec = asCompare(activity);
  const choose = useCounterChoice(onAnswer);
  const phone = useMediaQuery("(max-width: 639px), (max-height: 500px)");
  const banana = phone ? BANANA_SMALL : BANANA;
  const numeralsOnly = spec.mode === "numerals";
  const isOasis = activity.place === "oasis";
  const skin: PieceSkin = isOasis ? "date" : "banana";
  const nounOne = isOasis ? "palm date" : "banana";
  const nounMany = isOasis ? "palm dates" : "bananas";
  const surface = activitySurfaceStyle(activity);
  const labelA = spec.aLabel ?? (isOasis ? "Oasis A" : "Bunch A");
  const labelB = spec.bLabel ?? (isOasis ? "Oasis B" : "Bunch B");
  const highlighted = hintHighlight !== undefined;
  const pulse = !reducedMotion && !calmMode;

  return (
    <div data-testid="counters" data-mode={spec.mode ?? "objects"} className="flex flex-col items-center gap-4 px-1 pb-2">
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />
      <div className="flex w-full max-w-xl items-start justify-center gap-3 sm:gap-8">
        <Bunch
          side="a"
          label="A"
          displayLabel={labelA}
          count={spec.a}
          mat={isOasis ? (surface.background as string) : "rgba(255, 249, 218, 0.84)"}
          banana={banana}
          skin={skin}
          nounOne={nounOne}
          nounMany={nounMany}
          numeralsOnly={numeralsOnly}
          highlighted={highlighted}
          pulse={pulse}
          onChoose={() => choose("a")}
        />
        <Bunch
          side="b"
          label="B"
          displayLabel={labelB}
          count={spec.b}
          mat={isOasis ? "rgba(254, 240, 218, 0.84)" : "rgba(243, 238, 255, 0.84)"}
          banana={banana}
          skin={skin}
          nounOne={nounOne}
          nounMany={nounMany}
          numeralsOnly={numeralsOnly}
          highlighted={highlighted}
          pulse={pulse}
          onChoose={() => choose("b")}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
        <button type="button" data-testid="choose-a" aria-label={spec.aLabel ? `${spec.aLabel} has more` : "bunch A has more"} onClick={() => choose("a")} className={choiceClass}>
          {spec.aLabel ? `${spec.aLabel} more` : "A has more"}
        </button>
        <button type="button" data-testid="choose-equal" aria-label="they are the same" onClick={() => choose("equal")} className={choiceClass}>
          Same
        </button>
        <button type="button" data-testid="choose-b" aria-label={spec.bLabel ? `${spec.bLabel} has more` : "bunch B has more"} onClick={() => choose("b")} className={choiceClass}>
          {spec.bLabel ? `${spec.bLabel} more` : "B has more"}
        </button>
      </div>
    </div>
  );
}
