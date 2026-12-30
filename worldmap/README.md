# worldmap/

The app's **home screen**: the jungle journey map from Tyler's BrainBuddies spec ("Learning
Journey Maps"), mapped onto Wonderlings in `docs/plans/2026-10-16-jungle-revamp.md`.

## Contents

- `WorldMapView.tsx`, `JungleNav.tsx`, `MapStation.tsx`: two connected Jungle zones (`data-zone="trail"|"canopy"`, toggled via `data-testid="toggle-jungle-zone"`) keep every scene uncluttered: **Jungle Trail** presents the four `rewards/catalog.ts` regions along the sandy road (`Banana Grove` with Beaker, `Lily Pond` with Rhythm, `Tower Cliffs` with Atlas, `Seesaw River` with Pixel), while **Canopy & Glade** presents the three treetop/boulder/hammock habitats (`Jaguar Rocks` with Sage, `Toucan Treetops` with Palette, `Hammock Hollow` with Zen). `JungleNav.tsx` renders only the zone switch and a Settings cogwheel (`data-testid="open-settings"`). Each station is one button with its animal guide and a translucent subject/topic banner (`MATH · <topic>`) with no progress counters (`regionUnlocked`, `blockingRegion`, `startStation`).
- `journey.ts`: the map geometry on each painting (Trail landscape 1664 by 928, Trail portrait 928 by 1664, Canopy & Glade 1664 by 928): each place's stage, `CANOPY_LANDSCAPE` / `CANOPY_PORTRAIT`, `journeyLayout(portrait, zone)`, and `mapPlacement`/`fitBox`.
- `JourneyScene.tsx`: `MapBackdrop` calm WebGL2 terrain shader + stationary `MapForeground` (`fg_map_landscape_wide.webp` / `fg_map_canopy_wide.webp` at `z-20`) overlapping lower station feet with zero horizontal sway.

The jungle behind it renders through `game/environment`'s WebGL2 `LivingPainting` driven by `useHabitatInteraction` ("jungle" biome weather, water/canopy ripples, and stage habitat anchors).

## DOM contract (tests + shell wiring depend on these)

- Container `data-testid="world-map"` (`data-still` while reduced motion or calm mode holds it still).
- One `<button data-testid="region-${region.id}">` per station (`data-testid="topic-${region.id}"` banner, `data-testid="character"` guide). Tap -> `onStartRegion(id)`; a locked station (when bypass is off) explains in `data-testid="locked-notice"` instead.
- `data-testid="jungle-host"`: Newton beside the header (`aria-hidden` scenery/host badge).
- `open-sandbox` (Free play, Palette), `open-collection` (Jungle Friends), `open-settings` (Grown-ups, Sage).
- Tests: `WorldMapView.test.tsx`, `journey.test.ts`.

## Tried, Superseded & Do-Not-Duplicate

- **Relocating Jungle Places Into Distant Lands / Crowding All 7 Stations Into One Trail (Superseded 2026-12-10)**: Moving `toucan_treetops` / `jaguar_rocks` into `sky` / `savanna` in `story/lands.ts` violates pre-recorded audio line counts, music manifests, curriculum `SKILL_DAG` ordering, and cast rosters, while keeping 7 stations on `map_landscape_wide.webp` forces hammock/rock props onto the sandy trail. Keep all 7 Jungle places in `story/lands.ts` `jungle` and split rendering cleanly between `Jungle Trail` (4 regions) and `Canopy & Glade` (`map_canopy_wide.webp`, 3 habitats).

- **Continuous Wind Sway & Rocking Transforms (Superseded 2026-12-10)**: Removed horizontal gust sway from `MapForeground` (`JourneyScene.tsx`), UV warping from shaders, and continuous rocking/bobbing/squash transforms (`habitat.ts`), grounding characters cleanly while driving independent per-animal `AnimalBrain` autonomous sprite sequences (`useHabitatInteraction.ts`, `MapStation.tsx`).

## Progress Log

### 2026-12-29
- Removed `scale(1.06)` focus transform and `pose.scaleX`/`pose.scaleY` scaling from `MapStation.tsx` so every guide stays constant visual size while moving or focused.
- Cleared the foreground moss patch overlapping Pixel's right leg and foot at Seesaw River in `fg_map_landscape_wide.webp` (synced identically to Godot) while keeping the Lily Pond foreground rim intact so Pixel stands cleanly on top of the painted mossy rock.

### 2026-12-28
- Added compact grade pills (`PK`, `K` via `gradeBadgeLabel`) and non-revocable `AreaDot` mastery stars/half-rings/rings to Jungle stations in `MapStation.tsx` driven by `areaDot` in `WorldMapView.tsx`, matching outer-land `LandStation` (`WorldMapView.test.tsx`).
- Wired `motionLandId` into `JourneyScene.tsx` (`jungle` for landscape trail, `canopy` for Canopy & Glade) so Godot-parity moving-land WebGL2 shaders run seamlessly over the mirrored outer bleed.
- Extracted `JungleNav.tsx` containing only the zone switch and a Settings cogwheel icon (removed Free play, Jungle Friends, and My Journal from the home screen), removed Newton the elephant as the default Jungle header icon, switched phone viewports to a docked flex-column painted map stage with `Signposts layout="strip"` and `resolveStationLabels` de-overlapped labels (`WorldMapView.tsx`, `MapStation.tsx`, `WorldMapView.test.tsx`), and grounded Pixel on Seesaw River's painted rocks (`journey.ts`: landscape `{ x: 1476, y: 696 }`, portrait `{ x: 778, y: 334 }`) with `footDropPx` sprite-padding compensation and two-layer multiply contact shadows across all guides.

### 2026-12-25
- Cleared the floating foreground grass patch crossing Atlas's legs at Tower Cliffs in `fg_map_landscape_wide.webp` (synced into Godot) so the gorilla stands cleanly on the grassy cliff terrace.
- Constrained portrait header width (`maxWidth: calc(100% - 9rem)`, `text-base` heading) in `WorldMapView.tsx` so narrow 375 px phone layouts never touch the top-right sound button.
- Repositioned redesigned `Signposts` cleanly in `WorldMapView.tsx` (passing `compact={compact}`, wider non-overlapping offsets around header, sound button, stations, and bottom nav) and moved `CANOPY_STAGES.hammock_hollow` (`journey.ts`) to `{ x: 1212, y: 752 }` behind the rebuilt front braided hammock crescent in `fg_map_canopy_wide.webp` so lounging Zen sits snugly inside the hammock pocket.

### 2026-12-22
- Lowered `place_valley` (Atlas) landscape stage anchor in `journey.ts` (`y: 272 -> 294`) so standing Gorilla feet sit solidly centered on the grassy cliff terrace instead of hovering near its upper rim.

### 2026-12-10
- Removed gust-driven horizontal sway from `MapForeground` (`JourneyScene.tsx`) and tightened `MapStation.tsx` to zero-wobble grounded poses driven by independent `AnimalBrain` actions (keeping `palette`/`zen` on prop-free `idle`, blinks, and lively `mouth_B/C/E` smiles).
- Guarded `palette` and `zen` map hover/invitation states in `MapStation.tsx` (`effectiveState = "idle"`, allowing auto-gesture, lively `mouth_B/C/E` smiles, and inviting squash/sway bounce + shader ripples without flashing legacy branch frames) and kept `palette` (`gesture`) / `zen` (`idle`) safe in Godot's `JungleStation`.
- Split the Jungle home experience cleanly into **Jungle Trail** (4 road-free trail regions on the restored landscape/portrait paintings) and **Canopy & Glade** (`map_canopy_wide.webp`, `fg_map_canopy_wide.webp` dedicated boulder, canopy branch, and tree-to-tree hammock habitats for Sage, Palette, and Zen) switched via `toggle-jungle-zone` (`WorldMapView.tsx`, `journey.ts`, `JourneyScene.tsx`, `WorldMapView.test.tsx`, `journey.test.ts`).
- Wired lively facial micro-expressions, squash-and-stretch bounces, and automated round-robin invitation animations into `MapStation.tsx` (`64 ms` transition cadence).
- Added `MapForeground` 2.5D foreground foliage occlusion (`z-20`, gust-synced sway, `WorldMapView.test.tsx`), anchored `MapStation.tsx` pivots (`50% 94%`), and updated Jungle terrain stages for connected boulder/branch/hammock architecture.
- Extracted `MapStation.tsx` (reducing `WorldMapView.tsx` below the 400-line SRP ceiling and retiring its legacy exception), wired interactive Jungle habitat locomotion/disturbance reactions across all 7 stations, and synced `JourneyScene.tsx` backdrop taps and gusts.
- Wired interactive Jungle biome ripples, wind gusts, and stage habitat anchors into `JourneyScene.tsx`.
- Synced `worldmap/README.md` test inventory (`WorldMapView.test.tsx`, `journey.test.ts`).
