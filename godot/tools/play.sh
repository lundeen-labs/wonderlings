#!/usr/bin/env bash
# See the game: plays every place, opens every land, and saves a picture of each step plus one overview (overview_1.png).
#   bash godot/tools/play.sh                                  everything, 1280x800
#   bash godot/tools/play.sh --only balance_bay,reef          just these places or lands ("map" is the Jungle's two maps)
#   bash godot/tools/play.sh --only fact_forest --item leap  the questions whose id holds this, instead of a middle one
#   bash godot/tools/play.sh --only reef --tap                also tap every animal of the land twice, then try calm mode
#   bash godot/tools/play.sh --size 844x390 --out /tmp/phone  another screen, another folder
#   bash godot/tools/play.sh --only fact_forest --movie       also a 30-pictures-a-second film, with 10 s on each map or land
# Works with no screen (it draws in memory). Exits 1 and says what is wrong when a piece doesn't move, a right answer
# isn't accepted, a wrong one is, a button is off the screen or a script reports an error.
set -euo pipefail
cd "$(dirname "$0")/.."
source tools/find_godot.sh

OUT="builds/shots" SIZE="1280x800" ONLY="" ITEM="" MOVIE=0 MORE=()
while [ $# -gt 0 ]; do
  case "$1" in
    --out) OUT="$2"; shift 2 ;;
    --size) SIZE="$2"; shift 2 ;;
    --only) ONLY="$2"; shift 2 ;;
    --item) ITEM="$2"; shift 2 ;;
    --tap) MORE+=(--tap); shift ;;
    --movie) MOVIE=1; shift ;;
    *) echo "play: unknown option $1 (see the top of godot/tools/play.sh)" >&2; exit 2 ;;
  esac
done
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
LOG="$OUT/godot.log"
rm -f "$OUT"/*.png "$OUT"/play.avi "$OUT"/play.mp4

SCREEN=()
if [ "$(uname -s)" = "Linux" ] && [ -z "${DISPLAY:-}" ]; then
  command -v xvfb-run >/dev/null || { echo "play: no screen here and no xvfb-run (apt package xvfb)" >&2; exit 1; }
  SCREEN=(xvfb-run -a -s "-screen 0 ${SIZE}x24")
fi
FILM=()
[ "$MOVIE" = 1 ] && FILM=(--write-movie "$OUT/play.avi") && MORE+=(--film)

nothing_played() {
  grep -E '^check_scripts: |^Stopped: |Parse Error' "$LOG" | head -20 || true
  echo "play: $1, so nothing was played. All of it: $LOG"
  exit 1
}
godot_step 180 "the import" --headless --path . --import >"$LOG" 2>&1 || nothing_played "the import failed"
# A script that doesn't compile can keep the game from ever quitting, so it is looked for first.
godot_step 60 "the compile check" --headless --path . --script res://tools/check_scripts.gd >"$LOG" 2>&1 ||
  nothing_played "not every script passed the compile check"
LIMIT=300 # seconds; everything takes about 20 on a cloud computer
[ "$MOVIE" = 1 ] && LIMIT=1200 # every frame is drawn
# A fixed 30 frames a second keeps the timing the same however slowly this computer draws.
STATUS=0
"${SCREEN[@]}" timeout -k 5 "$LIMIT" "$GODOT" --path . --rendering-driver opengl3 --audio-driver Dummy --resolution "$SIZE" --fixed-fps 30 \
  --disable-vsync "${FILM[@]}" res://tools/play_places.tscn -- --out="$OUT" --only="$ONLY" --item="$ITEM" "${MORE[@]}" >"$LOG" 2>&1 || STATUS=$?

if [ "$MOVIE" = 1 ] && command -v ffmpeg >/dev/null; then
  ffmpeg -loglevel error -y -i "$OUT/play.avi" -c:v libx264 -pix_fmt yuv420p -crf 20 "$OUT/play.mp4" && rm "$OUT/play.avi"
fi
grep -E '^play: ' "$LOG" || true
if grep -q 'SCRIPT ERROR' "$LOG"; then
  STATUS=1
  echo "play: the game reported script errors (all of them in $LOG):"
  grep -m5 -A1 'SCRIPT ERROR' "$LOG"
fi
case "$STATUS" in 124 | 137) echo "play: the game was still running after $LIMIT s and was stopped" ;; esac
[ "$STATUS" = 0 ] || echo "play: something is wrong, exit $STATUS. Log: $LOG"
[ ! -f "$OUT/overview_1.png" ] || echo "play: look at $OUT/overview_1.png first"
exit "$STATUS"
