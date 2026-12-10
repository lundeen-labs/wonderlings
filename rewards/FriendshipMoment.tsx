/**
 * The friendship moment: shown when a skill is mastered. The station's guide plays its biggest
 * celebration (the spec's level 3, with confetti), alone: no other animal flies in from elsewhere
 * (Journey the Butterfly lives in Butterfly Meadow only, 2026-12-10), and the words say which friendship grew and what the child did to grow it (process praise: the
 * practising, never "you're so clever").
 */

import { useEffect, useState } from "react";
import { SHOW_PLAY_GUIDES } from "../core/constants";
import { ANIMALS, Character } from "../game/characters";
import { HeartIcon } from "../game/environment/ui";
import type { Wonderling } from "./catalog";
import { FRIENDS, friendshipHearts, guideForWonderling, PRACTICE } from "./friends";

export interface FriendshipMomentProps {
  /** The Wonderlings (one per skill) just earned; the first one's guide celebrates. */
  earned: readonly Wonderling[];
  /** Everything owned now, including `earned`. */
  owned: ReadonlySet<string>;
  reducedMotion?: boolean;
  calmMode?: boolean;
}

function concept(m: Wonderling): string {
  return PRACTICE[m.id] ?? m.concept.toLowerCase();
}

/** The two sentences of the moment, also used by the tests. */
export function friendshipWords(earned: readonly Wonderling[], owned: ReadonlySet<string>): { headline: string; praise: string } {
  const first = earned[0];
  const animal = guideForWonderling(first);
  const friend = FRIENDS.find((f) => f.animal === animal);
  const hearts = friend ? friendshipHearts(friend, owned) : 1;
  const name = ANIMALS[animal].name;
  const headline = hearts <= 1 ? `${name} is your friend now!` : `You and ${name} are even closer friends!`;
  const practised = earned.map(concept).join(" and ");
  return { headline, praise: `You kept practising ${practised} until you knew it.` };
}

/** How long the new-friend card stays over the top of the screen before it tucks away. */
export const FRIENDSHIP_SHOW_MS = 4500;

export function FriendshipMoment({ earned, owned, reducedMotion, calmMode }: FriendshipMomentProps) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    setShown(true);
    if (earned.length === 0) return;
    const id = setTimeout(() => setShown(false), FRIENDSHIP_SHOW_MS);
    return () => clearTimeout(id);
  }, [earned]);
  if (earned.length === 0 || !shown) return null;
  const animal = guideForWonderling(earned[0]);
  const { headline, praise } = friendshipWords(earned, owned);
  return (
    <output
      data-testid="celebration"
      data-animal={animal}
      // Floats over the top of the screen instead of pushing the board down under the child's finger.
      className="jg-pop jg-plaque pointer-events-none fixed inset-x-4 top-3 z-40 mx-auto flex max-w-3xl items-center gap-4 px-4 py-3"
    >
      {SHOW_PLAY_GUIDES && (
        <span aria-hidden="true" data-testid="celebration-figures" className="relative block shrink-0" style={{ width: 120, height: 120 }}>
          <Character animal={animal} state="celebrate3" size={120} reducedMotion={reducedMotion} calm={calmMode} />
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex items-center gap-2 text-2xl font-black leading-tight">
          <HeartIcon filled size={28} />
          {headline}
        </span>
        <span className="text-lg font-bold leading-snug">{praise}</span>
      </span>
    </output>
  );
}
