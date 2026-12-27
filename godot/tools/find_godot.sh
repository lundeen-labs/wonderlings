#!/usr/bin/env bash
# Source this to set GODOT to the Godot the game is built with, and to get godot_step, which runs it with a time limit.
# The one place the version is written down.
# Order: a GODOT you set, the copy scripts/cloud/setup.sh installs, winget's console copy on Windows, `godot` on PATH.
# On Windows a `godot` on PATH can be the windowed program, which prints nothing that the scripts here could read.

GODOT_VERSION="4.7.2-stable"
GODOT_CLOUD="${WONDERLINGS_TOOLS:-$HOME/.cache/wonderlings-tools}/godot-$GODOT_VERSION/godot"
GODOT_WINGET="${LOCALAPPDATA:-}/Microsoft/WinGet/Packages/GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe/Godot_v${GODOT_VERSION}_win64_console.exe"

if [ -z "${GODOT:-}" ]; then
  if [ -x "$GODOT_CLOUD" ]; then
    GODOT="$GODOT_CLOUD"
  elif [ -n "${LOCALAPPDATA:-}" ] && [ -f "$GODOT_WINGET" ]; then
    GODOT="$GODOT_WINGET"
  elif command -v godot >/dev/null 2>&1; then
    GODOT="$(command -v godot)"
  fi
fi
if ! command -v "${GODOT:-godot-not-found}" >/dev/null 2>&1; then
  echo "Godot $GODOT_VERSION not found. On a cloud computer run: bash scripts/cloud/setup.sh. Elsewhere set GODOT to its path." >&2
  exit 1
fi
export GODOT
case "$("$GODOT" --version 2>/dev/null)" in
  "${GODOT_VERSION/-/.}"*) ;;
  *) echo "Note: $GODOT isn't Godot $GODOT_VERSION, the version the game is built with." >&2 ;;
esac

# godot_step <seconds> <what it is> <Godot's arguments>: runs Godot, and ends it with a message when it never would,
# as when a script loops forever.
godot_step() {
  local limit="$1" what="$2" status=0
  shift 2
  timeout -k 5 "$limit" "$GODOT" "$@" || status=$?
  if [ "$status" = 124 ] || [ "$status" = 137 ]; then
    echo "Stopped: $what was still running after $limit s. A script may loop forever." >&2
    status=124
  fi
  return "$status"
}
