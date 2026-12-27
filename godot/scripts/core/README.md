# Godot Headless Core & Mastery Logic

Pure `RefCounted` GDScript classes mirroring TypeScript skill graphs, BKT mastery, content parsing, and guide prompts.

## Inventory

- `content.gd`, `content.gd.uid` — Curriculum item loader and accessors (`godot/data/story.json`).
- `mastery.gd`, `mastery.gd.uid` — Bayesian Knowledge Tracing and anti-repeat item selection.
- `save_file.gd`, `save_file.gd.uid` — `SaveFile`: the save file's format and moves (the one-time copy of the pre-rename save, `merge_saves`), apart from the live state in `game.gd`; each profile keeps step 3's `levels`, `checks`, `subject_start` and `warmup_done` tables (`profile_table`, `profile_attempts`). Never deletes a file.
- `skills.gd`, `skills.gd.uid` — K-2 skill DAG, prerequisites, and region lock derivation.
- `story.gd`, `story.gd.uid` — Companion guide prompts, process praise, answer keys, and hints.

## Progress Log

### 2026-12-10
- Synced `content.gd` and `story.gd` with Web `content/generators.ts` (`ten_frame_build:chain-*`, `number_line_jump:leap-*`, `bed`/`vines`/`pond` themes), achieving 100% parity.
- Added `godot/scripts/core/README.md`.
