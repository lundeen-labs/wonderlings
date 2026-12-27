# Godot GUT Unit & Parity Tests

GUT (`GutTest`) automated test suite verifying core BKT logic, every manipulative board, screen flow, and parity against exported web JSON data.

## Inventory

- `test_core.gd`, `test_core.gd.uid` — Skill graph, BKT updates, selection, and mastery gating tests.
- `test_boards.gd`, `test_boards.gd.uid` — Tap/drag/snap and board answer parity tests.
- `test_living_world.gd`, `test_living_world.gd.uid` — Living 2.5D Jungle zones, GL shaders, foreground rims, zero-motion-sickness grounded transforms, `AnimalAI` independent loops, one-picture animals (`AnimalMoves`) and `play_motion` tests.
- `test_lands.gd`, `test_lands.gd.uid` — All 14 moving lands load, every animal stays on screen at four screen shapes, taps get a hello, calm mode holds the land still.
- `test_land_art.gd`, `test_land_art.gd.uid` — The lands' pictures: nothing taken out of a painting is back, nothing is smudged, plants never tear, the sky has no holes, water drags nothing along that stands in it and flows fast enough to see, the canyon's gears turn without a jump, no moving picture is one nobody has looked at, every animal and its shadow stand on ground. Data: `data/holes/` (written by `godot_land_layers.py --note`), `data/solid_ground.json` (by hand). Needs the web app's paintings in `public/sprites/`.
- `test_parity.gd`, `test_parity.gd.uid` — Verifies `godot/data/*.json` parity with TypeScript exports.
- `test_screens.gd`, `test_screens.gd.uid` — Activity flow, hint display, Pip reaction, and UI contract tests.

## Progress Log

### 2026-12-27
- `test_land_art.gd` has 9 tests now (the suite is 68): the speed of open water (it fails on 992841af's) and the canyon's gears.
- It had 7 before that (66): moving water and the names of moving pictures.
- Added `test_land_art.gd` (6 tests; the suite is 65). It fails on the art of 34d8037d and 949639c, and on the old spots of Twinkle and Orbit.

### 2026-12-26
- Added `test_lands.gd` (8 tests; the suite is 50).

### 2026-12-10
- Added `test_living_world.gd` and synced `test_core.gd` / `test_parity.gd` with `chain` and `leap` activity items.
- Added `godot/test/README.md`.
