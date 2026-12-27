/**
 * The on-ramp offer card (docs/curriculum/architecture.md §3.3, step 3, restored from curriculum wave 0):
 * after a run of first-try misses, the animal of the place being played offers an easier place. Two
 * answers, both kind: go there, or keep playing here (staying is never punished; the run starts again).
 * The card is an `<output>`, announced politely and never a dialog that traps focus. The offer is said
 * once per offered place, in that animal's own voice, when sound is on.
 */

import { useEffect } from "react";
import { speakText } from "../audio/narration"; // says one line in a character's voice (the device voice until it is recorded)
import { jungleButton } from "../game/environment/ui";
import { onRampLine } from "../mastery/pick"; // "Want to try Banana Grove for a bit?"

export interface OnRampOfferProps {
  /** The offered place, and the animal of the place being played who offers it; null hides the card. */
  offer: { place: { id: string; name: string }; speaker: string } | null;
  /** Whether lines are spoken (sound on). */
  speak: boolean;
  /** Go to the offered place. */
  onGo: (placeId: string) => void;
  /** Keep playing here. */
  onStay: () => void;
}

/** The offer card, or nothing when no place is offered. */
export function OnRampOffer({ offer, speak, onGo, onStay }: OnRampOfferProps) {
  const placeId = offer?.place.id ?? null; // say the line once per offered place
  const line = offer ? onRampLine(offer.place.name) : "";
  const speaker = offer?.speaker ?? "";
  useEffect(() => {
    if (placeId === null || !speak) return;
    void speakText(line, speaker); // the place's own animal says the offer
  }, [placeId, speak, line, speaker]);
  if (!offer) return null;
  return (
    <output
      data-testid="onramp-offer"
      className="jg-plaque absolute left-1/2 top-14 z-40 flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col items-center gap-2 px-4 py-3 text-center"
    >
      <p className="m-0 text-lg font-black">{line}</p>
      <div className="flex w-full gap-2">
        <button type="button" data-testid="onramp-go" data-wiggle="" className={`${jungleButton.primary} flex-1`} onClick={() => onGo(offer.place.id)}>
          Yes, let&apos;s go
        </button>
        <button type="button" data-testid="onramp-stay" data-wiggle="" className={`${jungleButton.secondary} flex-1`} onClick={onStay}>
          Keep playing here
        </button>
      </div>
    </output>
  );
}
