# Build, Asset & Standards Automation Scripts

Automation utilities for bundle budgeting, coding standards & SOLID verification, Git hook setup, Godot JSON export, sprite generation/packing, music/narration/SFX pipelines, layer extraction, mobile deployment, and preview pages.

## Inventory

- **Quality & Standards**: `check-bundle-budget.mjs`, `check-standards.mjs`, `check-standards.d.mts`, `check-standards.test.ts`, `check-commit-msg.mjs`, `check-commit-msg.d.mts`, `setup-hooks.mjs`, `setup-hooks.d.mts`, `verify-fast.mjs`
- **Cross-Engine Data & Asset Export**: `export-godot-data.ts`, `godot-data.ts`, `godot-data.test.ts`, `godot-lands.ts`, `godot-lands.test.ts`, `sync-godot-assets.mjs`, `sync-web-land-motion.mjs`, `sync-ai-studio-preview.mjs`
- **Pipeline Subfolders**: `layers/`, `mobile/`, `music/`, `narration/`, `previews/`, `sfx/`, `sprites/`, `trellis/`

## Tried, Superseded & Do-Not-Duplicate

- **Legacy Line-Ceiling Waivers**: Files listed in `LEGACY_LINE_CEILINGS` inside `check-standards.mjs` are strict ratchets; remove each entry permanently once refactored below the 400-line SRP ceiling (`worldmap/WorldMapView.tsx` retired 2026-12-10). Do not re-add retired waivers or raise caps.

## Progress Log

### 2026-12-29
- Added `PREVIEW_EXTRA_KEEP` in `sync-ai-studio-preview.mjs` so `public/sprites/frame-scales.json`, `public/sprites/jungle/river_stage_base.webp`, and `public/sprites/jungle/prop_river_log.webp` stay synced into the `< 1,000`-file `ai-studio/preview` branch instead of being stripped on merge.

### 2026-12-28
- Re-baselined `TOTAL_JS_BUDGET` in `check-bundle-budget.mjs` to `457,870 B` gzip (`398,146 B` measured + 15% headroom) for the 14 new lazy PK–5 boards, 7 lazy per-land content chunks, and lazy `ActivityPlayer`, keeping `index-*.js` at `171,843 B` (under `191,350 B`) and `index-*.css` at `10,707 B` (under `10,960 B`); updated `godot-data.ts` core activity prefix filter + `grade` in `SHARED_FIELDS`, updated `.github/workflows/godot.yml` trigger paths, and regenerated `godot/data/*.json`.
- Added `sync-web-land-motion.mjs` (`npm run motion:sync`) to copy Godot's 15 approved moving-land runtime packs (`107` files, `~7.6 MB`) into `public/motion/lands/`, and updated `sync-ai-studio-preview.mjs` to auto-sync calm cadence constants (`IDLE_LOOP_MS`, `GESTURE_FIRST_MS`, `GESTURE_EVERY_MS`, `BLINK_GAPS_MS`) onto preview overrides while keeping `public/motion/lands/` out of the `< 1,000`-file mirror.
- Added `sync-ai-studio-preview.mjs` (`npm run preview:sync`) to sync `main` cleanly onto the `652`-file `ai-studio/preview` branch and mirror it to `lundeen-labs/wonderlings-preview` (`refs/heads/main`) for Google AI Studio imports (supports `--dry-run`).

### 2026-12-27
- Added `scripts/trellis/README.md` and tracked `scripts/trellis/` (`image_to_3d.py`, `trellis_clean.py`) on `main` so zero local files remain untracked.

### 2026-12-26
- `npm run godot:data` also writes `godot/data/lands.json` (`godot-lands.ts`); `npm run godot:assets` also copies 21 frames for each of the 57 guides outside the Jungle.

### 2026-12-10
- Expanded `sync-godot-assets.mjs` (`npm run godot:assets`) to sync `demonstrate_01..06.webp` frames alongside core animations and mouths (**370** total files synced into `godot/assets/sprites/`).
- Added `sync-godot-assets.mjs` (`npm run godot:assets`) and exempted generated binary `godot/assets/` from README checks in `check-standards.mjs`.
- Retired the `worldmap/WorldMapView.tsx` (475-line) legacy SRP exception from `LEGACY_LINE_CEILINGS` in `check-standards.mjs` after extracting `worldmap/MapStation.tsx` below the 400-line ceiling.
- Added `scripts/README.md` plus `check-standards.mjs`, `check-commit-msg.mjs`, `setup-hooks.mjs`, and `check-standards.test.ts` for automated hook and CI enforcement.
