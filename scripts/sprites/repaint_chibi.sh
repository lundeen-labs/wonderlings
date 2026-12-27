#!/usr/bin/env bash
# The chibi repaint's queue from Git Bash (the PowerShell twin is repaint_chibi.ps1; runbook docs/product/chibi-repaint.md).
# Every finished job is skipped, so it can be stopped and started again. Arguments go to repaint.py:
#   bash scripts/sprites/repaint_chibi.sh all --dry-run       # every step of the one-go run and its job count, no GPU
#   bash scripts/sprites/repaint_chibi.sh all                 # check, maps, bases, auto-choose, frames, pack, Godot import
#   bash scripts/sprites/repaint_chibi.sh run                 # maps, bases, STOP to choose, frames for chosen bases
#   bash scripts/sprites/repaint_chibi.sh run --auto-choose   # the same, choosing bases automatically
#   bash scripts/sprites/repaint_chibi.sh run --dry-run       # every prompt and path, no GPU
#   bash scripts/sprites/repaint_chibi.sh all --full          # repaint the shipped art too (default: only what is missing)
#   bash scripts/sprites/repaint_chibi.sh status | check | choose beaker 2 | reroll bases/beaker/base2
set -euo pipefail  # stop on the first failure
cd "$(dirname "$0")/../.."  # the repo root
PY="${COMFY_PYTHON:-E:/ComfyUI/.venv/Scripts/python.exe}"  # the ComfyUI venv's Python (PIL, numpy)
export SPRITE_RAW="${SPRITE_RAW:-E:/tmp/sprites-chibi}"  # the repaint's raw folder, apart from E:/tmp/sprites-raw
export PYTHONIOENCODING=utf-8
"$PY" scripts/sprites/repaint.py "${@:-run}"  # repaint.py refuses to start while another queue holds its lock
