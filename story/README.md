# Saga Story, Lands & Progression

Authoritative 14-land curriculum map, narrative prose, frozen child vocabulary, field journal view, and skill-derived progression state.

## Inventory

- `types.ts` — TypeScript structures matching the story bible across math, reading, and science lands.
- `terms.ts` — Frozen UI terminology ensuring consistent naming across lands and tests.
- `lands.ts` — Full 14-land specification (places, guides, topics, souvenirs, facts, audio metadata).
- `skills.ts` — Curriculum skill sequencing and prerequisites beyond the core Jungle gateways.
- `progress.ts`, `story.test.ts` — Pure derivation of story progress strictly from `mastery/` BKT state plus parity checks against `rewards/` and `mastery/`.
- `JournalView.tsx`, `StoryMoment.tsx`, `StoryViews.test.tsx` — Field journal and character story-moment UI overlays.

## Progress Log

### 2026-12-25
- Upgraded `JournalView.tsx` previous/next land arrows (`journal-prev-land`, `journal-next-land`) to bold 24 px SVG directional chevrons with `56x48 px` minimum hit targets.

### 2026-12-10
- Added folder README and inventory for `story/`.
