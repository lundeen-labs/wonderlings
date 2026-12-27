#!/usr/bin/env bash
# Gets a cloud computer ready to build Wonderlings: npm packages, Godot, and the game's first import, side by side.
#   bash scripts/cloud/setup.sh          safe to run again: it only does what is missing
#   bash scripts/cloud/setup.sh --web    also the two templates a web export needs (20 MB, not the 1.3 GB pack)
#   bash scripts/cloud/setup.sh --hook   how .claude/settings.json calls it: silent outside cloud sessions, never blocks one
set -uo pipefail

WEB=0
for arg in "$@"; do
  case "$arg" in
    --web) WEB=1 ;;
    --hook) [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0 ;;
    *) echo "setup: unknown option $arg (known: --web, --hook)" >&2; exit 2 ;;
  esac
done
if [ "$(uname -s)-$(uname -m)" != "Linux-x86_64" ]; then
  echo "setup: made for 64-bit Linux cloud computers. On Windows: npm install, and winget install GodotEngine.GodotEngine"
  exit 0
fi

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TOOLS="${WONDERLINGS_TOOLS:-$HOME/.cache/wonderlings-tools}"
GODOT_VERSION="$(sed -n 's/^GODOT_VERSION="\(.*\)"$/\1/p' "$ROOT/godot/tools/find_godot.sh")"
RELEASE="https://github.com/godotengine/godot/releases/download/$GODOT_VERSION"
# From the release's own SHA512-SUMS.txt. Change it together with GODOT_VERSION.
GODOT_SHA512="9aa00f7a605200940bce3027a567b782f49bd8e940dd06ae9e987bd65aee1b1467edd56ed84fcdcbdd44354bf613bdbb4e5d2913e925850368e150c59ed54c65"
LOGS="$TOOLS/logs"
mkdir -p "$LOGS"
STARTED=$SECONDS

# Two sessions, or the hook and a person, may start this at once: the second waits, then finds the work done.
exec 9>"$TOOLS/setup.lock"
flock 9

install_npm() {
  local stamp="$ROOT/node_modules/.wonderlings-lock" want
  want="$(sha256sum "$ROOT/package-lock.json" | cut -d' ' -f1)"
  [ "$(cat "$stamp" 2>/dev/null)" = "$want" ] && return 0
  (cd "$ROOT" && npm ci --no-audit --no-fund --prefer-offline) && echo "$want" >"$stamp"
}

install_godot() {
  local home="$TOOLS/godot-$GODOT_VERSION"
  if [ ! -x "$home/godot" ]; then
    local tmp name="Godot_v${GODOT_VERSION}_linux.x86_64"
    tmp="$(mktemp -d "$TOOLS/download.XXXXXX")" || return 1
    curl -fsSL --retry 3 -o "$tmp/godot.zip" "$RELEASE/$name.zip" &&
      echo "$GODOT_SHA512  $tmp/godot.zip" | sha512sum -c - &&
      unzip -q "$tmp/godot.zip" "$name" -d "$tmp" &&
      mkdir -p "$home" && mv "$tmp/$name" "$home/godot" && chmod +x "$home/godot"
    local ok=$?
    rm -rf "$tmp"
    [ $ok -eq 0 ] || return 1
  fi
  # The first import takes 12 s; later ones only look for changes, and verify.sh and play.sh do those themselves.
  [ -d "$ROOT/godot/.godot/imported" ] || "$home/godot" --headless --path "$ROOT/godot" --import
}

install_web_templates() {
  python3 "$ROOT/scripts/cloud/web_templates.py" "$RELEASE" "$GODOT_VERSION"
}

declare -A JOBS=()
start() { "$2" >"$LOGS/$1.log" 2>&1 & JOBS[$1]=$!; }
start npm install_npm
start godot install_godot
[ "$WEB" = 1 ] && start web-templates install_web_templates

FAILED=()
for name in "${!JOBS[@]}"; do wait "${JOBS[$name]}" || FAILED+=("$name"); done

GODOT="$TOOLS/godot-$GODOT_VERSION/godot"
# Lets later commands of a Claude session use "$GODOT" directly.
[ -n "${CLAUDE_ENV_FILE:-}" ] && [ -x "$GODOT" ] && echo "export GODOT=\"$GODOT\"" >>"$CLAUDE_ENV_FILE"

if [ ${#FAILED[@]} -gt 0 ]; then
  for name in "${FAILED[@]}"; do
    echo "setup: $name failed. Last lines of $LOGS/$name.log:"
    tail -5 "$LOGS/$name.log"
  done
  exit 1
fi
echo "setup: ready in $((SECONDS - STARTED)) s. npm packages and Godot $GODOT_VERSION are in place."
echo "Checks: npm run verify, bash godot/tools/verify.sh --tests-only. See the game: bash godot/tools/play.sh"
