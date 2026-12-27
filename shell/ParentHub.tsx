import { lazy, Suspense } from "react";
import { GearIcon, HostSpeech, jungleButton } from "../game/environment/ui";
import type { SkillId } from "../core/types";
import type { StoryState } from "../story/progress";
import ChildrenCard, { type CardChild } from "../parent/ChildrenCard";
import type { GradePick } from "../persistence/learnerTypes";
import type { OneChildTarget } from "../persistence/transferDevice";
import { useRestoreFlow } from "./useRestoreFlow";

const ParentArea = lazy(() => import("../parent/ParentArea")); // backup, restore, World key
const CoPlayCards = lazy(() => import("../parent/CoPlayCards")); // play-together cards
const GradeQuestion = lazy(() => import("../parent/GradeQuestion")); // once: the grade of a child who plays without one
const RestoreChooser = lazy(() => import("../parent/RestoreChooser")); // an older backup: which child, then confirm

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
  /** Save a child's grade; null is "not now" from the one-time question (the grade stays unpicked, never asked again). */
  onChangeGrade: (id: string, grade: GradePick) => void;
  onExport: () => void;
  /** Restore a read backup: every child (v4, v5), or an older file into the child the grown-up chose. */
  onRestore: (raw: unknown, into?: OneChildTarget) => Promise<void>;
  onBack: () => void;
  story: StoryState;
  mastered: ReadonlySet<SkillId>;
  pickReason?: string;
}

/**
 * The grown-ups' hub, behind the parental gate: settings, the playing child's name, the Children card (add a child,
 * play as another, change a grade), play-together cards, and backup and restore. An older one-child file asks which
 * child it is for (or a new child), then asks the grown-up to confirm, before anything is replaced. A child who
 * already plays without a grade is asked about once, at the top (`parent/GradeQuestion`).
 */
export default function ParentHub(props: ParentHubProps) {
  const { reducedMotion, calm, childName, kids, activeId } = props;
  const restore = useRestoreFlow(props.onRestore);
  const asking = kids.findIndex((k) => k.askGrade); // the first child whose grade the hub asks once, or -1
  if (restore.pending) {
    return (
      <section data-testid="parent-hub" className="mx-auto flex w-full min-w-0 max-w-3xl flex-col items-stretch gap-6">
        <h1 className="jg-plaque m-0 self-center px-8 py-2 text-3xl font-black">Grown-ups</h1>
        <Suspense fallback={null}>
          <RestoreChooser kids={kids} onConfirm={(into) => void restore.confirm(into)} onCancel={restore.cancel} />
        </Suspense>
      </section>
    );
  }
  return (
    <section data-testid="parent-hub" className="mx-auto flex w-full min-w-0 max-w-3xl flex-col items-stretch gap-6">
      <h1 className="jg-plaque m-0 self-center px-8 py-2 text-3xl font-black">Grown-ups</h1>
      <HostSpeech icon={<GearIcon size={84} />} state="welcome" size={120} reducedMotion={reducedMotion} calm={calm} testid="parent-host">
        <p className="m-0 text-xl font-bold leading-snug">
          Hello! Here are little maths games to play together at home, your settings, and a way to back up progress.
        </p>
      </HostSpeech>
      {asking >= 0 && (
        <Suspense fallback={null}>
          <GradeQuestion kid={kids[asking]} index={asking} onAnswer={(grade) => props.onChangeGrade(kids[asking].id, grade)} />
        </Suspense>
      )}
      <button type="button" data-testid="parent-open-settings" data-wiggle="" onClick={props.onOpenSettings} className={`${jungleButton.primary} self-center`}>
        Settings
      </button>
      <button type="button" data-testid="parent-open-name" data-wiggle="" onClick={props.onOpenName} className={`${jungleButton.secondary} self-center`}>
        {childName ? "Change your child's name" : "Add your child's name"}
      </button>
      <ChildrenCard kids={kids} activeId={activeId} onAdd={props.onAddChild} onPlayAs={props.onPlayAs} onChangeGrade={props.onChangeGrade} />
      <Suspense fallback={null}>
        <CoPlayCards />
        <p data-testid="restore-into" className="jg-plaque m-0 px-4 py-2 text-lg font-bold">
          A newer backup restores every child. A backup from before child profiles asks which child it is for first.
        </p>
        {restore.message && (
          <output data-testid="restore-message" aria-live="polite" className="jg-plaque m-0 block px-4 py-2 text-lg font-bold">
            {restore.message}
          </output>
        )}
        <ParentArea onExport={props.onExport} onRestoreFile={(file) => void restore.pickFile(file)} onBack={props.onBack} story={props.story} mastered={props.mastered} pickReason={props.pickReason} />
      </Suspense>
    </section>
  );
}
