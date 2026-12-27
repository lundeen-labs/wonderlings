import { useEffect } from "react";
import { SHOW_PLAY_GUIDES } from "../core/constants";
import type { Activity, CpaLevel } from "../core/types";
import type { ResolvedHint } from "../content/hintLibrary";
import type { Correction } from "../content/misconceptions";
import type { AnimalId } from "../game/characters";
import { PropIcon } from "../game/art";
import type { PieceSkin } from "../game/story";
import { isSpatialActivity } from "../manipulatives/abstractSentence";
import type { Offer } from "../rules/miss";
import { CalmBreath } from "./feedback/CalmBreath"; // the third-miss breath, offered by the place's guide
import { CorrectionPanel } from "./feedback/CorrectionPanel";
import { WorkedTwin } from "./feedback/WorkedTwin"; // the hint panel, working a similar question after a second miss
import { offerLine } from "./offerLines";

/** What "Show me with ..." offers, by the concrete story prop. */
const CONCRETE_NOUN: Partial<Record<PieceSkin, string>> = {
  banana: "bananas",
  coconut: "coconuts",
  nut: "nuts",
  bamboo: "bamboo and nuts",
  frog: "Rhythm",
  stone: "stones",
  inky: "Inky's pearls",
};

/** The look of the bubble's offer buttons (56 px tall, a strong border, never colour alone). */
const OFFER_BUTTON =
  "flex min-h-14 cursor-pointer items-center gap-2 self-start rounded-2xl border-[3px] border-jg-ink bg-jg-mint px-4 py-2 font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-150 hover:scale-105 active:translate-y-1";

export interface HintBubbleProps {
  activity: Activity;
  correction?: Correction;
  hint: ResolvedHint | null;
  /** The worked rung is about a near twin, not the child's own question. */
  twin: boolean;
  /** Bumps on every new hint, so the panel speaks again. */
  serial: number;
  audioEnabled: boolean;
  speak?: (text: string) => void;
  misses: number;
  guide: AnimalId;
  motion: boolean;
  cpaLevel: CpaLevel;
  /** The story's concrete prop, for "Show me with ...". */
  prop: PieceSkin;
  /** The offer this miss brought (picture version or the skill underneath), or null. */
  offer: Offer;
  /** Show the board at a stage nearer objects (the picture version, or real things). */
  onStage: (level: CpaLevel) => void;
  /** Take the skill underneath. */
  onTakeUnderneath?: () => void;
}

/** "Show me with ...": the tap back to objects, in the hint bubble and under the task. */
export function ObjectsButton({ prop, offered, onClick }: { prop: PieceSkin; offered?: boolean; onClick: () => void }) {
  return (
    <button type="button" data-testid="drop-to-concrete" data-offered={offered ? "true" : undefined} onClick={onClick} className={OFFER_BUTTON}>
      <PropIcon skin={prop} size={26} figures={SHOW_PLAY_GUIDES} />
      Show me with {CONCRETE_NOUN[prop] ?? "real things"}
    </button>
  );
}

/** Whether the board can go back to objects from the stage on screen. */
export function canDropToObjects(activity: Activity, cpaLevel: CpaLevel): boolean {
  return cpaLevel !== "concrete" && (isSpatialActivity(activity) || activity.type === "fact_recall");
}

/**
 * The hint bubble after a miss: the correction and/or the hint rung, the guide's breath after a third miss, the
 * "Show me with ..." tap back to objects, and the offer after misses on two different questions (step 3): the
 * picture version, then real things, then "Try an easier one" (the skill underneath). The place's animal says the
 * offer once. Split from `ActivityPlayer.tsx`.
 */
export function HintBubble(props: HintBubbleProps) {
  const { activity, correction, hint, twin, serial, audioEnabled, speak, misses, guide, motion, cpaLevel, prop, offer, onStage, onTakeUnderneath } = props;
  const line = offerLine(offer);
  useEffect(() => {
    if (line && speak) speak(line);
  }, [line, speak]);
  const canDrop = canDropToObjects(activity, cpaLevel);
  const offersPictures = offer?.kind === "picture" && offer.level === "pictorial" && cpaLevel === "abstract";
  const offersObjects = offer?.kind === "picture" && offer.level === "concrete";
  return (
    <>
      {correction && <CorrectionPanel correction={correction} audioEnabled={audioEnabled} onSpeak={speak} />}
      {hint && <WorkedTwin twin={twin} key={serial} hint={hint} audioEnabled={audioEnabled} onSpeak={correction ? undefined : speak} onReplay={speak ? () => speak(correction ? `${correction.speech} ${hint.speech}` : hint.speech) : undefined} />}
      {misses >= 3 && <CalmBreath speaker={guide} motion={motion} />}
      {line && <p data-testid="offer-line" className="m-0 font-bold text-jg-ink">{line}</p>}
      {offersPictures && (
        <button type="button" data-testid="offer-pictures" onClick={() => onStage("pictorial")} className={OFFER_BUTTON}>
          Show me with pictures
        </button>
      )}
      {canDrop && <ObjectsButton prop={prop} offered={offersObjects} onClick={() => onStage("concrete")} />}
      {offer?.kind === "underneath" && onTakeUnderneath && (
        <button type="button" data-testid="offer-underneath" onClick={onTakeUnderneath} className={OFFER_BUTTON}>
          Try an easier one
        </button>
      )}
    </>
  );
}
