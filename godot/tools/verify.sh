#!/usr/bin/env bash
# One command to verify the Godot build: import, a compile check of every script, unit tests (GUT, headless), then
# play.sh plays every place, opens every land and saves screenshots to $1 (default ./builds/shots).
# `--tests-only` stops after the headless tests.
set -euo pipefail
cd "$(dirname "$0")/.."
source tools/find_godot.sh
TESTS_ONLY=0
if [ "${1:-}" = "--tests-only" ]; then
  TESTS_ONLY=1
  shift
fi
godot_step 180 "the import" --headless --path . --import >/dev/null
godot_step 60 "the compile check" --headless --path . -s res://tools/check_scripts.gd
godot_step 180 "the test run" --headless --path . -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit -gconfig=
if [ "$TESTS_ONLY" = 1 ]; then
  echo "verify: tests passed"
  exit 0
fi
bash tools/play.sh --out "${1:-builds/shots}"
echo "verify: tests passed; screenshots in ${1:-builds/shots}"
