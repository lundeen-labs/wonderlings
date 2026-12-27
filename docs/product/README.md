# Product Pipelines & Expansion Specs

Product specifications governing expansion land rollout, offline painted art pipelines, static piece art, mobile packaging, and world UX design.

## Inventory

- `chibi-animation-spec.md`, `chibi-spec.json` — Chibi animation state specification across the cast.
- `chibi-repaint.md`, `chibi-repaint-handoff.md` — Runbook for the local chibi queue (default: routine and signature over the shipped art; `--full` repaints all) and the paste-ready prompt for a local session.
- `gemini-prompts.md` — Gemini prompt pack for animation concepts (MA1-T68).
- `rename-wonderlings.md` — The Mathlings-to-Wonderlings rename: what changed, what keeps the old name and why, and the steps that need Tyler.
- `expansion-plan.md`, `expansion-research.json` — Phased expansion plan and structured metadata.
- `frame-manifest.json`, `frame-manifest.md`, `frame-plan.json` — Generated sprite frame manifest (`npm run docs:frames`) and animation slot plan.
- `land-art-pipeline.md`, `land-roster.md`, `landscape-plan.json`, `piece-art-pipeline.md` — Land roster, landscape painter plan, and historical piece art generation documentation.
- `moving-lands.md` — The 14 moving lands in the Godot game: what was added, how to hook one up, import settings and known gaps.
- `mobile-companion.md` — Mobile companion product requirements.
- `world-design.md` — World map and per-land UX specification.
- **Subfolders**: `previews/` — animated WebP previews written by `scripts/sprites/preview.py` and shown in `chibi-animation-spec.md` (`npm run docs:chibi`); empty (`.gitkeep`, `README.md`) until the chibi queue has run.

## Progress Log

### 2026-12-27
- Restored `previews/.gitkeep` (1e594258) and the `docs:frames` builder (6cae1e43), both dropped by main's merge 1cb8b169.

### 2026-12-13
- Integrated chibi animation spec, frame manifest, land roster, and landscape plan docs from `claude/cool-mayer-anbxg7`.

### 2026-12-10
- Added `docs/product/README.md`.
