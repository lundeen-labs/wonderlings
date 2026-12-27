#!/usr/bin/env bash
# Render every land's art on the local ComfyUI, in order, skipping whatever is already drawn, so the queue can be
# stopped (for example to free the GPU for a narration render) and started again without repeating work.
#   1. three adventure-map candidates for every land beyond the Jungle (first: the maps carry most of a land's look)
#   2. the frames of every animal whose base picture is chosen (BASES below: animal:base number)
#   3. four base picture candidates for every native animal that has none yet
# Usage: bash scripts/sprites/queue_natives.sh > E:/tmp/natives_queue.log 2>&1   (ComfyUI running on 127.0.0.1:8188)
#        DRY_RUN=1 bash scripts/sprites/queue_natives.sh   # print every prompt and path; draws and writes nothing
# The chibi repaint has its own queue: scripts/sprites/repaint_chibi.ps1 (docs/product/chibi-repaint.md).
set -euo pipefail  # stop on the first failure, so a sick GPU never burns the night
cd "$(dirname "$0")/../.."  # the repo root
PY="${COMFY_PYTHON:-E:/ComfyUI/.venv/Scripts/python.exe}"  # the ComfyUI venv's Python (has PIL)
RAW="E:/tmp/sprites-raw"  # where generate.py writes, outside the repo
DRY="${DRY_RUN:+--dry-run}"  # --dry-run when DRY_RUN is set

LANDS=$("$PY" -c "import sys; sys.path.insert(0, 'scripts/sprites'); import cast; print(' '.join(cast.LANDS))")  # every land beyond the Jungle
for l in $LANDS; do  # 1. map candidates; generate.py skips candidates already drawn
  "$PY" scripts/sprites/generate.py land "$l" --seeds 3 --seed-offset 10 $DRY  # three maps to choose from (seeds 10+: the label-free prompt of 2026-11-02)
done

# The chosen base picture of each animal, after looking at its contact sheet (edit as more are chosen).
BASES="shelly:2 otto:1 clementine:0 inky:0 bluebell:2 albert:2 hummy:3 gus:3 cammie:0 rosie:1 finn:1 tilly:2 gracie:1 marty:2 luna:1 yuki:2 mo:1 gigi:1 ziggy:1 leo:1 frost:1 poppy:2 bo:2 bella:1 lumi:1 orbit:2 nova:1 twinkle:2 dash:0 kip:0 paddle:1 sal:2 ripple:1 nell:1 bea:1 nutmeg:1 inchy:2 hazel:1 dabble:1 penny:1 roxie:1 millie:1 ollie:1 mimi:1 dottie:1 clover:1 chip:1 rory:2 bruno:1 sunny:2 ringo:1 tucker:3 patch:1 hattie:2 moss:1 zip:1 benny:2"  # all 57, chosen 2026-11-03 from the four candidates each

for ab in $BASES; do  # 2. frames; generate.py skips frames already cut
  if [ -z "$DRY" ]; then echo "${ab##*:}" > "$RAW/${ab%%:*}/chosen.txt"; fi  # the chosen base, which pack.py reads
  "$PY" scripts/sprites/generate.py frames "${ab%%:*}" --base "${ab##*:}" $DRY  # every sequence from the chosen base
done

NATIVES=$("$PY" -c "import sys; sys.path.insert(0, 'scripts/sprites'); import cast; print(' '.join(cast.NATIVES))")  # every native, from cast.py
for a in $NATIVES; do  # 3. base candidates
  [ -f "$RAW/$a/base3.cut.png" ] && continue  # already has all four
  "$PY" scripts/sprites/generate.py base "$a" --seeds 4 $DRY  # four candidates to choose from
done

echo "queue done"  # the log's last line when everything is drawn
