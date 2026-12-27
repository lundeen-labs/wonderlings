# Build, Asset & Standards Automation Scripts

Automation utilities for bundle budgeting, coding standards & SOLID verification, Git hook setup, Godot JSON export, sprite generation/packing, music/narration/SFX pipelines, layer extraction, mobile deployment, and preview pages.

## Inventory

- **Quality & Standards**: `check-bundle-budget.mjs`, `check-standards.mjs`, `check-standards.d.mts`, `check-standards.test.ts`, `check-commit-msg.mjs`, `check-commit-msg.d.mts`, `setup-hooks.mjs`, `setup-hooks.d.mts`, `verify-fast.mjs`
- **Cross-Engine Data & Asset Export**: `export-godot-data.ts`, `godot-data.ts`, `godot-data.test.ts`, `godot-lands.ts`, `godot-lands.test.ts`, `godot-activities.ts`, `godot-activities.test.ts`, `godot-rules.ts`, `godot-rules.test.ts`, `godot-names.ts`, `godot-names.test.ts` (child-name rules and shared cases for `godot/data/names.json`; the art copier is `sprites/godot_import.py`, `npm run godot:assets`)
- **Curriculum**: `curriculum/` (the K-5 activity table importer)
- **Pipeline Subfolders**: `curriculum/`, `docs/`, `layers/`, `mobile/`, `music/`, `narration/`, `previews/`, `sfx/`, `sprites/`

## Tried, Superseded & Do-Not-Duplicate

- **Legacy Line-Ceiling Waivers**: Files listed in `LEGACY_LINE_CEILINGS` inside `check-standards.mjs` are strict ratchets; remove each entry permanently once refactored below the 400-line SRP ceiling (`worldmap/WorldMapView.tsx` retired 2026-12-10). Do not re-add retired waivers or raise caps.

## Progress Log

### 2026-12-27
- `npm run godot:data` also writes `godot/data/activities.json` (`godot-activities.ts`), the K-5 activity list.
- `npm run godot:data` also writes `godot/data/rules.json` and `godot/data/rule_cases.json` (`godot-rules.ts`): the level and practice rules' constants and the shared rule cases (`rules/`).
- Added `curriculum/`: `import-activities.ts` writes `story/activities/` from `docs/curriculum/k5-activities.psv`.
- One art copier into Godot: `sync-godot-assets.mjs` is gone; `npm run godot:assets` runs `sprites/godot_import.py` (through `sprites/run-python.mjs`), which copies the same Jungle maps, Jungle cast frames and guides' standing pictures into `godot/assets/sprites/`, plus the chibi pack. It never deletes a file.

### 2026-12-26
- `npm run godot:data` also writes `godot/data/lands.json` (`godot-lands.ts`); `npm run godot:assets` also copies 21 frames for each of the 57 guides outside the Jungle.

### 2026-12-10
- Expanded `sync-godot-assets.mjs` (`npm run godot:assets`) to sync `demonstrate_01..06.webp` frames alongside core animations and mouths (**370** total files synced into `godot/assets/sprites/`).
- Added `sync-godot-assets.mjs` (`npm run godot:assets`) and exempted generated binary `godot/assets/` from README checks in `check-standards.mjs`.
- Retired the `worldmap/WorldMapView.tsx` (475-line) legacy SRP exception from `LEGACY_LINE_CEILINGS` in `check-standards.mjs` after extracting `worldmap/MapStation.tsx` below the 400-line ceiling.
- Added `scripts/README.md` plus `check-standards.mjs`, `check-commit-msg.mjs`, `setup-hooks.mjs`, and `check-standards.test.ts` for automated hook and CI enforcement.
