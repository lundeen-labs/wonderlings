/**
 * The grown-ups' "Children" card: every child on the device with their grade, "Play as {name}" to switch who is
 * playing, "Change grade" (the same grade buttons as when adding), and "Add a child". There is no delete control:
 * deleting a child would delete a save.
 */
import { useState } from "react";
import { jungleButton } from "../game/environment/ui";
import GradeView from "../profile/GradeView";
import { childLabel, type GradePick, gradeLabel } from "../profile/grades";

/** One child as the card shows them. */
export interface CardChild {
  id: string; // the child's id
  name: string | null; // the name, when given
  grade: GradePick; // the grade picked, or null
  askGrade?: boolean; // plays and has no grade, never asked: the hub asks once (parent/GradeQuestion)
}

export interface ChildrenCardProps {
  kids: readonly CardChild[];
  /** The child playing now. */
  activeId: string;
  onAdd: () => void;
  onPlayAs: (id: string) => void;
  onChangeGrade: (id: string, grade: Exclude<GradePick, null>) => void;
}

/** The card described above. Returns it; holds only which child's grade is being changed. */
export default function ChildrenCard({ kids, activeId, onAdd, onPlayAs, onChangeGrade }: ChildrenCardProps) {
  const [changing, setChanging] = useState<string | null>(null); // the child whose grade buttons are open

  const open = kids.find((k) => k.id === changing);
  if (open) {
    return (
      <section data-testid="children-card" className="jg-plaque px-4 py-3">
        <GradeView
          title={`Which grade is ${childLabel(open.name, kids.indexOf(open))} in?`}
          current={open.grade}
          skipLabel="Back"
          onSkip={() => setChanging(null)}
          onPick={(grade) => {
            onChangeGrade(open.id, grade);
            setChanging(null);
          }}
        />
      </section>
    );
  }

  return (
    <section data-testid="children-card" className="jg-plaque flex flex-col gap-3 px-4 py-3">
      <h2 className="m-0 text-2xl font-black">Children</h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {kids.map((kid, i) => {
          const label = childLabel(kid.name, i);
          return (
            <li key={kid.id} data-testid={`child-row-${kid.id}`} className="flex flex-wrap items-center gap-2">
              <span className="min-w-32 text-xl font-black">{label}</span>
              <span className="text-lg font-bold">{gradeLabel(kid.grade)}</span>
              {kid.id === activeId ? (
                <span className="text-lg font-bold">
                  <span aria-hidden="true">● </span>Playing now
                </span>
              ) : (
                <button type="button" data-testid={`play-as-${kid.id}`} data-wiggle="" onClick={() => onPlayAs(kid.id)} className={jungleButton.primary}>
                  Play as {label}
                </button>
              )}
              <button type="button" data-testid={`change-grade-${kid.id}`} data-wiggle="" onClick={() => setChanging(kid.id)} className={jungleButton.secondary}>
                Change grade
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" data-testid="add-child" data-wiggle="" onClick={onAdd} className={`${jungleButton.secondary} self-start`}>
        Add a child
      </button>
    </section>
  );
}
