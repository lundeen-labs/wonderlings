#!/usr/bin/env bash
# Source this to set GODOT to the Godot the game is built with. The one place its version is written down.
# Order: a GODOT you set, the copy scripts/cloud/setup.sh installs, `godot` on PATH, Tyler's winget copy.

GODOT_VERSION="4.7.2-stable"
GODOT_CLOUD="${WONDERLINGS_TOOLS:-$HOME/.cache/wonderlings-tools}/godot-$GODOT_VERSION/godot"

if [ -z "${GODOT:-}" ]; then
  if [ -x "$GODOT_CLOUD" ]; then
    GODOT="$GODOT_CLOUD"
  elif command -v godot >/dev/null 2>&1; then
    GODOT="$(command -v godot)"
  elif [ -n "${LOCALAPPDATA:-}" ]; then
    GODOT="$LOCALAPPDATA/Microsoft/WinGet/Packages/GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe/Godot_v${GODOT_VERSION}_win64_console.exe"
  fi
fi
if ! command -v "${GODOT:-godot-not-found}" >/dev/null 2>&1; then
  echo "Godot $GODOT_VERSION not found. On a cloud computer run: bash scripts/cloud/setup.sh. Elsewhere set GODOT to its path." >&2
  exit 1
fi
export GODOT
