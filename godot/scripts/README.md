# Godot GDScript Source Root

Autoload game state and domain script directories implementing the Godot 4.7 build of Wonderlings.

## Inventory

- `game.gd`, `game.gd.uid` — Autoload `Game` node managing learner mastery/settings (`play_motion`, `reduced_motion`, `calm_mode`) and local JSON saves; `next_activity`/`record`/`served` go through the place's `PlayBook` (step 3 rules), `clock_ms` holds the clock still in tests; `sync_held_lands` fills the active profile's `held_lands` on load, on a switch and after every answer.
- **Subfolders**: `core/`, `board/`, `rules/`, `ui/`, `world/`.

## Progress Log

### 2026-12-10
- Added `play_motion` default-live override to `game.gd` and linked `world/` (`living_jungle.gd`, `jungle_station.gd`, `jungle_character.gd`).
- Added `godot/scripts/README.md`.
