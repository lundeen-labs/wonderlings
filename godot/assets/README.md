# godot/assets

Generated, not hand-made. `scripts/sprites/godot_import.py` copies the packed sprites from `public/sprites` into
`animals/<id>/` and `lands/<land>/map.webp` here and writes `godot/data/sprites.json`, which lists them for the Godot 4
build. Git ignores those copies (`animals/`, `lands/`); `sprites/`, the living Jungle's painted layers and animals, is tracked
and is not touched by the script. For the copies, run the script (no GPU, seconds) after packing or after a fresh clone, then open the
project once (or `godot --headless --path godot --import`) so Godot imports the WebP files. An animal missing from
`sprites.json` is drawn as a code stand-in. Runbook: `docs/product/chibi-repaint.md`.
