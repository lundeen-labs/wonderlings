import type { AnimalId } from "../game/characters";
import { HostSpeech, jungleButton } from "../game/environment/ui";
import { SHOW_PLAY_GUIDES } from "../core/constants";

/** Props: the animal of the place the child tapped (none known: no animal), motion settings and the way home. */
export interface EmptyPlaceProps {
  placeAnimal?: AnimalId;
  reducedMotion: boolean;
  calm: boolean;
  onHome: () => void;
}

/** The words of a place with nothing to play right now, said by the place's own animal, and the way back to the map. */
export function EmptyPlace({ placeAnimal, reducedMotion, calm, onHome }: EmptyPlaceProps) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6">
      <HostSpeech animal={placeAnimal ?? "beaker"} state="celebrate1" reducedMotion={reducedMotion} calm={calm} figure={SHOW_PLAY_GUIDES && placeAnimal !== undefined}>
        <output className="block text-xl font-bold leading-snug">
          Nothing to practise here right now. Come back later and there will be more to review!
        </output>
      </HostSpeech>
      <button type="button" data-wiggle="" onClick={onHome} className={jungleButton.primary}>
        Back to the map
      </button>
    </div>
  );
}
