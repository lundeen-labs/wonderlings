/**
 * The field journal: one page per land of the saga. Each page shows the land's places, a stamp for
 * every place the child has helped, the friend who lives there with one true thing about the real
 * animal (once the child has met them), the land's souvenir, and how we travel there. Lands
 * still being built show as "coming soon": something to look forward to, never something missing.
 *
 * Everything on it is derived from mastery (`storyState`); the journal stores nothing. State is
 * shown by an icon and a word, never by colour alone.
 */

import { PagedGrid } from "../game/PagedGrid"; // pages with arrows instead of scrolling
import { useState } from "react";
import { Character } from "../game/characters";
import { jungleButton, LockIcon, StarIcon } from "../game/environment/ui";
import { LANDS } from "./lands";
import type { PlaceState, StoryState } from "./progress";
import type { Land } from "./types";

export interface JournalViewProps {
  story: StoryState;
  onBack: () => void;
  reducedMotion?: boolean;
  calmMode?: boolean;
}

const BADGE: Record<PlaceState, string> = {
  helped: "Stamp!",
  open: "Helping now",
  waiting: "Not yet",
  charted: "Coming soon",
};

function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** One place on a land's page: its guide, its name and its badge; the guide's fact is read to a screen reader. */
function PlaceCard({ land, place, story, reducedMotion, calm }: { land: Land; place: Land["places"][number]; story: StoryState; reducedMotion: boolean; calm: boolean }) {
  const state = story.places[place.id]; // helped, open or waiting
  const met = state === "helped" || state === "open"; // the child has met this guide
  return (
    <div data-testid={`journal-place-${place.id}`} data-state={state} className="flex h-full items-center gap-2 rounded-[20px] border-[3px] border-jg-ink bg-white p-2">
      <span aria-hidden="true" className="block shrink-0" style={{ opacity: met ? 1 : 0.55, filter: met ? undefined : "saturate(0.3)" }}>
        {place.guide.sprite ? (
          <Character animal={place.guide.sprite} state="idle" size={56} reducedMotion={reducedMotion} calm={calm} />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-dashed border-jg-ink text-2xl font-black">?</span>
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <strong className="truncate text-base leading-tight">{place.name}</strong>
        <span className="flex items-center gap-1 text-sm font-black">
          {state === "helped" ? <StarIcon size={18} /> : state === "waiting" ? <LockIcon size={16} /> : null}
          {BADGE[state]}
        </span>
        <span className="sr-only">
          {met || land.status === "charted" ? place.guide.name : "A friend is waiting here"}. {met ? place.guide.fact : ""}
        </span>
      </span>
    </div>
  );
}

/** A land's page: its places on pages turned with arrows, and its souvenir. Fits whatever room it is given. */
function LandPage({ land, story, reducedMotion, calm }: { land: Land; story: StoryState; reducedMotion: boolean; calm: boolean }) {
  const helped = story.helpedLands.includes(land.id); // every place in the land helped
  const stamps = land.places.filter((p) => story.places[p.id] === "helped").length; // places helped so far
  return (
    <article data-testid={`journal-land-${land.id}`} className="jg-plaque flex min-h-0 flex-1 flex-col gap-1 px-3 py-2">
      <p className="sr-only">
        {land.status === "charted" ? "This land is still being painted. Coming soon!" : `${stamps} of ${land.places.length} stamps`}. How we travel: {land.vehicle}
      </p>
      <PagedGrid
        items={land.places}
        keyOf={(place) => place.id}
        minCardWidth={170}
        cardHeight={76}
        gap={8}
        noun="places"
        testId={`journal-places-${land.id}`}
        renderItem={(place) => <PlaceCard land={land} place={place} story={story} reducedMotion={reducedMotion} calm={calm} />}
      />
      <p data-testid={`journal-souvenir-${land.id}`} className="m-0 flex items-center justify-center gap-2 text-base font-black">
        {helped ? <StarIcon size={20} /> : <LockIcon size={18} />}
        {helped ? capital(land.souvenir) : <span className="sr-only">Souvenir: help every place to earn {land.souvenir}</span>}
        <span aria-hidden="true">{helped ? "" : capital(land.souvenir)}</span>
      </p>
    </article>
  );
}

export default function JournalView({ story, onBack, reducedMotion = false, calmMode = false }: JournalViewProps) {
  const [landId, setLandId] = useState(story.currentLand.id); // the land on screen
  const index = Math.max(0, LANDS.findIndex((l) => l.id === landId)); // its place in the list
  const land = LANDS[index] ?? LANDS[0];
  const arrow = `${jungleButton.secondary} px-3 disabled:invisible`; // the big land arrows
  const arrowBox = { minWidth: 56, minHeight: 56 }; // a child's smallest target both ways
  return (
    // One screen, no scrolling: a slim header, ◀ land ▶ arrows, then the land's page.
    <section data-testid="journal" aria-labelledby="journal-title" className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-2 text-jg-ink">
      <header className="jg-plaque flex items-center gap-3 px-3 py-1">
        <button type="button" data-testid="journal-back" data-wiggle="" onClick={onBack} className={jungleButton.secondary}>
          <span aria-hidden="true">←</span>
          Back
        </button>
        <h1 id="journal-title" className="m-0 text-2xl font-black">
          My Journal
        </h1>
        <p data-testid="journal-count" className="m-0 ml-auto flex items-center gap-1 text-lg font-black">
          <StarIcon size={20} />
          <span aria-hidden="true">{story.stamps.length}</span>
          <span className="sr-only">
            {story.stamps.length} {story.stamps.length === 1 ? "stamp" : "stamps"}, {story.souvenirs.length}{" "}
            {story.souvenirs.length === 1 ? "souvenir" : "souvenirs"}
          </span>
        </p>
      </header>
      <nav aria-label="Lands" className="flex items-center justify-center gap-2">
        <button type="button" data-testid="journal-prev-land" aria-label="Previous land" disabled={index === 0} onClick={() => setLandId(LANDS[index - 1].id)} className={arrow} style={arrowBox}>
          <svg aria-hidden="true" focusable="false" width={24} height={24} viewBox="0 0 24 24">
            <path d="M15 4 L7 12 L15 20" fill="none" stroke="#2B2340" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h2 data-testid={`journal-tab-${land.id}`} aria-current="page" className="jg-plaque m-0 flex min-w-40 items-center justify-center gap-1 px-4 py-1 text-xl font-black">
          {land.status === "charted" && <LockIcon size={18} />}
          {land.name}
        </h2>
        <button type="button" data-testid="journal-next-land" aria-label="Next land" disabled={index >= LANDS.length - 1} onClick={() => setLandId(LANDS[index + 1].id)} className={arrow} style={arrowBox}>
          <svg aria-hidden="true" focusable="false" width={24} height={24} viewBox="0 0 24 24">
            <path d="M9 4 L17 12 L9 20" fill="none" stroke="#2B2340" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </nav>
      <LandPage land={land} story={story} reducedMotion={reducedMotion} calm={calmMode} />
      <p className="sr-only">Your grown-ups can see your journal too.</p>
    </section>
  );
}
