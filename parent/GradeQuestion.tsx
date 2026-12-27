/**
 * The grown-ups' hub asks once for the grade of a child who already plays and has none (an install from before
 * grades). The grade only sets where places without a level of their own start; every bit of progress the child has
 * stays as it is. "Not now" leaves the grade unpicked (play goes on from what the child has done) and the question
 * is not asked again; a grade can still be set later with "Change grade". Presentational: it only fires `onAnswer`.
 */
import GradeView from "../profile/GradeView";
import { childLabel, type GradePick } from "../profile/grades";

export interface GradeQuestionProps {
  /** The child asked about, and their place in the picker (for "Child 2" when there is no name). */
  kid: { id: string; name: string | null };
  index: number;
  /** The grown-up picked a grade, or said "not now" (null). */
  onAnswer: (grade: GradePick) => void;
}

/** The one-time question described above. Returns the card. */
export default function GradeQuestion({ kid, index, onAnswer }: GradeQuestionProps) {
  const label = childLabel(kid.name, index);
  return (
    <section data-testid="grade-question" aria-label={`Which grade is ${label} in?`} className="jg-plaque flex flex-col gap-2 px-2 py-3">
      <p data-testid="grade-question-note" className="m-0 px-2 text-lg leading-snug font-bold">
        {label} already plays. Every bit of {label}&apos;s progress stays as it is; the grade only sets where new places start.
      </p>
      <GradeView title={`Which grade is ${label} in?`} skipLabel="Not now" onPick={onAnswer} onSkip={() => onAnswer(null)} />
    </section>
  );
}
