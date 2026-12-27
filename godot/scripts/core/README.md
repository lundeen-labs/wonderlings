# Godot Headless Core & Mastery Logic

Pure `RefCounted` GDScript classes mirroring TypeScript skill graphs, BKT mastery, content parsing, and guide prompts.

## Inventory

- `content.gd`, `content.gd.uid` — Curriculum item loader and accessors (`godot/data/story.json`); `near_twin`, the different, similar question worked on a second miss (web `content/twin.ts`).
- `speech.gd`, `speech.gd.uid` — `Speech`: reads a line with the device's own voice where Godot has one (`audio/general/text_to_speech` on), for the K-1 thinking line; silent elsewhere.
- `mastery.gd`, `mastery.gd.uid` — Bayesian Knowledge Tracing and anti-repeat item selection; `select_next` takes an extra cost (the place's level and the build share, `rules/play_book.gd`), `region_items` lists a place's items.
- `save_file.gd`, `save_file.gd.uid` — `SaveFile`: the save file's format and moves (the one-time copy of the pre-rename save, `merge_saves`), apart from the live state in `game.gd`; each profile keeps step 3's `levels`, `checks`, `subject_start`, `warmup_done` and `last_round_count` tables (`profile_table`, `profile_attempts`, `profile_list` for `held_lands`). Never deletes a file.
- `child_name.gd`, `child_name.gd.uid` — `ChildName`: the web's name rules from `data/names.json` (`check`, `problem_text`), and `label` (the name, or "Child N"). Names live only in their profile and are never logged.
- `skills.gd`, `skills.gd.uid` — K-2 skill DAG, prerequisites, and region lock derivation.
- `worked.gd`, `worked.gd.uid` — `Worked`: a question worked step by step, right steps only, shown for the near twin on a second miss ("Let's do one like it.").
- `story.gd`, `story.gd.uid` — Companion guide prompts, process praise, answer keys, and hints.

## Progress Log

### 2026-12-27 (step 3)
- Added `worked.gd`, `Content.near_twin`, `Mastery.region_items` and the `cost` term of `select_next`.

### 2026-12-10
- Synced `content.gd` and `story.gd` with Web `content/generators.ts` (`ten_frame_build:chain-*`, `number_line_jump:leap-*`, `bed`/`vines`/`pond` themes), achieving 100% parity.
- Added `godot/scripts/core/README.md`.
