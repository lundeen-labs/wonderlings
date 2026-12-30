# Narration Build & PWA Asset Caching

Handles narration line export, neural voice rendering (`PIPELINE.md`), voice definitions (`voices.json`), and VitePWA / Workbox precache + runtime caching configuration.

## Inventory

- **Narration Pipeline**: `PIPELINE.md`, `export-lines.mjs`, `build.mjs`, `lines.json`, `pick_voices.py`, `render.py`, `render_parallel.py`, `toon.py`, `voices.json`, `voice-credits.json`
- **Service Worker Policy**: `workbox.ts`, `workbox.test.ts` (`narrationWorkbox`)

## Tried, Superseded & Do-Not-Duplicate

- **Precaching All `sprites/**/*.webp` Frames (Superseded 2026-12-09)**: Previously bundled 4,574 WebP sprite entries (`373.9 KB` `sw.js`) into the install-time precache. Replaced `APP_SHELL_GLOBS` with piece-only precaching (`sprites/pieces/**/*.webp`, 33 files) and moved `/sprites/.+\.webp$` to a self-contained `CacheFirst` runtime route (`maxEntries: 5000`, rejecting HTML 200 fallbacks), cutting `dist/sw.js` to `7.9 KB`. Do not reference outer module constants inside Workbox `urlPattern` or `cacheWillUpdate` callbacks (they serialize standalone into the worker).

## Progress Log

### 2026-12-30
- Added `_find_ffmpeg()` auto-discovery (env/PATH/WinGet), `--speakers`, and CPU-only `--cached-only` mode in `render.py`; lowered `render_parallel.py` and `build.mjs` hardware caps to `50%` GPU compute and `60%` VRAM.
- Rebuilt `public/audio/narration.{webm,mp3,json}` and `narration-mouth.json` on CPU (`0%` GPU load) using `toon.py` `v4` at `0.88×` speed across all cached studio-human lines.

### 2026-12-29
- Tuned `toon.py` to `VERSION = 4` (warm expressive range `125–295 Hz`, pitch clamped `[-1.5, +3.5]` semitones, subtle `1.00–1.05` formant lift, `1.06–1.16` bounce) eliminating metallic chipmunk/robot PSOLA artifacts verified by direct by-ear audition, and added optional offline build-time `--engine gemini` (`gemini-3.8-flash-tts`, 24 kHz mono WAV cached outside the repo) to `render.py`.

### 2026-12-28
- Added `LAND_MOTION_ROUTE` (`CacheFirst`, `cacheName: "land-motion"`, `maxEntries: 150`, rejecting HTML 200 fallbacks) in `workbox.ts` (`workbox.test.ts`) so visited Godot-parity moving-land packs cache offline without bloating the initial precache.

### 2026-12-09
- Updated `workbox.ts` and `workbox.test.ts` to split piece precaching from runtime `CacheFirst` character/land sprite caching (5/5 tests passing, `dist/sw.js` shrunk from `373.9 KB` to `7.9 KB`).
