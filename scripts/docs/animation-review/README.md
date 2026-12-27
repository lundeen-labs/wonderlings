# Animation review page

Builds the page that plays every animal's animations (MA1-T67) for review, and holds the motion sketch the Godot
`AnimalActor` stand-in plays.

## Inventory

- `build.py` — Builds the review page from `docs/product/chibi-spec.json`, `sketch.json` and `template.html`.
- `sketch.json` — Per-beat motion, prop action and effect for each animal's idle routine and signature (exported to `godot/data/animals.json` by `npm run godot:data`).
- `template.html` — The page template `build.py` fills.

## Progress Log

### 2026-12-27
- Added `scripts/docs/animation-review/README.md` when the two versions of the game were joined.
