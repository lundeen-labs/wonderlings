# Multi-Land World Navigation

Continent-scale World map and individual Land screens connecting all 14 lands via the 19-edge signpost graph, painted animated maps, and derived progress state.

## Inventory

- `graph.ts`, `graph.test.ts` — 14-land continent graph, 19 bidirectional paths (38 signposts), and reachability checks.
- `land-maps.json`, `landMaps.ts`, `landMaps.test.ts` — Painted land stage coordinates, masks, and schema/stage parity tests.
- `state.ts`, `state.test.ts` — Pure World/Land derived presentation state (areas, labels, hello prompts).
- `WorldView.tsx`, `WorldView.test.tsx` — Top-level interactive 14-land continent overview.
- `LandView.tsx`, `LandView.test.tsx` — Individual land screen with guide cards, signposts, and voice greetings.
- `LandLevelBadge.tsx`, `LandLevelBadge.test.tsx` — The child's level in one land, its own skills only (step 3): the highest peak, never a drop, shown in kind (a growing plant with no number through 1st grade, then a tree with the grade); on each land page's header and beside the Jungle's title held sideways.
- `LandPainting.tsx`, `Signposts.tsx`, `Trip.tsx`, `pieces.tsx` — Live painted backdrop canvas wrapper, directional wooden signposts, transition fade, and shared subject/dot UI primitives.

## Progress Log

### 2026-12-25
- Added full-bleed-first, band-aware `fitLandPlacement` in `landMaps.ts` (uses `coverRect` directly whenever every stage clears active chrome; otherwise slim `16 px` side margin expanding only when a station intersects an active mid-vertical signpost band) and wired it into `LandView.tsx` with `hasTop`; added full-bleed Coral Reef and zero-overlap assertions across all 13 painted lands in `landMaps.test.ts`.
- Redesigned `Signposts.tsx` from 64 px cryptic wooden arrows into high-contrast trail signpost plaques (`z-30`, above foreground foliage) with Okabe-Ito subject arrow medallions, larger host faces, readable destination land names, and responsive `compact` vertical side tiles, expanding directional gutters in `LandView.tsx` (`GUTTER_Y = 72 px`, `gutterX = 236 px` desktop / `90 px` portrait) and adding text/compact assertions in `LandView.test.tsx`.

### 2026-12-10
- Added `coverRect`-aligned portrait tap UV normalization and `AreaCard` disturbance emission in `LandView.tsx`, plus landscape transform/reaction verification in `LandView.test.tsx`.
- Integrated biome climates, contact shadows, ambient lighting, ecological gait physics, and interactive tap/animal ripples across `LandPainting.tsx` and `LandView.tsx` (verified via `LandView.test.tsx`).
- Added folder README and inventory for `world/`.
