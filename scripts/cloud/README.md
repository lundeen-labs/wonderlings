# Cloud Computer Setup

Gets a fresh Linux cloud computer ready to build, test and see Wonderlings. Windows keeps `npm install` and Godot from
winget.

## Inventory

- `setup.sh` — Installs npm packages, downloads Godot and runs the game's first import side by side, and does nothing when all three are in place. `--web` adds the web export templates; `--hook` is how `.claude/settings.json` calls it when a cloud session starts.
- `web_templates.py` — Fetches only the two templates the Web export uses out of the 1.28 GB pack, by reading byte ranges of the archive. `setup.sh --web` runs it.

## Good to know

- **Measured 2026-12-27** on a 4-core cloud computer: 12 s from nothing, under 1 s when everything is there, about 5 s more for the web templates.
- **Where it runs by itself:** in a cloud session opened on this repository alone. Threads of a project chat, and sessions with several repositories, don't run a repository's hooks: run `bash scripts/cloud/setup.sh` there.
- **The Godot version** has one home, `GODOT_VERSION` in `godot/tools/find_godot.sh`. Changing it means changing the checksums too: `GODOT_SHA512` in `setup.sh` (from the release's `SHA512-SUMS.txt`) and the ones in `web_templates.py`.
- **Files it writes** outside the repository: `~/.cache/wonderlings-tools` (Godot, logs) and Godot's own template folder.
- **When the network fails** it stops by itself: at once with no network, in about a minute when a server never answers. It says what failed, and the session starts anyway.
- **It never installs** a browser: Playwright's download is blocked on some cloud computers, so say "e2e not run" there.

## Progress Log

### 2026-12-27
- Added `setup.sh` and `web_templates.py`. Before this, each cloud session found and installed Godot by hand.
