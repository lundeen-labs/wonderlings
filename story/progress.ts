/**
 * Where the child is in the story, derived from skill mastery and nothing else (so the story can
 * never disagree with the learning engine), and which story moment is due on the map.
 *
 * Place states: `helped` (every skill mastered: a stamp), `open` (at least one skill has all its
 * prerequisites mastered: the map's own unlock rule), `waiting` (locked), `charted` (its land is
 * still being built, or the place is a charted area of an open land). A land is helped when every
 * live place in it is: a charted area (`Place.charted`) counts toward nothing until it ships.
 *
 * Story moments (beats), shown one at a time on the map, each once:
 *   prologue      Newton tells why the Wonderlings are hiding and points at the first place.
 *   arrive_land   arriving in a newly opened land (after the Jungle).
 *   place_helped  the guide says thank you, the story is saved, Newton points onward.
 *   land_helped   the souvenir, and a glimpse of the next land's vehicle.
 *   visit_back    a friend shares warm news when a mastered skill is due for review
 *                 (never parasocial pressure or "you forgot"); keyed by day, so at most one a day.
 * Mastery decides the order; nothing is gated by time, and nothing is lost by skipping a moment.
 */

import { MASTERY_THRESHOLD } from "../core/constants";
import type { SkillId } from "../core/types";
import type { CastId } from "../game/characters/types"; // any animal, each with its own voice
import { SKILL_DAG } from "../mastery/dag";
import { LANDS, livePlaces } from "./lands"; // the World's lands, and the filter that skips charted areas
import type { Beat, Land, Place } from "./types";

export type PlaceState = "helped" | "open" | "waiting" | "charted";

export interface StoryInput {
  /** P(known) per skill. */
  pKnown: Readonly<Record<SkillId, number>>;
  /** Mastered skills now due for review (mastery/retention.ts `isDueForReview`). */
  dueReview?: ReadonlySet<SkillId>;
  /**
   * Skills mastered at some point (their Wonderling is in the collection). P(known) can dip below the
   * mastery bar after one review slip; a stamp, once earned, is never taken back.
   */
  earned?: ReadonlySet<SkillId>;
  /** The grown-up's "unlock all" setting opens every place of an open land. */
  bypassLocks?: boolean;
  /** Today's date as YYYY-MM-DD, for the once-a-day review visit. */
  today?: string;
}

export interface StoryState {
  places: Record<string, PlaceState>;
  /** Lands whose places are all helped. */
  helpedLands: string[];
  /** The land the child is in: the first open land not yet helped (the last open one when all are). */
  currentLand: Land;
  /** Places with a stamp, in story order. */
  stamps: string[];
  /** Souvenirs earned, in story order. */
  souvenirs: string[];
}

export function masteredSkills(pKnown: Readonly<Record<SkillId, number>>): Set<SkillId> {
  return new Set(Object.entries(pKnown).filter(([, p]) => p >= MASTERY_THRESHOLD).map(([s]) => s));
}

function skillOpen(skill: SkillId, mastered: ReadonlySet<SkillId>): boolean {
  const node = SKILL_DAG[skill];
  return node !== undefined && node.prerequisites.every((p) => mastered.has(p));
}

export function placeState(land: Land, place: Place, mastered: ReadonlySet<SkillId>, bypassLocks = false): PlaceState {
  if (land.status !== "open" || place.charted) return "charted"; // a land being built, or a designed area not playable yet
  if (place.skills.length > 0 && place.skills.every((s) => mastered.has(s))) return "helped";
  if (bypassLocks || place.skills.some((s) => skillOpen(s, mastered))) return "open";
  return "waiting";
}

export function storyState(input: StoryInput, lands: readonly Land[] = LANDS): StoryState {
  const mastered = masteredSkills(input.pKnown);
  for (const s of input.earned ?? []) mastered.add(s);
  const places: Record<string, PlaceState> = {};
  const helpedLands: string[] = [];
  const stamps: string[] = [];
  const souvenirs: string[] = [];
  for (const land of lands) {
    for (const p of land.places) {
      places[p.id] = placeState(land, p, mastered, input.bypassLocks);
      if (places[p.id] === "helped") stamps.push(p.id);
    }
    const live = livePlaces(land); // the places that count: charted areas never do
    if (land.status === "open" && live.length > 0 && live.every((p) => places[p.id] === "helped")) {
      helpedLands.push(land.id);
      souvenirs.push(land.souvenir);
    }
  }
  const open = lands.filter((l) => l.status === "open");
  const currentLand = open.find((l) => !helpedLands.includes(l.id)) ?? open[open.length - 1] ?? lands[0];
  return { places, helpedLands, currentLand, stamps, souvenirs };
}

const speakerOf = (place: Place): CastId => place.guide.cast; // the place's own guide, in its own voice

/** The next place in story order that is open and not yet helped. */
function nextOpenPlace(state: StoryState, lands: readonly Land[]): Place | undefined {
  for (const land of lands) for (const p of land.places) if (state.places[p.id] === "open") return p;
  return undefined;
}

/** The local calendar day, YYYY-MM-DD, for the once-a-day review visit. */
export function localDay(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Every story moment that is due now, in the order they should be shown. */
export function dueBeats(input: StoryInput, lands: readonly Land[] = LANDS): Beat[] {
  const state = storyState(input, lands);
  const beats: Beat[] = [];
  const first = lands[0];
  const firstPlace = nextOpenPlace(state, lands);
  beats.push({
    key: "prologue",
    kind: "prologue",
    landId: first.id,
    speaker: "newton",
    lines: [
      "Hello, explorer! I'm Newton.",
      "A big storm blew the Wonderlings out of the sky.",
      "They are hiding all over the jungle.",
      firstPlace ? `${firstPlace.guide.name.split(" ")[0]} needs help. Then a Wonderling can come home!` : "Every friend helps a Wonderling come home!",
    ],
    ...(firstPlace ? { ask: { say: `Tap ${firstPlace.name} to help!`, button: "Let's go!", placeId: firstPlace.id } } : {}),
  });

  for (const land of lands) {
    if (land.status !== "open") continue;
    const before = lands.find((l) => l.order === land.order - 1);
    if (land.order > first.order && before && state.helpedLands.includes(before.id)) {
      beats.push({
        key: `arrive_land:${land.id}`,
        kind: "arrive_land",
        landId: land.id,
        speaker: "newton",
        lines: [land.arrival],
      });
    }
    for (const place of land.places) {
      if (state.places[place.id] !== "helped") continue;
      const next = nextOpenPlace(state, lands);
      beats.push({
        key: `place_helped:${place.id}`,
        kind: "place_helped",
        landId: land.id,
        placeId: place.id,
        speaker: speakerOf(place),
        lines: [place.thanks, `We saved this adventure at ${place.name}!`],
        ...(next ? { ask: { say: `${next.guide.name.split(" ")[0]} needs you next, at ${next.name}.`, button: "Let's go!", placeId: next.id } } : {}),
      });
    }
    if (state.helpedLands.includes(land.id)) {
      const after = lands.find((l) => l.order === land.order + 1);
      beats.push({
        key: `land_helped:${land.id}`,
        kind: "land_helped",
        landId: land.id,
        speaker: "newton",
        lines: [
          land.farewell,
          `You earned ${land.souvenir}!`,
          ...(after ? [after.status === "open" ? `${after.name} is ready for us.` : `${after.name} is being painted for us now.`] : []),
        ],
      });
    }
  }

  // At most one review visit a day: the first place (story order) with a skill due for review.
  if (input.dueReview && input.dueReview.size > 0 && input.today) {
    const place = lands
      .filter((l) => l.status === "open")
      .flatMap(livePlaces) // only places that play today can ask the child back
      .find((p) => p.skills.some((s) => input.dueReview?.has(s)));
    if (place) {
      const land = lands.find((l) => l.places.includes(place));
      beats.push({
        key: `visit_back:${input.today}`,
        kind: "visit_back",
        landId: land?.id ?? first.id,
        placeId: place.id,
        speaker: speakerOf(place),
        lines: [`${place.guide.sound} Something new is ready at ${place.name}!`, `Shall we play at ${place.name}?`],
        ask: { say: `Tap ${place.name} to visit.`, button: "Let's visit!", placeId: place.id },
      });
    }
  }
  return beats;
}

/** The one story moment to show now: the first due beat the child has not seen. */
export function nextBeat(input: StoryInput, seen: ReadonlySet<string>, lands: readonly Land[] = LANDS): Beat | null {
  return dueBeats(input, lands).find((b) => !seen.has(b.key)) ?? null;
}

/** What a story moment says aloud: its lines, then its ask. */
export function beatSpeech(beat: Beat): string {
  return [...beat.lines, ...(beat.ask ? [beat.ask.say] : [])].join(" ");
}

/**
 * Every story moment the open lands can show, for the narration renderer: each combination of
 * helped places (with and without the grown-up's unlock), and a review visit to each place. The
 * moments are built by the same `dueBeats`, so what is rendered is exactly what is said.
 */
export function allStoryBeats(lands: readonly Land[] = LANDS): Beat[] {
  const openLands = lands.filter((l) => l.status === "open");
  const openPlaces = openLands.flatMap(livePlaces);
  const byKey = new Map<string, Beat>();
  const record = (beats: readonly Beat[]) => {
    for (const beat of beats) byKey.set(`${beat.speaker}|${beatSpeech(beat)}`, beat);
  };

  // Fresh state prologue and review-visit prompt for each live place.
  record(dueBeats({ pKnown: {} }, lands));
  for (const place of openPlaces) {
    record(dueBeats({ pKnown: {}, dueReview: new Set(place.skills), today: "day" }, lands));
    record(dueBeats({ pKnown: {}, bypassLocks: true, dueReview: new Set(place.skills), today: "day" }, lands));
  }

  // Each individual place helped (both locked and bypassed progression).
  for (const place of openPlaces) {
    const pKnown = Object.fromEntries(place.skills.map((s) => [s, 0.99]));
    record(dueBeats({ pKnown }, lands));
    record(dueBeats({ pKnown, bypassLocks: true }, lands));
  }

  // Cumulative land-by-land completion covers land_helped and arrive_land beats in O(lands).
  const cumulative: Record<SkillId, number> = {};
  for (const land of openLands) {
    for (const place of livePlaces(land)) {
      for (const s of place.skills) cumulative[s] = 0.99;
    }
    record(dueBeats({ pKnown: { ...cumulative } }, lands));
  }

  return [...byKey.values()];
}
