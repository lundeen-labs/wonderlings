# Multi-Land World Navigation

Continent-scale World map and individual Land screens connecting all 14 lands via the 19-edge signpost graph, painted animated maps, and derived progress state.

## Inventory

- `graph.ts`, `graph.test.ts` — 14-land continent graph, 19 bidirectional paths (38 signposts), and reachability checks.
- `land-maps.json`, `landMaps.ts`, `landMaps.test.ts` — Painted land stage coordinates, masks, and schema/stage parity tests.
- `state.ts`, `state.test.ts` — Pure World/Land derived presentation state (areas, labels, hello prompts).
- `WorldView.tsx`, `WorldView.test.tsx` — Top-level interactive 14-land continent overview.
- `LandView.tsx`, `LandView.test.tsx` — Individual land screen with guide cards, signposts, and voice greetings.
- `LandPainting.tsx`, `Signposts.tsx`, `Trip.tsx`, `pieces.tsx` — Live painted backdrop canvas wrapper, directional wooden signposts, transition fade, and shared subject/dot UI primitives.

## Progress Log

### 2026-12-29
- Removed `pose.scaleX`/`pose.scaleY` scaling from `LandPainting.tsx` so outer-land guides maintain a constant visual size during idle, hover, and autonomous actions.

### 2026-12-28
- Fixed `WorldView.tsx` visual defects from screenshot review: replaced stretched starry-band SVG with crisp circular dots, aligned portrait starry-band width to the full column track (`1 / total`), and word-fitted portrait land titles so `"Wonderlings Jungle"` never clips at `360×640`.
- Added compact grade-band badges (`PK–K`, `G1`..`G5`) to every land tile in `WorldView.tsx` and compact grade pills (`PK`, `K`, `G1`..`G5` via `gradeBadgeLabel`) to `LandPainting.tsx` (`LandStation`) and `LandView.tsx` (`AreaCard`). Removed `"being painted"` dead copy across `LandView.tsx` and `LandPainting.tsx` now that all 14 lands and 64 places are open (`WorldView.test.tsx`, `LandView.test.tsx`, `state.test.ts`).
- Wired `motionLandId={map.landId}` into `LandPainting.tsx` (enabling Godot-parity moving-land WebGL2 packs across all 13 outer painted lands) and expanded `landMaps.test.ts` with portrait phone viewports (`360x480`, `390x620`) and explicit `LAND_GROUND_NUDGE` offset assertions.
- Ported all 22 Godot solid-ground animal placement nudges (`LAND_GROUND_NUDGE` in `landMaps.ts`, leaving `land-maps.json` untouched so Godot never double-applies them) so outer-land guides stand solidly on decks, rocks, grass, and paths instead of railings or water.
- Switched `LandView.tsx` to keep all painted lands rendered as living painted habitat maps on every viewport (removing portrait card-grid fallbacks), added `layout="strip"` docked travel strip to `Signposts.tsx`, stacked `WorldView.tsx` headers clear of the sound button on portrait/short viewports, added optional `bannerPx` to `landMaps.ts`, and upgraded `LandPainting.tsx` with `footDropPx`, two-layer multiply contact shadows, and collision-free mobile `labelOffset` cards (`LandView.test.tsx`).

### 2026-12-25
- Added full-bleed-first, band-aware `fitLandPlacement` in `landMaps.ts` (uses `coverRect` directly whenever every stage clears active chrome; otherwise slim `16 px` side margin expanding only when a station intersects an active mid-vertical signpost band) and wired it into `LandView.tsx` with `hasTop`; added full-bleed Coral Reef and zero-overlap assertions across all 13 painted lands in `landMaps.test.ts`.
- Redesigned `Signposts.tsx` from 64 px cryptic wooden arrows into high-contrast trail signpost plaques (`z-30`, above foreground foliage) with Okabe-Ito subject arrow medallions, larger host faces, readable destination land names, and responsive `compact` vertical side tiles, expanding directional gutters in `LandView.tsx` (`GUTTER_Y = 72 px`, `gutterX = 236 px` desktop / `90 px` portrait) and adding text/compact assertions in `LandView.test.tsx`.

### 2026-12-10
- Added `coverRect`-aligned portrait tap UV normalization and `AreaCard` disturbance emission in `LandView.tsx`, plus landscape transform/reaction verification in `LandView.test.tsx`.
- Integrated biome climates, contact shadows, ambient lighting, ecological gait physics, and interactive tap/animal ripples across `LandPainting.tsx` and `LandView.tsx` (verified via `LandView.test.tsx`).
- Added folder README and inventory for `world/`.
