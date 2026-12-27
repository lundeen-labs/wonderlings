/**
 * The suggested place and the on-ramp offer, for the shell (docs/curriculum/architecture.md §3.3,
 * restored from curriculum wave 0, eaaadd12, without its companion animal).
 *
 *   - The suggestion: one Jungle station glows on the map, chosen by `mastery/pick.ts` from what the
 *     child has shown, the skills due for review and the two places played last. Never a lock, never
 *     spoken; the grown-ups' area shows the reason in plain words.
 *   - The on-ramp: after `ONRAMP_MISSES` first-try misses in a row in a Jungle station, that station's
 *     own animal offers (never forces) the earliest station that teaches a missing prerequisite.
 *
 * The places played last are read once from the newest end of the on-device attempt log (at most 200
 * rows) and then kept up to date as the child plays. Nothing new is saved.
 */

import type { IDBPDatabase } from "idb";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { SkillId } from "../core/types";
import { CONTENT } from "../content/index"; // every served item, to find the place of a logged attempt
import { placeOf } from "../game/guides"; // the place an activity belongs to
import { parseEndlessId } from "../mastery/ladder"; // the place inside an endless item's id
import { ONRAMP_MISSES, onRampPlace, type Pick, suggestPlace } from "../mastery/pick";
import { SKILL_DAG } from "../mastery/dag"; // each skill's label, for the grown-ups' reason
import type { WonderlingsDB } from "../persistence/db";
import type { Region } from "../rewards/catalog";
import { JUNGLE_STATIONS } from "../worldmap/stations"; // the stations the suggestion chooses from, in path order

/** How many of the newest attempts are read at boot to find the places played last. */
const RECENT_SCAN = 200;

/** What the shell hands the hook on each render. */
export interface PlaceSuggestionInput {
  /** The shared database, once it is open (null before). */
  db: IDBPDatabase<WonderlingsDB> | null;
  /** P(known) per skill. */
  pKnown: Readonly<Record<SkillId, number>>;
  /** Skills due for spaced review. */
  due: ReadonlySet<SkillId>;
  /** The place being played, or null on the map. */
  playing: string | null;
}

/** What the shell gets back. */
export interface PlaceSuggestion {
  /** The suggested station and the grown-ups' reason, or null when there is none. */
  pick: Pick | null;
  /** The easier station offered after a run of first-try misses, and the animal that offers it; null otherwise. */
  onRamp: { place: Region; speaker: string } | null;
  /** Record one answer: a first-try miss lengthens the run, a first-try success ends it. */
  noteAnswer: (firstTry: boolean) => void;
  /** The child chose to keep playing here: the run starts again. */
  stay: () => void;
}

/** The two newest distinct places in the attempt log, newest first. */
async function lastPlaces(db: IDBPDatabase<WonderlingsDB>): Promise<string[]> {
  const places: string[] = []; // distinct place ids, newest first
  const byId = new Map(CONTENT.map((item) => [item.id, item])); // look items up by id
  let cursor = await db.transaction("attempts").store.index("byTs").openCursor(null, "prev"); // newest attempt first
  for (let scanned = 0; cursor && places.length < 2 && scanned < RECENT_SCAN; scanned++) {
    const item = byId.get(cursor.value.activityId); // the activity this attempt played
    const place = item ? placeOf(item).place : parseEndlessId(cursor.value.activityId)?.regionId; // and its place (an endless item names its own)
    if (place !== undefined && !places.includes(place)) places.push(place); // keep each place once
    cursor = await cursor.continue(); // the next older attempt
  }
  return places;
}

/** The suggested station, the on-ramp offer, and the two calls that keep them current. */
export function usePlaceSuggestion({ db, pKnown, due, playing }: PlaceSuggestionInput): PlaceSuggestion {
  const [recent, setRecent] = useState<readonly string[]>([]); // the places played last, newest first
  const [misses, setMisses] = useState(0); // first-try misses in a row in the place being played

  useEffect(() => {
    if (!db) return;
    let live = true;
    lastPlaces(db).then(
      (found) => live && setRecent((now) => (now.length > 0 ? now : found)), // a place started meanwhile wins
      () => {}, // no log yet: nothing played
    );
    return () => {
      live = false;
    };
  }, [db]);

  // A place started: it is now the newest played, and its run of misses starts at zero.
  useEffect(() => {
    if (playing === null) return;
    setRecent((r) => [playing, ...r.filter((x) => x !== playing)].slice(0, 2));
    setMisses(0);
  }, [playing]);

  const pick = useMemo(
    () =>
      suggestPlace({
        places: JUNGLE_STATIONS,
        pKnown,
        due,
        recent,
        labelOf: (skill) => (SKILL_DAG[skill]?.label ?? skill).toLowerCase(), // "make ten", not an id
      }),
    [pKnown, due, recent],
  );

  const onRamp = useMemo(() => {
    if (playing === null || misses < ONRAMP_MISSES) return null; // only in a place, after enough misses in a row
    const here = JUNGLE_STATIONS.find((s) => s.id === playing); // a Jungle station (other lands have no on-ramp yet)
    const place = here ? onRampPlace(JUNGLE_STATIONS, here.id, pKnown) : null;
    const offered = place ? JUNGLE_STATIONS.find((s) => s.id === place.id) : undefined;
    return here && offered ? { place: offered, speaker: here.guide } : null; // said by the place's own animal
  }, [playing, misses, pKnown]);

  const noteAnswer = useCallback((firstTry: boolean) => setMisses((n) => (firstTry ? 0 : n + 1)), []);
  const stay = useCallback(() => setMisses(0), []);
  return { pick, onRamp, noteAnswer, stay };
}
