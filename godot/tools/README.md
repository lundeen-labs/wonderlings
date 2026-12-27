# Godot Verification Tools

Automation scripts driving headless GUT test runs and windowed screenshot smoke checks for the Godot 4.7 build.

## Inventory

- `verify.sh` — Runs Godot project import, full GUT test suite, and windowed autoplay screenshot verification across regions.
- `time_jungle.gd`, `time_jungle.gd.uid` — Prints the middle frame time of both Jungle maps. Run it windowed with vsync off, and take turns with the version you compare against.
- `land_thumbs.gd`, `land_thumbs.gd.uid` — Takes the 14 small pictures for the "All lands" page from the moving maps, so moving pieces such as the windmill's sails are in them. The command is at the top of the file.

## Progress Log

### 2026-12-27
- Added `time_jungle.gd`.
- Added `land_thumbs.gd`. It replaces `scripts/sprites/godot_land_thumbs.py`, which shrank the bare painting and so lost the sails and the gears.

### 2026-12-10
- Added `godot/tools/README.md`.
