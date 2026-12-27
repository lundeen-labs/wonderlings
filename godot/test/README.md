# Godot GUT Unit & Parity Tests

GUT (`GutTest`) automated test suite verifying core BKT logic, every manipulative board, screen flow, and parity against exported web JSON data.

## Inventory

- `test_core.gd`, `test_core.gd.uid` — Skill graph, BKT updates, selection, and mastery gating tests.
- `test_play_steps.gd`, `test_play_steps.gd.uid` — Step 3 in play: worked rounds for a new skill, the closest row (new above, review below), the skill underneath after misses on two different questions, objects only on Godot's boards, one practice round counted inside.
- `test_boards.gd`, `test_boards.gd.uid` — Tap/drag/snap and board answer parity tests.
- `test_fit.gd`, `test_fit.gd.uid` — The fit pass at the 8 sizes: the window grow factor keeps a button at 56 CSS px, the play layout and lands-page columns per size.
- `test_activities.gd`, `test_activities.gd.uid` — The K-5 activity list: 204 rows once each, every place in `lands.json` taught by its own guide, every animal has an activity, every land a required activity at every grade K-5, the six extras never required, every row has its thinking line, known boards and standards.
- `test_animal_actor.gd`, `test_animal_actor.gd.uid` — `AnimalActor`: idle routine, signature action, stand-in drawing, reduced motion.
- `test_living_world.gd`, `test_living_world.gd.uid` — Living 2.5D Jungle zones, GL shaders, foreground rims, zero-motion-sickness grounded transforms, `AnimalAI` independent loops, lively micro-expressions, one-picture animals (`AnimalMoves`) and `play_motion` tests.
- `test_lands.gd`, `test_lands.gd.uid` — All 14 moving lands load, every animal stays on screen at four screen shapes, taps get a hello, calm mode holds the land still.
- `test_land_art.gd`, `test_land_art.gd.uid` — The lands' pictures: nothing taken out of a painting is back, nothing is smudged, plants never tear, the sky has no holes, water drags nothing along that stands in it and flows fast enough to see, the canyon's gears turn without a jump, no moving picture is one nobody has looked at, every animal and its shadow stand on ground. Data: `data/holes/` (written by `godot_land_layers.py --note`), `data/solid_ground.json` (by hand). Needs the web app's paintings in `public/sprites/`.
- `test_parity.gd`, `test_parity.gd.uid` — Verifies `godot/data/*.json` parity with TypeScript exports, `activities.json` included (version 1, 204 rows).
- `test_rule_cases.gd`, `test_rule_cases.gd.uid` — Every shared rule case (`data/rule_cases.json`, from the web's `rules/cases.json`) through Godot's rules; fails when a function has no dispatcher or a case did not run (`scripts/godot-rules.test.ts` checks both runners' tables).
- `test_rule_wiring.gd`, `test_rule_wiring.gd.uid` — The rules in play: the warm-up (staircase, start, seeds, never right or wrong, never for a child with progress), an old mastered skill's first check with mastery kept, a due check never first and at most 1 in 5, implicit review, a failed check keeping the Wonderling, the 7-day check at step one, levels up and down with the peak, thinking answers touching nothing, 1 in 5 thinking, the worked twin on miss 2.
- `test_rules_constants.gd`, `test_rules_constants.gd.uid` — `rules.json` loads with every rule tagged; Godot's kept constants (BKT priors, success band, no-repeat window, mastery bar) equal it; the level scale; an answer mode for every question kind.
- `test_child_names.gd`, `test_child_names.gd.uid` — Child names: every shared case of `data/names.json` matches the web, old saves show "Child N" and write no name, the picker shows names, a refused name adds nobody, a name lives only in its profile, naming and renaming, the one-time grade question (and "Not now"), buttons that grow to 56 CSS px on a phone.
- `test_held_lands.gd`, `test_held_lands.gd.uid` — Held lands: the export carries each place's skills (extras left out) and `charted`, a land is finished when every live place is held, the list only grows and keeps unknown ids, an old save gets its held lands on load, earned skills and checks ever held count, another shape moves into `extra`.
- `test_save_migration.gd`, `test_save_migration.gd.uid` — The one-time copy of the legacy Mathlings save to `user://wonderlings_save.json`.
- `test_save_rules.gd`, `test_save_rules.gd.uid` — Step 3's profile tables (`levels`, `checks`, `subject_start`, `warmup_done`, typed `attempts`) with no version bump: a step 2 profile loads with every key kept, the tables round-trip, a table of another shape moves into `extra`.
- `test_save_v2.gd`, `test_save_v2.gd.uid` — Save v2 child profiles: v1 becomes profile 1 keeping unknown skills and keys, the `.v1.json` copy, both legacy files, a newer version never written, profiles kept apart, the picker.
- `fixtures/` — real old saves (v1 Wonderlings, both legacy Mathlings files, one with unknown keys); see `fixtures/README.md`.
- `test_screens.gd`, `test_screens.gd.uid` — Activity flow, hint display, the place guide's reaction, and UI contract tests.

## Progress Log

### 2026-12-27 (step 3)
- Added `test_rule_cases.gd` (all 158 shared rule cases), `test_rules_constants.gd`, `test_save_rules.gd` and `test_rule_wiring.gd`; the suite is 128.

### 2026-12-27
- Added `test_activities.gd` (7 tests) and an activity-list check in `test_parity.gd`; the suite is 91.

### 2026-12-27 (moving lands, from main)
- `test_land_art.gd` has 9 tests now (the suite is 68): the speed of open water (it fails on 992841af's) and the canyon's gears.
- It had 7 before that (66): moving water and the names of moving pictures.
- Added `test_land_art.gd` (6 tests; the suite is 65). It fails on the art of 34d8037d and 949639c, and on the old spots of Twinkle and Orbit.

### 2026-12-26
- Added `test_lands.gd` (8 tests; the suite is 50).

### 2026-12-10
- Added `test_living_world.gd` and synced `test_core.gd` / `test_parity.gd` with `chain` and `leap` activity items.
- Added `godot/test/README.md`.
