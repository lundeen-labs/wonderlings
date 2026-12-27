# Docs builders

Scripts that write generated documentation pages from the repo's data.

## Inventory

- `build-chibi-spec.mjs` — Writes `docs/product/chibi-animation-spec.md` from `docs/product/chibi-spec.json` (`npm run docs:chibi`).
- `build-frame-manifest.mjs` — Expands `docs/product/frame-plan.json` against `chibi-spec.json` into `docs/product/frame-manifest.{json,md}` and fails, writing nothing, on any defect (`npm run docs:frames`). The plan covers the 56-animal roster of 6cae1e43; against today's 67-animal spec it reports the 11 animals the plan lacks (palette, zen, echo, sage, journey, kip, sal, inchy, mimi, tucker, newton), so the committed manifest stays the 56-animal one until the plan gains them.
- **Subfolders**: `animation-review/`.

## Progress Log

### 2026-12-27
- Added `scripts/docs/README.md` when the two versions of the game were joined.
- Restored `build-frame-manifest.mjs` and `docs:frames` (6cae1e43, dropped by main's merge 1cb8b169); fed 6cae1e43's 56-animal spec it reproduces the committed manifest byte for byte.
