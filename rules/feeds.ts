/**
 * What each kind of answer feeds (design section 3.13, step 3): the place's level window, BKT, the step-one
 * range and the check schedule. Elo and the attempt log take every kind. A thinking question is a practice
 * question with a "why" line: its board answer still teaches the engine, it only never moves the level
 * (build brief: "They never move the level up or down"). Godot mirrors this table (`PlayBook.FEEDS`); the
 * shared cases hold both to it.
 */

import type { AttemptKind } from "../core/types";

/** One kind's feeds: the level window, BKT, the step-one range, the check schedule. */
export interface Feeds {
  level: boolean;
  bkt: boolean;
  range: boolean;
  checks: boolean;
}

export const FEEDS: Readonly<Record<AttemptKind, Feeds>> = {
  practice: { level: true, bkt: true, range: true, checks: true },
  review: { level: false, bkt: true, range: true, checks: true },
  check: { level: false, bkt: true, range: false, checks: true },
  twin: { level: false, bkt: true, range: false, checks: false },
  thinking: { level: false, bkt: true, range: true, checks: true },
  round: { level: false, bkt: true, range: false, checks: false },
  warmup: { level: false, bkt: false, range: false, checks: false },
};

/** The feeds of one kind of answer; an unknown kind feeds as practice. */
export function feedsFor(kind: string): Feeds {
  return (FEEDS as Record<string, Feeds>)[kind] ?? FEEDS.practice;
}
