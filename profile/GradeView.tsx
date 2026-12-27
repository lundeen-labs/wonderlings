/**
 * The grown-up's grade question: "Which grade is your child in?" with one big button per grade (Kindergarten to
 * 5th grade) and "Not sure", which plays as 1st grade. Used on first launch after the name (skippable) and when a
 * grown-up adds a child. Every button is at least 56 px tall and says its grade in words. Stores nothing itself.
 */
import { jungleButton } from "../game/environment/ui";
import type { GradePick } from "../persistence/learnerTypes";
import { GRADE_CHOICES } from "./grades";

export interface GradeViewProps {
  /** Called with the grade (or "not_sure") the grown-up tapped. */
  onPick: (grade: Exclude<GradePick, null>) => void;
  /** Called when the grown-up goes on without picking (first launch) or goes back (adding a child). */
  onSkip: () => void;
  /** The words on the skip button. */
  skipLabel?: string;
  /** The grade already picked, shown pressed. */
  current?: GradePick;
  /** The question; the child's name is in it when there is one. */
  title?: string;
}

/** The grade question described above. Returns the screen. */
export default function GradeView({ onPick, onSkip, skipLabel = "Skip for now", current = null, title = "Which grade is your child in?" }: GradeViewProps) {
  return (
    <div data-testid="grade-view" className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col justify-center-safe gap-3 overflow-y-auto px-4 py-3 text-jg-ink short:gap-1 short:py-1">
      <header className="self-center rounded-2xl bg-white/85 px-3 py-1 text-center">
        <h1 className="m-0 text-2xl font-black short:text-xl">{title}</h1>
        <p className="m-0 text-base font-bold short:text-sm">Not sure? Pick "Not sure" and the game starts at 1st grade.</p>
      </header>
      <fieldset className="jg-plaque m-0 grid grid-cols-2 gap-2 border-0 px-4 py-3 sm:grid-cols-4 short:grid-cols-4 short:py-2">
        <legend className="sr-only">Grade</legend>
        {GRADE_CHOICES.map((g) => (
          <button
            key={g.value}
            type="button"
            data-testid={`grade-${g.value}`}
            data-wiggle=""
            aria-pressed={current === g.value}
            onClick={() => onPick(g.value)}
            className={`${current === g.value ? jungleButton.quiet : jungleButton.secondary} min-h-14 px-2! text-lg!`}
          >
            {current === g.value ? <span aria-hidden="true">✓ </span> : null}
            {g.label}
          </button>
        ))}
      </fieldset>
      <button type="button" data-testid="grade-skip" data-wiggle="" onClick={onSkip} className={`${jungleButton.secondary} self-center`}>
        {skipLabel}
      </button>
    </div>
  );
}
