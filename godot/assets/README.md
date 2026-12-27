# godot/assets

Pictures the Godot 4 build draws. Everything here is tracked by git, with the `.import` notes Godot writes beside it.

- `sprites/` — copies from `public/sprites`, made by `npm run godot:assets` (`scripts/sprites/godot_import.py`):
  the Jungle's painted maps (`sprites/jungle/`), the Jungle cast's painted frames, every other guide's standing
  picture `idle_01.webp`, and, once the chibi repaint is packed, each animal's chibi frames, which
  `godot/data/sprites.json` lists for `AnimalActor`. `shut_01.webp`, a guide's picture with its eyes shut, is made
  here by `scripts/sprites/godot_blinks.py`.
- `lands/` — the 14 moving land maps plus the Jungle's treetops, 7-8 files each (`docs/product/moving-lands.md`).
  `godot_import.py` never writes here.
- `land_maps/` — the chibi land maps, `land_maps/<land>/map.webp`, copied by `godot_import.py` once
  `world/land-maps.json` names a chibi painting for the land (none yet).

The script copies only changed files and never deletes one. After it runs, open the project once (or
`godot --headless --path godot --import`) so Godot imports the new WebP files, and commit them with their `.import`
notes. An animal missing from `sprites.json` is drawn as a code stand-in by `AnimalActor`. Runbook:
`docs/product/chibi-repaint.md`.
