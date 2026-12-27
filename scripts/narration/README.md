# Narration Build & PWA Asset Caching

Handles narration line export, neural voice rendering (`PIPELINE.md`), voice definitions (`voices.json`), and VitePWA / Workbox precache + runtime caching configuration.

## Inventory

- **Narration Pipeline**: `PIPELINE.md`, `export-lines.mjs`, `build.mjs`, `lines.json`, `pending.json` (lines waiting for the next GPU render), `pick_voices.py`, `render.py`, `render_parallel.py`, `toon.py`, `voices.json`, `voice-credits.json`
- **Phoneme Bank (reading strand)**: `phoneme_cut.py` (cuts isolated consonants from rendered words, GPU), `phoneme_check.py` (the listening gate: no vowel after a stop sound), `test_phoneme_check.py`
- **Service Worker Policy**: `workbox.ts`, `workbox.test.ts` (`narrationWorkbox`)

## Tried, Superseded & Do-Not-Duplicate

- **Precaching All `sprites/**/*.webp` Frames (Superseded 2026-12-09)**: Previously bundled 4,574 WebP sprite entries (`373.9 KB` `sw.js`) into the install-time precache. Replaced `APP_SHELL_GLOBS` with piece-only precaching (`sprites/pieces/**/*.webp`, 33 files) and moved `/sprites/.+\.webp$` to a self-contained `CacheFirst` runtime route (`maxEntries: 5000`, rejecting HTML 200 fallbacks), cutting `dist/sw.js` to `7.9 KB`. Do not reference outer module constants inside Workbox `urlPattern` or `cacheWillUpdate` callbacks (they serialize standalone into the worker).

## Progress Log

### 2026-12-09
- Updated `workbox.ts` and `workbox.test.ts` to split piece precaching from runtime `CacheFirst` character/land sprite caching (5/5 tests passing, `dist/sw.js` shrunk from `373.9 KB` to `7.9 KB`).
