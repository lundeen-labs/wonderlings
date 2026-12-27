/**
 * Whether a child still owes the warm-up, kept apart from `placement.ts` so the shell can ask at boot without
 * loading the warm-up's questions and place rows (they come with the warm-up screen).
 */

/** What the shell knows at boot when deciding whether to run the warm-up. */
export interface FirstLaunchFacts {
  placementDone: boolean;
  warmupDone?: boolean; // the learner row's warmupDone.math (step 3)
  masteryRows: number;
  attempts: number;
}

/**
 * First launch only: run the warm-up when placement has not been done (nor math's warm-up) AND the learner has
 * no mastery rows AND no attempts. Any mastery row or attempt means an existing learner (including one from
 * before the warm-up existed), who counts as placed whatever the stored flag says.
 */
export function needsPlacement(f: FirstLaunchFacts): boolean {
  return !f.placementDone && f.warmupDone !== true && f.masteryRows === 0 && f.attempts === 0;
}
