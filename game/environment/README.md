# Game Environment & Live Scenery

Renders parallax land backdrops, interactive living scenes, and sprite-loop sunbeam cycles synchronized to the character animation clock.

## Inventory

- `biomes.ts`, `biomeShader.ts`, `biomes.test.ts` — 14-land biome climates, non-warping water shimmer/sunbeams/particles, and WebGL2 shaders with live disturbance glints and habitat anchors.
- `animalBehavior.ts`, `animalBehavior.test.ts` — Independent per-animal autonomous AI scheduler (`ANIMAL_PROFILES`, `createAnimalBrain`, `stepAnimalBrain`, `acknowledgePlayer`).
- `habitat.ts`, `useHabitatInteraction.ts`, `habitat.test.ts`, `useHabitatInteraction.test.ts` — 67-animal grounded ecological habitat profiles and autonomous per-resident ecosystem coordinator.
- `JungleBackdrop.tsx` — Parallax jungle background canvas and layer composition.
- `PlaceBackdrop.tsx` — Routes Jungle Trail close-ups (including `river_stage_base.webp`), Canopy habitats, and Lands 2–14 zoomed landmarks onto `LivingPainting` with edge-clamped framing.
- `StageHost.tsx` — Grounded active-place host character with two-layer multiply contact shadows, speaking ring, tap-to-repeat, and zero hover/active `scale(...)` transforms.
- `EnvironmentSurface.tsx` — Translucent biome backdrop-blur surface helpers (`envSurfaceStyle`, `activitySurfaceStyle`).
- `LivingPainting.tsx` — Interactive biome-aware animated painting backdrop renderer, lazily layering Godot-parity moving-land WebGL2 packs (`landMotionEngine.ts`, `landMotionShaders.ts`, `landMotionPieces.ts`, `landMotionPieces.test.ts`).
- `SpriteLoop.tsx` — Synchronized frame-loop sprite playback (`useLoopSrc`, `sequenceFrame`, `useSequenceFrame`) backed by `characters/registry.ts`.
- `parallax.ts` — Parallax depth/scroll helpers.
- `ui.tsx` — Environment UI overlays and scenery controls.
- `index.ts` — Public environment exports.
- `environment.test.tsx` — Component and loop tests.

## Tried, Superseded & Do-Not-Duplicate

- **Fire-and-Forget Scene Prefetch (Superseded 2026-12-10)**: `SpriteLoop.tsx` previously called `prefetch(...)` without returning its cleanup callback on unmount. Now returns the cancel handle from `useEffect` so switching scenes halts obsolete background decodes cleanly.

- **Hardcoded Single-Biome Jungle Shader (Superseded 2026-12-10)**: Replaced static sunbeam/pollen GLSL inside `LivingPainting.tsx` with data-driven `biomes.ts` + `biomeShader.ts` (14 biomes, caustics, aurora, rain/snow/petals/stardust/bubbles/mist, live ripples, and habitat anchors) paired with `habitat.ts` / `useHabitatInteraction.ts`.

## Progress Log

### 2026-12-29
- Updated `StageHost.tsx`'s accessible label to `${castInfo(animal).name}, tap to hear again` so it no longer duplicates `PlayWords`'s `"Hear what to do again"` button label.
- Added `PlaceBackdrop.tsx`, `StageHost.tsx`, and `EnvironmentSurface.tsx` (exported via `index.ts`), pointed `JungleBackdrop.tsx`'s river close-up at `river_stage_base.webp` (the log-free painted boulder fulcrum scene), and removed hover/active `scale(...)` transforms from `StageHost.tsx` and `@keyframes journey-flight` in `game/jungle.css`.

### 2026-12-28
- Ported Godot's three moving-land shaders (`land.gdshader`, `land_gears.gdshader`, `land_pieces.gdshader`) into lazy-loaded WebGL2 modules (`landMotionShaders.ts`, `landMotionPieces.ts`, `landMotionPieces.test.ts`, `landMotionEngine.ts`) wired into `LivingPainting.tsx` via optional `motionLandId` with seamless mirrored outer bleed and `data-motion-engine` telemetry.
- Calmed autonomous map animal pacing (`animalBehavior.ts`: 14–38 s per-animal cooldowns; `useHabitatInteraction.ts`: `GLOBAL_AUTONOMOUS_COOLDOWN_MS = 7000` so at most one animal moves calmly at a time while direct taps/hovers remain immediate).
- Strengthened Jungle biome grounding tint (`shadowTint` `rgba(14, 34, 20, 0.56)`) and ambient contact filter in `biomes.ts` so map guides sit solidly on sunlit rock and moss stages.

### 2026-12-25
- Removed `clamp(uv + offset, vec2(0.001), vec2(0.999))` from `uPaint` sampling in `biomeShader.ts` and added progressive mipmap soft-focus outer bleed (`textureLod`) outside `[0, 1]` so `MIRRORED_REPEAT` margins neither smear edge pixels into stripes nor reflect sharp upside-down landmarks; updated regression assertion in `biomes.test.ts`.
- Removed unused `windBase` from `BiomeClimate` (`biomes.ts`), upgraded `computeAmbientGust` to a deterministic non-repeating jittered intermittent breeze, zeroed residual calm-air foliage and sky-breeze wisp floors in `biomeShader.ts`, and added jittered-cycle and gust-impulse assertions (`biomes.test.ts`, `useHabitatInteraction.test.ts`).
- Replaced continuous wind sway with a calm-by-default intermittent raised-cosine breeze envelope (`computeAmbientGust` in `biomes.ts`: active ~25% of each cycle, resting at `0` otherwise), initialized and reset `gustRef` to `0` in `useHabitatInteraction.ts` and `LivingPainting.tsx`, softened tap gust impulses, removed constant wind/ribbon phase whipsaw in `biomeShader.ts`, and stabilized pollen/dust drift speed with water flow preserved (`biomes.test.ts`).

### 2026-12-10 (Biome Weather & Ecological Habitats)
- Tuned `biomeShader.ts` to cut bright sparkle motes by ~73% (`h < 0.94`, slow non-flickering glow, single sparse wind-drifted layer), restore calm mask-isolated laminar water flow (`m.r`), soft foliage/bush rustling (`m.g`), and subtle sunlit wind ribbons while keeping non-masked terrain rock-steady (zero motion sickness).
- Added `animalBehavior.ts` / `animalBehavior.test.ts` replacing the synchronized relay in `useHabitatInteraction.ts` with independent per-animal AI schedules, zeroed UV foliage/water warp in `biomeShader.ts`, and grounded `habitatPoseStyle` in `habitat.ts` to eliminate motion sickness.
- Upgraded `habitat.ts` and `useHabitatInteraction.ts` with active animation/ripple coordinators (`useHabitatInteraction.test.ts`).
- Replaced ripple buffer `.slice(-4)` copy in `LivingPainting.tsx` with zero-allocation indexed iteration, exported `coverRect` for shared portrait UV math, and added `useHabitatInteraction.test.ts`.
- Added `biomes.ts`, `biomeShader.ts`, `habitat.ts`, `useHabitatInteraction.ts`, and tests (`biomes.test.ts`, `habitat.test.ts`), upgrading `LivingPainting.tsx` into a 14-biome interactive canvas coupled to resident cast animals.

### 2026-12-10
- Wired unmount cancellation in `SpriteLoop.tsx` (`return prefetch(...)`) to stop unmounted scenery loops from continuing idle image decodes.
