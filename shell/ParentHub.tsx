import { lazy, Suspense } from "react";
import { GearIcon, HostSpeech, jungleButton } from "../game/environment/ui";
import type { SkillId } from "../core/types";
import type { StoryState } from "../story/progress";
import ChildrenCard, { type CardChild } from "../parent/ChildrenCard";
import type { GradePick } from "../persistence/learnerTypes";

const ParentArea = lazy(() => import("../parent/ParentArea")); // backup, restore, World key
const CoPlayCards = lazy(() => import("../parent/CoPlayCards")); // play-together cards

export interface ParentHubProps {
  reducedMotion: boolean;
  calm: boolean;
  /** The playing child's name, for the name button's words. */
  childName: string | null;
  onOpenSettings: () => void;
  onOpenName: () => void;
  /** Every child, and who is playing, for the Children card. */
  kids: readonly CardChild[];
  activeId: string;
  onAddChild: () => void;
  onPlayAs: (id: string) => void;
  onChangeGrade: (id: string, grade: Exclude<GradePick, null>) => void;
  onExport: () => void;
  onRestoreFile: (file: File) => void;
  onBack: () => void;
  story: StoryState;
  mastered: ReadonlySet<SkillId>;
  pickReason?: string;
}

/**
 * The grown-ups' hub, behind the parental gate: settings, the playing child's name, the Children card (add a child,
 * play as another, change a grade), play-together cards, and backup and restore. A restore of an older one-child file
 * goes into the child playing now, which the restore line names.
 */
export default function ParentHub(props: ParentHubProps) {
  const { reducedMotion, calm, childName, kids, activeId } = props;
  const playing = kids.find((k) => k.id === activeId);
  return (
    <section data-testid="parent-hub" className="mx-auto flex max-w-3xl flex-col items-stretch gap-6">
      <h1 className="jg-plaque m-0 self-center px-8 py-2 text-3xl font-black">Grown-ups</h1>
      <HostSpeech icon={<GearIcon size={84} />} state="welcome" size={120} reducedMotion={reducedMotion} calm={calm} testid="parent-host">
        <p className="m-0 text-xl font-bold leading-snug">
          Hello! Here are little maths games to play together at home, your settings, and a way to back up progress.
        </p>
      </HostSpeech>
      <button type="button" data-testid="parent-open-settings" data-wiggle="" onClick={props.onOpenSettings} className={`${jungleButton.primary} self-center`}>
        Settings
      </button>
      <button type="button" data-testid="parent-open-name" data-wiggle="" onClick={props.onOpenName} className={`${jungleButton.secondary} self-center`}>
        {childName ? "Change your child's name" : "Add your child's name"}
      </button>
      <ChildrenCard kids={kids} activeId={activeId} onAdd={props.onAddChild} onPlayAs={props.onPlayAs} onChangeGrade={props.onChangeGrade} />
      <Suspense fallback={null}>
        <CoPlayCards />
        {kids.length > 1 && (
          <p data-testid="restore-into" className="jg-plaque m-0 px-4 py-2 text-lg font-bold">
            A backup from before child profiles restores into {playing?.name ?? "the child playing now"}. A newer backup restores every child.
          </p>
        )}
        <ParentArea onExport={props.onExport} onRestoreFile={props.onRestoreFile} onBack={props.onBack} story={props.story} mastered={props.mastered} pickReason={props.pickReason} />
      </Suspense>
    </section>
  );
}
