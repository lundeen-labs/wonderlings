# Placement Warm-Up

The silent first-launch warm-up for math (step 3): a six-question staircase that finds where a new child starts, without telling the child right or wrong, showing a score or a level, or timing anything. There is no companion: the narrator says hello and goodbye, and each question is asked by the animal of the place it belongs to.

## Inventory

- `placement.ts`, `placement.test.ts` — the warm-up's questions by level (`WARMUP_ITEMS`, Jungle items only), the staircase over `rules/warmup.ts` (`startWarmup`, `warmupItem`, `answerWarmup`), the Jungle's skills with their row grades (`jungleSkills`, from `story/activities/placeRows.json`), the probably-known seeds (`placementSeeds`) and `finishWarmup` (math's start level and `warmupDone` on the learner row, the answers as `warmup` attempts, the seeds at P(known) 0.6 with a spot question due now), plus the score-free acknowledgements.
- `firstLaunch.ts` — `needsPlacement`, the first-launch decision the shell makes at boot, kept apart so boot does not load the warm-up's questions.
- `PlacementView.tsx`, `PlacementView.test.tsx` — the warm-up screen: starts from the grade the grown-up picked ("not sure" plays as 1st), one answer per question, the same warm words after every answer, a big Skip button on every screen; reports where the staircase ended and the answers to the shell.

## Progress Log

### 2026-12-27 (step 3)
- The four gateway gates are replaced by the six-question staircase (half a grade below the grade picked, a grade per step until the first turn, then half a grade); play starts one notch below where it ends. Skills wholly below the start are probably known (0.6, one spot question). Reading and science have no warm-up items yet.

### 2026-12-10
- Added folder README and inventory for `placement/`.
