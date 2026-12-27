# Godot Exported Curriculum Data

JSON snapshots flattened directly from the TypeScript curriculum and skill graph via `npm run godot:data` (`scripts/export-godot-data.ts`) so the Godot build shares identical content without manual duplication.

## Inventory

- `skills.json` — Exported skill DAG nodes, labels, and prerequisites.
- `story.json` — Exported activity items validated against the TypeScript schema.
- `animals.json` — All 67 animals from `docs/product/chibi-spec.json` plus the motion sketch (`scripts/docs/animation-review/sketch.json`), read by `AnimalActor`.
- `lands.json` — The World's 14 lands: subject, places, guides, hello words, stage positions, each land's status and each place's skills (extras left out) and `charted` flag for the held-lands rule (`scripts/godot-lands.ts`), read at run time by `scripts/world/lands.gd`.
- `activities.json` — The K-5 activity list (`scripts/godot-activities.ts`, from `story/activities/`): 204 activities with their grades, subjects, boards and standards, read by `scripts/world/activities.gd`.
- `rules.json` — The level and practice rules' constants (`scripts/godot-rules.ts`, from `rules/constants.ts`): every value with its `E`/`O` tag and reason, read by `scripts/rules/rules.gd` (the retired half-life's numbers and each question kind's answer mode included).
- `warmup.json` — The math warm-up's questions by level and its score-free thank-yous (`scripts/godot-rules.ts`, from `placement/placement.ts`), read by `scripts/rules/warmup_run.gd`.
- `names.json` — The child-name rules (longest name, blocked words, refusal sentences) and shared cases from the web's `checkName` (`scripts/godot-names.ts`), read by `scripts/core/child_name.gd` and run by `test/test_child_names.gd`.
- `rule_cases.json` — The shared rule cases, copied from `rules/cases.json`: both engines run every case through their own rules.
- `sprites.json` — Painted-frame manifest written by `scripts/sprites/godot_import.py` (committed with no animals until the PC run packs them).

## Progress Log

### 2026-12-27
- Added `activities.json`.
- Added `rules.json` and `rule_cases.json` (step 3).
- Added `warmup.json`; `rules.json` gained `ANSWER_BY_TYPE`, `LEGACY_HALF_LIFE_DAYS` and `LEGACY_REVIEW_THRESHOLD` for Godot's rules.

### 2026-12-26
- Added `lands.json`.

### 2026-12-10
- Added `godot/data/README.md`.
