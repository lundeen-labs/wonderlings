/**
 * The story's shape (design: `docs/design/story-bible.md`). The words in code are stable English
 * ids; the words a child sees are in `terms.ts`.
 *
 *   Saga (the whole Wonderlings story)
 *     Land      a biome with its own painting, vehicle and souvenir   (child word: "land")
 *       Place   one stop on the land's path, with a guide on a stage   (child word: the place's name)
 *         Adventure  the story around one visit to a place: arrive, a need, favours, thanks
 *           Favour   one activity, asked by the guide                 (child word: "help")
 *
 * Progress is never stored here: every story state is derived from skill mastery (`progress.ts`),
 * so the story can never disagree with the learning engine. The only thing saved is which story
 * moments the child has already seen.
 */

import type { Activity, GradeLevel, SkillId } from "../core/types";
import type { AnimalId, CastId } from "../game/characters/types"; // the drawn cast and every animal

/** `open`: playable now (its skills, art and activities ship). `charted`: designed, being built (the child sees it as "being painted"). */
export type LandStatus = "open" | "charted";

export interface Guide {
  /** Who the guide is: its cast id, which sets its voice, personality and (once drawn) its sprite. */
  cast: CastId;
  /** The guide's name ("Shelly the Hermit Crab"), from the roster. */
  name: string;
  /** The real animal, for the field journal. */
  animal: string;
  /** The guide's sprite, present once its frames are drawn (always the same id as `cast`). */
  sprite?: AnimalId;
  /** How the guide talks: one sound and one catchphrase (writing rule 7). */
  sound: string;
  catchphrase: string;
  /** One true thing about the real animal, said in whole numbers and plain words, with its source. */
  fact: string;
  factSource: string;
}

export interface Place {
  /** Stable id: saved progress and the map key on it (the Jungle's are the region ids). */
  id: string;
  name: string;
  /** Grade level assigned to this place (PK–5), sourced from `story/gradeCatalog.ts`. */
  grade: GradeLevel;
  /** Single primary activity type hosted by this place's guide (1-animal = 1-activity-type). */
  activityType: Activity["type"];
  guide: Guide;
  /** The spot painted for the guide to stand on. */
  stage: string;
  /** What in the place is the math: the props the favours are made of. */
  props: string;
  /** The skills practised here, one to five, in teaching order (world-design §3 gives Toucan Treetops five). */
  skills: SkillId[];
  /** The adventure: what the place needs, and what changes when the child has helped. */
  need: string;
  /** Said when the place's skills are all mastered. */
  thanks: string;
  /** The topic card word over the guide's head, after the subject ("Counting", "Rhymes"): world-design §3. */
  topic?: string;
  /**
   * Designed, not playable yet: an area inside an open land whose skills still wait for their
   * activities. Kept optional on the type for backward compatibility; no live place sets it.
   */
  charted?: true;
}

export interface Land {
  id: string;
  /** Order in the saga, from 1. */
  order: number;
  name: string;
  /** Human-readable grade band for this land (e.g. "PK–K", "Grade 1"), sourced from `story/gradeCatalog.ts`. */
  gradeBand: string;
  status: LandStatus;
  /** One line a grown-up reads: what the land teaches. */
  teaches: string;
  /** How Newton and the child travel there (a short, skippable trip). */
  vehicle: string;
  /** The keepsake the land gives when every place in it is helped, as said in a sentence ("a brass bell"); it becomes a part of the Star Rocket. */
  souvenir: string;
  /** Mood colours of the painting (meaning is never carried by colour: Okabe-Ito plus icon and word). */
  palette: string;
  /** What the living painting moves (the shader's effects for this land). */
  ambient: string;
  /** The land's ambient sound bed and motif (audio is behind AUDIO_FEATURE_ENABLED). */
  sound: string;
  /** Said once, when the child first arrives. */
  arrival: string;
  /** Said once, when every place is helped. */
  farewell: string;
  places: Place[];
}

/** Legacy charted skill shape retained so external imports stay typed while all skills live in `SKILL_DAG`. */
export interface ChartedSkill {
  id: SkillId;
  label: string;
  grade: GradeLevel;
  prerequisites: SkillId[];
  gateway?: boolean;
  tool: string;
}

/** One moment of story shown on the map, at most once each. */
export type BeatKind = "prologue" | "arrive_land" | "first_visit" | "place_helped" | "land_helped" | "visit_back";

export interface Beat {
  /** Stable key, saved in `storySeen` once shown. */
  key: string;
  kind: BeatKind;
  landId: string;
  placeId?: string;
  /** Who speaks, in their own voice: any animal in the cast. */
  speaker: CastId;
  /** One to three short lines (writing rules: 4 to 10 words each, present tense, no idioms). */
  lines: string[];
  /** The call and response: what the child is asked to do, and the button word for it. */
  ask?: { say: string; button: string; placeId?: string };
}
