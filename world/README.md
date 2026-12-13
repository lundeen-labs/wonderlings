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

### 2026-12-10
- Added `coverRect`-aligned portrait tap UV normalization and `AreaCard` disturbance emission in `LandView.tsx`, plus landscape transform/reaction verification in `LandView.test.tsx`.
- Integrated biome climates, contact shadows, ambient lighting, ecological gait physics, and interactive tap/animal ripples across `LandPainting.tsx` and `LandView.tsx` (verified via `LandView.test.tsx`).
- Added folder README and inventory for `world/`.
