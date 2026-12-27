#!/usr/bin/env bash
# One command to verify the Godot build: import, unit tests (GUT, headless), then a
# windowed autoplay of every region and a visit to every land that save screenshots to $1 (default ./builds/shots).
# `--tests-only` stops after the headless tests (what CI runs: .github/workflows/godot.yml,
# with GODOT pointing at the binary setup-godot put on PATH).
set -euo pipefail
cd "$(dirname "$0")/.."
GODOT="${GODOT:-$LOCALAPPDATA/Microsoft/WinGet/Packages/GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe/Godot_v4.7.2-stable_win64_console.exe}"
TESTS_ONLY=0
if [ "${1:-}" = "--tests-only" ]; then
  TESTS_ONLY=1
  shift
fi
OUT="${1:-builds/shots}"
"$GODOT" --headless --path . --import >/dev/null 2>&1
"$GODOT" --headless --path . -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit -gconfig=
if [ "$TESTS_ONLY" = 1 ]; then
  echo "verify: tests passed"
  exit 0
fi
mkdir -p "$OUT"
for r in number_meadow fact_forest place_valley balance_bay; do
  "$GODOT" --path . --rendering-driver opengl3 --resolution 1280x800 -- --autoplay="$r" --shot="$(realpath "$OUT")/$r"
done
"$GODOT" --path . --rendering-driver opengl3 --resolution 1280x800 -- --lands --shot="$(realpath "$OUT")/land"
echo "verify: tests passed; screenshots in $OUT"
