# Godot GUT Unit & Parity Tests

GUT (`GutTest`) automated test suite verifying core BKT logic, every manipulative board, screen flow, and parity against exported web JSON data.

## Inventory

- `test_core.gd`, `test_core.gd.uid` — Skill graph, BKT updates, selection, and mastery gating tests.
- `test_boards.gd`, `test_boards.gd.uid` — Tap/drag/snap and board answer parity tests.
- `test_activities.gd`, `test_activities.gd.uid` — The K-5 activity list: 204 rows once each, every place in `lands.json` taught by its own guide, every animal has an activity, every land a required activity at every grade K-5, the six extras never required, every row has its thinking line, known boards and standards.
- `test_animal_actor.gd`, `test_animal_actor.gd.uid` — `AnimalActor`: idle routine, signature action, stand-in drawing, reduced motion.
- `test_living_world.gd`, `test_living_world.gd.uid` — Living 2.5D Jungle zones, GL shaders, foreground rims, zero-motion-sickness grounded transforms, `AnimalAI` independent loops, lively micro-expressions, and `play_motion` tests.
- `test_lands.gd`, `test_lands.gd.uid` — All 14 moving lands load, every animal stays on screen at four screen shapes, taps get a hello, calm mode holds the land still.
- `test_parity.gd`, `test_parity.gd.uid` — Verifies `godot/data/*.json` parity with TypeScript exports, `activities.json` included (version 1, 204 rows).
- `test_save_migration.gd`, `test_save_migration.gd.uid` — The one-time copy of the legacy Mathlings save to `user://wonderlings_save.json`.
- `test_save_v2.gd`, `test_save_v2.gd.uid` — Save v2 child profiles: v1 becomes profile 1 keeping unknown skills and keys, the `.v1.json` copy, both legacy files, a newer version never written, profiles kept apart, the picker.
- `fixtures/` — real old saves (v1 Wonderlings, both legacy Mathlings files, one with unknown keys); see `fixtures/README.md`.
- `test_screens.gd`, `test_screens.gd.uid` — Activity flow, hint display, the place guide's reaction, and UI contract tests.

## Progress Log

### 2026-12-27
- Added `test_activities.gd` (7 tests) and an activity-list check in `test_parity.gd`; the suite is 91.

### 2026-12-26
- Added `test_lands.gd` (8 tests; the suite is 50).

### 2026-12-10
- Added `test_living_world.gd` and synced `test_core.gd` / `test_parity.gd` with `chain` and `leap` activity items.
- Added `godot/test/README.md`.
