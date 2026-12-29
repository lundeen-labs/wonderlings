/**
 * Tiny zero-content-import placement boot rule so the app entry chunk never
 * pulls `content/index.ts` just to decide whether to show the warm-up.
 */

/** What the shell knows at boot when deciding whether to run the warm-up. */
export interface FirstLaunchFacts {
  placementDone: boolean;
  masteryRows: number;
  attempts: number;
}

/**
 * First launch only: run the warm-up when placement has not been done AND the
 * learner has no mastery rows AND no attempts. Any mastery row or attempt means an
 * existing learner (including one from before the warm-up existed), who counts as
 * placed whatever the stored flag says.
 */
export function needsPlacement(f: FirstLaunchFacts): boolean {
  return !f.placementDone && f.masteryRows === 0 && f.attempts === 0;
}
