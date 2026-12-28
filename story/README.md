# Saga Story, Lands & Progression

Authoritative 14-land curriculum map, narrative prose, frozen child vocabulary, field journal view, and skill-derived progression state.

## Inventory

- `types.ts` — TypeScript structures matching the story bible across math, reading, and science lands.
- `terms.ts` — Frozen UI terminology ensuring consistent naming across lands and tests.
- `lands.ts` — Full 14-land specification (places, guides, topics, souvenirs, facts, audio metadata).
- `skills.ts` — Curriculum skill sequencing and prerequisites beyond the core Jungle gateways.
- `progress.ts`, `story.test.ts` — Pure derivation of story progress strictly from `mastery/` BKT state plus parity checks against `rewards/` and `mastery/`.
- `JournalView.tsx`, `StoryMoment.tsx`, `StoryViews.test.tsx` — Field journal and character story-moment UI overlays.

## Tried, Superseded & Do-Not-Duplicate

- **Per-Test 15 s Timeouts (Superseded 2026-12-25)**: A temporary 15,000 ms timeout added to `story.test.ts` during parallel CPU-contention triage was reverted once `testTimeout: 15_000` was set globally in `vite.config.ts`. Do not add redundant per-test timeouts unless a test exceeds 15 s standalone.

## Progress Log

### 2026-12-27
- Updated Tower Cliffs props description in `lands.ts` from single nuts to young bamboo shoots for Atlas the Gorilla.

### 2026-12-25
- Reverted the temporary per-test 15,000 ms timeout in `story.test.ts` after replacing it with the global `testTimeout: 15_000` configuration in `vite.config.ts`.
- Upgraded `JournalView.tsx` previous/next land arrows (`journal-prev-land`, `journal-next-land`) to bold 24 px SVG directional chevrons with `56x48 px` minimum hit targets.

### 2026-12-10
- Added folder README and inventory for `story/`.
