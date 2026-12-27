import { type ReactNode, type RefObject, useCallback, useState } from "react";
import { speakText } from "../audio/narration";
import type { Activity, CpaLevel } from "../core/types";
import { hintVoiceFor } from "../game/guides"; // the place's own animal reads, offers and counts
import type { Offer } from "../rules/miss";
import type { Session } from "./session";
import { RoundCard } from "./RoundCard";
import { ThinkingCaption } from "./ThinkingCaption";

/** What the play screen hands `ActivityPlayer` from the step 3 rules, and the thinking line over the board. */
export interface PlayRules {
  cpaStage?: CpaLevel;
  offerFor: (cpaNow: CpaLevel) => Offer;
  onTakeUnderneath: () => void;
  aside: ReactNode;
  thenSay?: string;
  caption: ReactNode;
}

/**
 * The step 3 rules on the play screen (split from `App.tsx`): the object-picture-number stage the session picked,
 * the offer after misses on two different questions and taking the skill underneath, the practice-round card in
 * the words row, and the thinking line, read aloud by the place's animal (K-1 after the ask, 2-5 when asked).
 * `advance` shows the session's next question after the session moved on by itself.
 */
export function usePlayRules(sessionRef: RefObject<Session | null>, activity: Activity | null, audio: boolean, advance: () => void): PlayRules {
  const [, redraw] = useState(0);
  const s = sessionRef.current;
  const info = s?.served() ?? null;
  const voice = activity ? hintVoiceFor(activity) : "narrator";
  const speak = useCallback((text: string) => void speakText(text, voice), [voice]);
  const thinking = info?.thinking;
  const round = s?.round() ?? { offer: null, active: false, done: null };
  const answerRound = (yes: boolean) => {
    s?.answerRound(yes);
    if (yes) advance();
    else redraw((n) => n + 1);
  };
  const seen = () => {
    s?.seenRoundCount();
    redraw((n) => n + 1);
  };
  return {
    ...(info ? { cpaStage: info.cpa } : {}),
    offerFor: (cpaNow) => s?.offerOnMiss(cpaNow) ?? null,
    onTakeUnderneath: () => void s?.takeUnderneath().then(advance, advance),
    aside: round.active ? null : <RoundCard offer={round.offer} done={round.done} speak={audio ? speak : undefined} onAnswer={answerRound} onSeen={seen} />,
    ...(audio && thinking?.readAloud === "always" ? { thenSay: thinking.line } : {}),
    caption: <ThinkingCaption thinking={thinking} onHear={audio ? speak : undefined} />,
  };
}
