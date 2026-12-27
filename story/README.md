# Saga Story, Lands & Progression

Authoritative 14-land curriculum map, narrative prose, frozen child vocabulary, field journal view, and skill-derived progression state.

## Inventory

- `types.ts` — TypeScript structures matching the story bible across math, reading, and science lands.
- `terms.ts` — Frozen UI terminology ensuring consistent naming across lands and tests.
- `lands.ts` — Full 14-land specification (places, guides, topics, souvenirs, facts, audio metadata); lands 1 to 11 are written here, and `LANDS` ends with the science lands.
- `scienceLands.ts` — The three science lands (Discovery Grove, Tinker Canyon, Rainy Wetlands), split out of `lands.ts` so it stays under its line ceiling unpacked; the sprite scripts read it after `lands.ts`.
- `castGuides.ts` — How a guide is written (`guide`, `cast`: name and sprite from the roster) and the Jungle cast's shared guide bases (Zen, Palette, Sage, Journey, Echo).
- `skills.ts` — Curriculum skill sequencing and prerequisites beyond the core Jungle gateways, and `RETIRED_SKILL_IDS` (ids never given again).
- `progress.ts`, `story.test.ts` — Pure derivation of story progress strictly from `mastery/` BKT state plus parity checks against `rewards/` and `mastery/`.
- `finished.ts`, `finished.test.ts` — Held lands: `finishedLands` (the map's finished rule with the six `ready.*` extras' skills taken out of every place, `EXTRA_SKILLS`) and `heldLandsAfter` (the saved list only grows, unknown ids kept).
- `activities/` — The K-5 activity list: 204 activities, one per place and grade, read by web and Godot (see its README).
- `JournalView.tsx`, `StoryMoment.tsx`, `StoryViews.test.tsx` — Field journal and character story-moment UI overlays.

## Tried, Superseded & Do-Not-Duplicate

- **Per-Test 15 s Timeouts (Superseded 2026-12-25)**: A temporary 15,000 ms timeout added to `story.test.ts` during parallel CPU-contention triage was reverted once `testTimeout: 15_000` was set globally in `vite.config.ts`. Do not add redundant per-test timeouts unless a test exceeds 15 s standalone.

## Progress Log

### 2026-12-27
- Added `activities/`, the K-5 activity list (step 1 of the K-5 build).
- Split `lands.ts` by responsibility (`castGuides.ts`, `scienceLands.ts`) and put back one field per line for the Jungle's newer areas and the cast guide bases, which had been packed onto single lines to fit the old 1461-line ceiling (now 1160).

### 2026-12-25
- Reverted the temporary per-test 15,000 ms timeout in `story.test.ts` after replacing it with the global `testTimeout: 15_000` configuration in `vite.config.ts`.
- Upgraded `JournalView.tsx` previous/next land arrows (`journal-prev-land`, `journal-next-land`) to bold 24 px SVG directional chevrons with `56x48 px` minimum hit targets.

### 2026-12-10
- Added folder README and inventory for `story/`.
