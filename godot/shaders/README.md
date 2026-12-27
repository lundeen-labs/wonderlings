# Godot 4 GL Compatibility Shaders

Unified 2D shaders so painted scenes, moving foliage/water, interactive tap ripples, sunbeam bounce lighting, and animated cast characters harmonize as a single illustrated world.

## Inventory

- `living_environment.gdshader`, `living_environment.gdshader.uid` — Biome `CanvasItem` shader animating water ripples/caustics (`mask.r`), breeze-driven foliage sway (`mask.g`), up to 4 interactive disturbance waves, and sunlit atmospheric wash while honoring `still_mode`.
- `unified_character.gdshader`, `unified_character.gdshader.uid` — Character `CanvasItem` shader computing upper-left sun rim highlights, terrain-matched upward foot bounce tint (`ground_tint`), and scene-wide color grading (`atmosphere_tint`).
- `land.gdshader`, `land.gdshader.uid` — One shader for all 14 moving lands: the painting's own water and falls sliding along their stream, sway, light, heat, cloud shadows, and a ring from each tap (`uTaps`).
- `land_pieces.gdshader`, `land_pieces.gdshader.uid` — The lands' small moving pieces (petals, sails, clouds), drawn as one batch.
- `land_gears.gdshader`, `land_gears.gdshader.uid` — Tinker Canyon's gears: turns each measured wheel with its thickness, lit by the painting (`LandGears`).

## Progress Log

### 2026-12-26
- Added the two moving-land shaders. `land.gdshader` skips the water, ring and waterfall sums where they do nothing.

### 2026-12-25
- Zeroed residual calm-air foliage sway floor in `living_environment.gdshader` so leaves hold completely still between periodic breezes and tap gusts.
- Defaulted `wind_gust` to `0.0` in `living_environment.gdshader`, removed constant wind-ribbon floors and gust-driven phase-speed modulation from `foliage_offset` and `wind_wisp`, and kept calm foliage sway barely perceptible between periodic breezes.

### 2026-12-10
- Tuned `living_environment.gdshader` to restore calm mask-isolated laminar water flow (`m.r`), gentle bush/foliage rustling (`m.g`), water-only tap ripples, and soft wind ribbons while lowering water sparkle shimmer to `0.05` and keeping unmasked terrain rock-steady.
- Removed geometric UV foliage/water warping from `living_environment.gdshader` to eliminate motion sickness while preserving calm water brightness shimmer and sunbeam lighting.
- Created `living_environment.gdshader` and `unified_character.gdshader` (GL Compatibility-safe with explicit vertex-to-fragment modulate propagation).
