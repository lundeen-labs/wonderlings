import type { ReactNode } from "react";
import { type JungleVariant, REGION_VARIANT } from "../game/environment";
import type { LadderState } from "../mastery/ladder";
import { FriendshipMoment } from "../rewards/FriendshipMoment";
import type { Wonderling } from "../rewards";
import { openPlaceById } from "../story/lands"; // a place outside the Jungle, for its land's painting
import { landMap, landMapUrl } from "../world/landMaps"; // whether a land has its painted map, and its painting
import { LevelBanner } from "./LevelBanner"; // the endless-play cue on the play screen
import { OnRampOffer, type OnRampOfferProps } from "./OnRampOffer"; // the on-ramp offer card

/**
 * Where the play screen stands (split from `App.tsx`): the child's chosen background when there is one, else its
 * place's own painting (`variant`), and a place in another land (the Coral Reef) on that land's painting.
 */
export function playBackdrop(regionId: string | null, picked: boolean): { variant: JungleVariant | undefined; backdrop: ReactNode } {
  const variant = picked ? undefined : (regionId && REGION_VARIANT[regionId]) || "journey";
  const awayLand = !picked && regionId && !REGION_VARIANT[regionId] ? openPlaceById(regionId)?.land.id : undefined;
  const style = awayLand ? { backgroundImage: `url(${landMapUrl(awayLand)})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined;
  const backdrop = awayLand && landMap(awayLand) ? <div aria-hidden="true" data-testid="land-backdrop" data-land={awayLand} className="absolute inset-0" style={style} /> : undefined;
  return { variant, backdrop };
}

export interface PlayOverlaysProps {
  ladder: LadderState | null;
  /** The thinking line over the board (`usePlayRules`). */
  caption: ReactNode;
  earned: Wonderling[];
  owned: ReadonlySet<string>;
  reducedMotion: boolean;
  calm: boolean;
  onRamp: OnRampOfferProps["offer"];
  speak: boolean;
  onGo: (placeId: string) => void;
  onStay: () => void;
}

/** What floats over the play screen (split from `App.tsx`): the endless-play cue, the thinking line, a friend earned, the on-ramp offer. */
export function PlayOverlays({ ladder, caption, earned, owned, reducedMotion, calm, onRamp, speak, onGo, onStay }: PlayOverlaysProps) {
  return (
    <>
      <LevelBanner ladder={ladder} /> {/* endless play past mastery: a calm cue, never a count */}
      {caption} {/* step 3: about 1 question in 5 asks the child to think, read aloud by the place's animal */}
      <FriendshipMoment earned={earned} owned={owned} reducedMotion={reducedMotion} calmMode={calm} />
      <OnRampOffer offer={onRamp} speak={speak} onGo={onGo} onStay={onStay} />
    </>
  );
}
