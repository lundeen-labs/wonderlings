# Godot Verification Tools

Scripts that check the Godot 4.7 build and show what it looks like. They are made for Git Bash on Windows and
for Linux, also without a screen once `scripts/cloud/setup.sh` has run. `verify.sh` and `play.sh` in their 2026-12-27 form
were run on Linux only.

## Inventory

- `verify.sh` — The whole check: import, `check_scripts.gd`, the GUT tests, then `play.sh`. `--tests-only` stops before `play.sh`; a folder name says where the pictures go.
- `check_scripts.gd`, `check_scripts.gd.uid` — Compiles every script under `scripts/`, `test/` and `tools/`. The import and the tests can both pass while a script doesn't compile.
- `play.sh` — Plays every place and opens every land, saves pictures, and fails when something is wrong. See below.
- `play_places.gd`, `play_places.gd.uid`, `play_places.tscn` — What `play.sh` runs inside the game.
- `finger.gd`, `finger.gd.uid` — How a finger plays each board: one piece dragged, the others tapped. A new kind of board gets its moves here.
- `find_godot.sh` — Finds Godot for the scripts above (`$GODOT`, the cloud copy, winget, the PATH) and holds the version number.

## See the game

```bash
bash godot/tools/play.sh                                      # every place and land; pictures in godot/builds/shots
bash godot/tools/play.sh --only reef --size 844x390 --movie   # one place or land, phone size, with a film
bash godot/tools/play.sh --only fact_forest --item leap       # the questions whose id holds this, instead of a middle one
bash godot/tools/play.sh --only reef --tap                    # every animal of a land tapped twice, then calm mode
bash godot/tools/play.sh --out /tmp/after                     # another folder, to compare before and after
```

Start with `overview_1.png`: every picture, small, with its name. For each place it plays a middle question of every kind
of activity twice, once right and once wrong. Every piece, key and Done is dragged or touched through the window, as a finger
would; the number line's marker is dragged once and called once by touching the vine. It exits 1 when a piece doesn't move, a right answer isn't accepted, a wrong one is, a button is off the screen, or
a script reports an error.

What it can't tell you: whether something is missing from the picture (pieces that aren't drawn still work), whether a placed piece goes
back when it is tapped (`test_boards.gd` covers that), how fast a real tablet is (a cloud computer draws without a graphics card), or whether a picture
is beautiful. Look at them.

## Progress Log

### 2026-12-27
- Added `play.sh`, `play_places.gd`, `finger.gd`, `check_scripts.gd` and `find_godot.sh`; `verify.sh` now uses them. Measured on a 4-core cloud computer: 38 pictures of all 7 kinds of activity in 21 s, where the old autoplay took 34 s for 20 pictures of 4 kinds and placed the pieces by calling the board.

### 2026-12-10
- Added `godot/tools/README.md`.
