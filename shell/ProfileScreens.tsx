import { lazy } from "react";
import type { GradePick } from "../persistence/learnerTypes";
import type { PickerChild } from "../profile/WhoIsPlaying";
import type { NewChild } from "../profile/AddChildView";
import { FriendsIcon, jungleButton } from "../game/environment/ui";
import { Screen } from "./Screen";

const WhoIsPlaying = lazy(() => import("../profile/WhoIsPlaying")); // "who is playing?" when there are 2+ children
const AddChildView = lazy(() => import("../profile/AddChildView")); // a grown-up adds a child: name, grade
const GradeView = lazy(() => import("../profile/GradeView")); // first launch: the child's grade

/** The three child-profile screens the shell shows. */
export type ProfileView = "who" | "addChild" | "grade";

export interface ProfileScreensProps {
  view: ProfileView;
  /** The chosen background and the motion flags, for the screen's frame. */
  background: string | undefined;
  calm: boolean;
  reducedMotion: boolean;
  /** Every child on the picker, and whether names and the question may be spoken (sound on). */
  kids: readonly PickerChild[];
  speak: boolean;
  /** Play as a child (the picker, or "Play now" after adding one). */
  onPlayAs: (id: string) => void;
  /** Store a new child; resolves with its id. */
  onAddChild: (child: NewChild) => Promise<string | null>;
  /** Back to the grown-ups' hub (adding a child cancelled or finished with "Not now"). */
  onBackToGrownUps: () => void;
  /** First launch: store the playing child's grade, then go on. */
  onPickGrade: (grade: Exclude<GradePick, null>) => void;
  /** First launch: leave the grade unpicked and go on. */
  onSkipGrade: () => void;
}

/**
 * "Who is playing?", adding a child and the first-launch grade question, in one screen frame. Adding a child is
 * the grown-ups' screen (it may scroll); the other two are the child's and never scroll.
 */
export function ProfileScreens(props: ProfileScreensProps) {
  const { view, kids, speak, onPlayAs, onAddChild, onBackToGrownUps } = props;
  return (
    <Screen view={view} background={props.background} calm={props.calm} reducedMotion={props.reducedMotion} grownUp={view === "addChild"}>
      {view === "who" && <WhoIsPlaying kids={kids} speak={speak} onPick={onPlayAs} />}
      {view === "addChild" && (
        <AddChildView
          onSave={onAddChild}
          onCancel={onBackToGrownUps}
          onDone={(playNow, id) => {
            if (playNow && id) onPlayAs(id); // the id the save returned, never a guess from the list
            else onBackToGrownUps();
          }}
        />
      )}
      {view === "grade" && <GradeView onPick={props.onPickGrade} onSkip={props.onSkipGrade} />}
    </Screen>
  );
}

/**
 * The map's way back to "who is playing?", shown when the device has two or more children. Two faces and the word,
 * so a child who cannot read it yet still knows what it does.
 */
export function SwitchChildButton({ onSwitch }: { onSwitch: () => void }) {
  return (
    <button
      type="button"
      data-testid="map-switch-child"
      data-wiggle=""
      aria-label="Switch child: who is playing?"
      onClick={onSwitch}
      className={`${jungleButton.secondary} absolute top-2 right-24 z-30 short:top-1`}
    >
      <FriendsIcon />
      <span aria-hidden="true">Switch</span>
    </button>
  );
}
