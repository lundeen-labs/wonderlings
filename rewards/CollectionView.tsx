/**
 * Jungle Friends: the collection screen. All nine jungle friends from Tyler's spec (Newton lives at Clean-Up Creek), each with the
 * friendship hearts the child has earned by mastering skills (see `friends.ts`). Friends not met
 * yet are shown too, softly faded, with the words saying how to meet them, so the screen is "who is
 * out there to befriend", never "what you are missing". Tapping a friend makes them wave.
 *
 * The shell owns all state and navigation; this component only renders props.
 */

import { PagedGrid } from "../game/PagedGrid"; // pages with arrows instead of scrolling
import { useShortScreen } from "../game/viewport"; // a sideways phone: shorter cards
import { type CSSProperties, useState } from "react";
import { ANIMALS, Character, type CharacterState } from "../game/characters";
import type { JungleId } from "../game/characters/types"; // a drawn jungle animal (the region guides and friends are all from the Jungle)
import { HeartIcon, jungleButton } from "../game/environment/ui";
import { PALETTE } from "../game/palette";
import { FRIENDS, type Friend, friendshipHearts, PRACTICE } from "./friends";

export interface CollectionViewProps {
  /** Ids of the Wonderlings (one per mastered skill) the child has collected. */
  owned: ReadonlySet<string>;
  /** Return to the previous surface (shell-owned navigation). */
  onBack: () => void;
  reducedMotion?: boolean;
  calmMode?: boolean;
}

const CARD_COLOUR: Record<JungleId, string> = {
  newton: PALETTE.sky,
  beaker: PALETTE.peach,
  rhythm: PALETTE.mint,
  atlas: PALETTE.lavender,
  pixel: PALETTE.aqua,
  palette: PALETTE.lemon,
  zen: PALETTE.peach,
  echo: PALETTE.lightRed,
  sage: PALETTE.golden,
  journey: PALETTE.lavender,
};

function FriendCard({ friend, owned, index, reducedMotion, calm }: { friend: Friend; owned: ReadonlySet<string>; index: number; reducedMotion: boolean; calm: boolean }) {
  const short = useShortScreen(); // a sideways phone, where a row of cards is short
  const info = ANIMALS[friend.animal];
  const hearts = friendshipHearts(friend, owned);
  const max = friend.wonderlingIds.length;
  const met = hearts > 0;
  const [wave, setWave] = useState<{ state: CharacterState; pulse: number }>({ state: "idle", pulse: 0 });

  return (
    <div className="jg-card-in h-full" style={{ "--i": index } as CSSProperties}>
      <button
        type="button"
        data-testid={`friend-${friend.animal}`}
        data-met={met ? "true" : "false"}
        data-hearts={hearts}
        data-wiggle=""
        onClick={() => setWave((w) => ({ state: met ? "celebrate2" : "welcome", pulse: w.pulse + 1 }))}
        className="jg-friend flex h-full w-full cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-[22px] border-[3px] border-jg-ink bg-white p-0 text-center text-jg-ink"
        style={{ boxShadow: "0 6px 0 rgba(43,35,64,0.22)" }}
      >
        <span aria-hidden="true" className="flex w-full justify-center pt-2" style={{ background: CARD_COLOUR[friend.animal], borderBottom: `3px solid ${PALETTE.ink}` }}>
          <span className="block" style={{ filter: met ? undefined : "saturate(0.25) brightness(1.08)", opacity: met ? 1 : 0.75 }}>
            <Character
              animal={friend.animal}
              state={wave.state}
              pulse={wave.pulse}
              size={short ? 52 : 88} // smaller on a sideways phone, so the name and hearts fit under it
              reducedMotion={reducedMotion}
              calm={calm}
              onStateEnd={() => setWave((w) => ({ state: "idle", pulse: w.pulse }))}
            />
          </span>
        </span>
        <span className="flex flex-col items-center gap-0.5 px-2 pb-2">
          <strong className="text-base leading-tight">
            {info.name}
            <span className="sr-only">{info.fullName.slice(info.name.length)}</span>
          </strong>
          <span className="flex flex-wrap items-center justify-center gap-0.5" aria-hidden="true">
            {friend.wonderlingIds.map((id, i) => (
              <HeartIcon key={id} filled={i < hearts} size={18} />
            ))}
          </span>
          <span className="sr-only">
            {met ? `${hearts} of ${max} friendship ${max === 1 ? "heart" : "hearts"}. ${friend.grows}` : `Not met yet. Master ${PRACTICE[friend.wonderlingIds[0]]} to meet ${info.name}.`}
          </span>
        </span>
      </button>
    </div>
  );
}

export default function CollectionView({ owned, onBack, reducedMotion = false, calmMode = false }: CollectionViewProps) {
  const met = FRIENDS.filter((f) => friendshipHearts(f, owned) > 0).length;
  return (
    // One screen, no scrolling: a slim header, then the friends on pages the child turns with the arrows.
    <section data-testid="collection" aria-labelledby="jungle-friends-title" className="relative mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-2 text-jg-ink">
      <header className="jg-plaque flex items-center gap-3 px-3 py-1">
        <button type="button" data-testid="collection-back" data-wiggle="" onClick={onBack} className={jungleButton.secondary}>
          <span aria-hidden="true">←</span>
          Back
        </button>
        <h1 id="jungle-friends-title" className="m-0 text-2xl font-black">
          Jungle Friends
        </h1>
        <p data-testid="collection-count" className="m-0 ml-auto flex items-center gap-1 text-lg font-black">
          <HeartIcon filled size={22} />
          <span aria-hidden="true">{met}</span>
          <span className="sr-only">{met} of {FRIENDS.length} friends met</span>
        </p>
      </header>
      <p className="sr-only">Every skill you master grows a friendship by one heart. Tap a friend to say hi!</p>
      <PagedGrid
        items={FRIENDS}
        keyOf={(friend) => friend.animal}
        minCardWidth={128}
        cardHeight={156}
        noun="friends"
        testId="friends-grid"
        renderItem={(friend, index) => <FriendCard friend={friend} owned={owned} index={index} reducedMotion={reducedMotion} calm={calmMode} />}
      />
    </section>
  );
}
