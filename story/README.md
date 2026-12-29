# Saga Story, Lands & Progression

Authoritative 14-land curriculum map, narrative prose, frozen child vocabulary, field journal view, and skill-derived progression state.

## Inventory

- `types.ts` — TypeScript structures matching the story bible across math, reading, and science lands (`gradeBand`, `grade`, `activityType`).
- `gradeCatalog.ts` — PK–5 land grade bands, 64-place grade/cast/activityType table (strict 1-animal = 1-activity-type), `gradeBadgeLabel`, and `applyGradeCatalog`.
- `terms.ts` — Frozen UI terminology ensuring consistent naming across lands and tests.
- `lands.ts` — Full 14-land specification (all 14 lands and 64 places open, grade-ordered PK→5).
- `skills.ts` — Legacy `CHARTED_SKILLS` empty compatibility export after promoting all skills into `mastery/dag.ts`.
- `progress.ts`, `story.test.ts` — Pure derivation of story progress strictly from `mastery/` BKT state plus parity checks against `rewards/` and `mastery/`.
- `JournalView.tsx`, `StoryMoment.tsx`, `StoryViews.test.tsx` — Field journal and character story-moment UI overlays.

## Tried, Superseded & Do-Not-Duplicate

- **Per-Test 15 s Timeouts (Superseded 2026-12-25)**: A temporary 15,000 ms timeout added to `story.test.ts` during parallel CPU-contention triage was reverted once `testTimeout: 15_000` was set globally in `vite.config.ts`. Do not add redundant per-test timeouts unless a test exceeds 15 s standalone.

## Progress Log

### 2026-12-28
- Added `gradeCatalog.ts` and extended `types.ts` with `Land.gradeBand`, `Place.grade`, and `Place.activityType`.
- Opened all 14 lands and 64 places in `lands.ts`, reordered Jungle places PK→K, and promoted all skills out of `skills.ts` (`CHARTED_SKILLS = []`).
- Replaced broken stamp and parasocial `visit_back` copy in `progress.ts`, switched `allStoryBeats` from `O(2^N)` to `O(N)`, and updated `story.test.ts`.

### 2026-12-27
- Updated Tower Cliffs props description in `lands.ts` from single nuts to young bamboo shoots for Atlas the Gorilla.

### 2026-12-25
- Reverted the temporary per-test 15,000 ms timeout in `story.test.ts` after replacing it with the global `testTimeout: 15_000` configuration in `vite.config.ts`.
- Upgraded `JournalView.tsx` previous/next land arrows (`journal-prev-land`, `journal-next-land`) to bold 24 px SVG directional chevrons with `56x48 px` minimum hit targets.

### 2026-12-10
- Added folder README and inventory for `story/`.
