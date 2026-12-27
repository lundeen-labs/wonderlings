# Chibi animation previews

Animated WebP previews of every animal's animations and every land's ambient loops, shown in `../chibi-animation-spec.md`. Written by `scripts/sprites/preview.py` after the chibi queue has packed frames (`docs/product/chibi-repaint.md`); `npm run docs:chibi` then rebuilds the spec page with them. Nothing here is drawn by hand.

## Inventory

- `.gitkeep` — Keeps the empty folder in git until the first previews are written.
- `<animal>/<animation>.webp`, `land-<land>/<loop>.webp`, `index.json` — Written by `preview.py` (none yet).

## Progress Log

### 2026-12-27
- Restored the folder (1e594258's `.gitkeep`, dropped by main's merge 1cb8b169) and added this README.
