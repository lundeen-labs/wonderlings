/**
 * A grown-up adds a child, in three steps on one screen: the name (the same field, rule and optional recording as
 * the first-launch name screen), the grade (or "Not sure"), then "Play now as {name}?". Saving hands the name, the
 * recording and the grade to `onSave`; the app writes the new child's own database. Nothing is stored here.
 */
import { useState } from "react";
import { jungleButton } from "../game/environment/ui";
import type { NameAudioRow } from "../persistence/db";
import type { GradePick } from "../persistence/learnerTypes";
import GradeView from "./GradeView";
import NameView from "./NameView";

/** What the grown-up entered for the new child. */
export interface NewChild {
  name: string; // checked by checkName
  audio: NameAudioRow | null; // the recording, when made
  grade: Exclude<GradePick, null>; // a grade or "not_sure"
}

export interface AddChildViewProps {
  /** Save the new child. Resolves once it is stored; then the screen asks whether to play now. */
  onSave: (child: NewChild) => Promise<void>;
  /** After saving: play as the new child now (true) or go back to the grown-ups (false). */
  onDone: (playNow: boolean) => void;
  /** Leave without adding anyone. */
  onCancel: () => void;
}

/** The add-a-child flow described above. Returns the current step's screen. */
export default function AddChildView({ onSave, onDone, onCancel }: AddChildViewProps) {
  const [entered, setEntered] = useState<{ name: string; audio: NameAudioRow | null } | null>(null); // after the name step
  const [saved, setSaved] = useState(false); // after the grade step

  if (!entered) {
    return <NameView onSave={(name, audio) => setEntered({ name, audio })} onSkip={onCancel} skipLabel="Back" />;
  }
  if (!saved) {
    return (
      <GradeView
        title={`Which grade is ${entered.name} in?`}
        skipLabel="Back"
        onSkip={() => setEntered(null)}
        onPick={(grade) => void onSave({ ...entered, grade }).then(() => setSaved(true))}
      />
    );
  }
  return (
    <div data-testid="add-child-done" className="mx-auto flex h-full flex-col items-center justify-center gap-4 px-4">
      <p className="jg-plaque m-0 px-6 py-3 text-center text-2xl font-black">Play now as {entered.name}?</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" data-testid="add-child-play" data-wiggle="" onClick={() => onDone(true)} className={jungleButton.primary}>
          Play now
        </button>
        <button type="button" data-testid="add-child-later" data-wiggle="" onClick={() => onDone(false)} className={jungleButton.secondary}>
          Not now
        </button>
      </div>
    </div>
  );
}
