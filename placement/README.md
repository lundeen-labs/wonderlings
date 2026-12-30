# Placement Warm-Up

Silent first-launch warm-up probe led by Newton the Elephant. Infers initial gateway skill readiness in the background without exposing test anxiety or timers to the child.

## Inventory

- `boot.ts` — zero-content-import `needsPlacement` / `FirstLaunchFacts` helper keeping `content/index.ts` out of the app entry bundle.
- `placement.ts`, `placement.test.ts` — Pure adaptive item probe sequence and mastery-seeding logic over IndexedDB (`fake-indexeddb` in unit tests).
- `PlacementView.tsx`, `PlacementView.test.tsx` — Accessible warm-up presentation view hosting Newton and routing skipped/completed probes cleanly to the World Map.

## Progress Log

### 2026-12-29
- Updated `PlacementView.test.tsx` to assert Newton is visibly rendered (`data-animal="newton"`) now that `SHOW_PLAY_GUIDES` is enabled.

### 2026-12-28
- Extracted `boot.ts` (`needsPlacement`) so the app entry chunk never statically pulls `content/index.ts`, and replaced Coral Reef's `number_line_jump:0-4` probe in `GATE_ITEMS["number_sense.count"]` with Jungle's `ten_frame_build:4`.

### 2026-12-10
- Added folder README and inventory for `placement/`.
