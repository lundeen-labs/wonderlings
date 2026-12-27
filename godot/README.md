# Wonderlings — Godot 4.7 build

The K-2 math game rebuilt as a Godot 4.7 game (GDScript, Compatibility renderer, so the
same project exports to Windows, macOS, Linux, Android, iOS and the web). It plays the
same seven activity types, uses the same skill graph and the same BKT mastery model as the
web app in the parent folder.

## Play

```bash
# from this folder
"$LOCALAPPDATA/Microsoft/WinGet/Packages/GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe/Godot_v4.7.2-stable_win64.exe" --path .
```

Or open `project.godot` in the Godot 4.7 editor and press Play. Godot 4.7.2 is installed
with `winget install GodotEngine.GodotEngine`.

## What is in it

| Folder | What |
|---|---|
| `.gitignore`, `icon.svg`, `icon.svg.import` | Godot project ignores and launcher icon (`project.godot`, `export_presets.cfg`). |
| `assets/` | Shared painted environments and prop-free animated Jungle cast sprites (`npm run godot:assets`). |
| `shaders/` | Unified GL Compatibility shaders (`living_environment.gdshader`, `unified_character.gdshader`). |
| `scenes/` | Root `main.tscn` Godot scene. |
| `scripts/world/` | `living_jungle.gd`, `jungle_station.gd`, `jungle_character.gd` — 2.5D layered Jungle Trail & Canopy Glade engine with terrain shaders, lively facial micro-expressions, and round-robin invitations. |
| `scripts/core/` | `skills.gd` (skill graph, regions, locks), `content.gd` (every item family), `mastery.gd` (BKT + item selection, no-repeat), `story.gd` (each place's animal asks, process praise, answer keys, hints) |
| `scripts/board/` | the play engine: `board.gd` (rules: tap-to-place, drag-to-snap, send home, drawn == counted), `piece.gd`, `slot.gd`, `art.gd`, and one board per activity |
| `scripts/ui/` | `main.gd` (shell + autoplay driver), `world_map.gd`, `region_card.gd`, `activity_screen.gd` (celebration beat, hints), `place_guide.gd` (the place's own animal and its reactions), `animal_actor.gd` (any animal's idle routine and signature action), `grown_ups.gd` (gated settings), `ui_theme.gd` |
| `data/` | JSON exported from the web app's TypeScript (`npm run godot:data`): `skills.json`, `story.json`, `animals.json`; plus `sprites.json`, the painted-frame manifest written by `scripts/sprites/godot_import.py` |
| `assets/` | painted frames and land maps copied in by `godot_import.py` (`assets/animals/` and `assets/lands/` are git-ignored; the living-world `assets/sprites/` are tracked; see `assets/README.md`) |
| `test/` | GUT 9.7.1 tests: core logic, every board, the activity flow, map locks, web parity, the save migration, AnimalActor, and the living 2.5D world engine |
| `tools/` | `verify.sh` (import, compile check, all tests, then every place played with pictures) and `play.sh` (only the playing and pictures); see `tools/README.md` |

## Data from the web app

`npm run godot:data` (from the repository root) writes `data/skills.json` and `data/story.json`
from the skill graph, content and story copy, and `data/animals.json` from
`docs/product/chibi-spec.json` plus the motion sketch in
`scripts/docs/animation-review/sketch.json`. `scripts/godot-data.test.ts` fails when a committed
file is stale; `test/test_parity.gd` fails when the GDScript skill graph, item families or story
copy drift from the export (TypeScript is authoritative).

`animals.json` holds all 67 animals, keyed by id:
`{name, species, land, home, body: {color, belly, accent, shape}, prop: {label, color, shape},
idle_routine: {beats, length_s, every_s: [min, max], steps}, signature: {name, home_prop, beats,
length_s, steps}}`, with one step `{motion, prop, effect}` per beat.

`sprites.json` is `{version: 1, animals: {<id>: {<sequence>: {frames, fps, loop}}}, lands: {<land>:
{map}}}`. Sequence names are the packer's (`idle`, `blink`, `welcome`, `celebrate1..3`,
`demonstrate`, `encourage`, `gesture`, `hint`, `support`, `attention`, `mouth`, `routine`,
`signature`). It is committed with no animals; after the repaint runs on the PC, pack and run
`python scripts/sprites/godot_import.py`, then `godot --headless --path godot --import`.

## Animals: idle routine and signature action (MA1-T66)

`AnimalActor` (`scripts/ui/animal_actor.gd`) plays one animal:

- **Painted frames** when `sprites.json` lists the animal: an `AnimatedSprite2D` whose
  `SpriteFrames` are built at runtime; `idle` loops, `routine` and `signature` play once, stretched
  over the routine's `length_s`. Frames that fail to load leave the animal as a stand-in.
- **A chibi stand-in** otherwise, drawn in code in its body colours (head, body by `shape`, belly,
  eyes, cheeks, outline) with its prop, playing the motion sketch: each beat's motion (25 motions:
  bounce, hop, jump, squash, stretch, tilt, lean, spin, wiggle, nod, shake_head, sway, crouch, peek,
  shrink, flip, dash, wobble, puff, sleepy, freeze, idle), prop action (hold, appear, drop, hide,
  orbit, toss_up, catch, juggle) and effect (sparkles, notes, hearts, exclaim, question, ripple,
  splash, puff_cloud, zzz), the routine's length split evenly across its beats, with Tweens.
- The idle routine plays by itself every random `every_s` seconds while idle; `play_signature()`
  plays the signature (a tap on the animal does too). Signals: `routine_started/finished`,
  `signature_started/finished`, `beat_changed(index, text)`.
- Reduced motion / calm mode (`Game.motion_allowed()`): nothing moves and painted frames hold
  still, but the beats keep their timing and `beat_changed` still fires.

In the activity screen, `PlaceGuide` hosts an `AnimalActor` for the place's animal and hands it
its own figure (`set_stand_in_drawer`), so the mood faces (watch, munch, shrug, think, cheer) stay
and the routine's motion carries them. The routine runs only while the mood is idle; the
celebration beat plays the signature.

## Saves and the Wonderlings rename

Saves stay on the device in `user://wonderlings_save.json`. Godot names `user://` after
`config/name`, so renaming the project from Mathlings moved the folder
(`app_userdata/Mathlings/` to `app_userdata/Wonderlings/`). On load, if the new save is missing,
`Game.migrate_legacy_save` copies the first readable legacy save (`user://mathlings_save.json`,
then `app_userdata/Mathlings/mathlings_save.json`) to the new path, once, and never deletes the old
file. `test/test_save_migration.gd` checks it in a throwaway folder.

## Progress Log

### 2026-12-27
- `tools/verify.sh` compiles every script and plays every place with real touches; `tools/*` stays out of both exports. A cloud computer gets Godot from `scripts/cloud/setup.sh`, and the web templates with `--web`.

### 2026-12-10
- Upgraded `godot/` into a unified 2.5D engine (`shaders/`, `scripts/world/`, `assets/`) combining painted Jungle Trail & Canopy Glade habitats, animated prop-free sprites, terrain-tinted rim/bounce shaders, foreground foliage occlusion, pollen particles, default-live motion (`Game.play_motion = true`), and full `test_parity.gd` / `test_living_world.gd` coverage.

## Verify

```bash
bash tools/verify.sh               # everything: compile check, tests, then every place played, pictures in builds/shots
bash tools/verify.sh --tests-only  # without the playing (20 s)
bash tools/play.sh --only reef     # see one place or land
```

## Export

`export_presets.cfg` has **Windows Desktop** (`builds/windows/Wonderlings.exe`, single file)
and **Web** (`builds/web/`, single-threaded, installable PWA). With the 4.7.2 export
templates installed (both presets include `data/*.json`, which the game reads at runtime):

On a Linux cloud computer, `bash scripts/cloud/setup.sh --web` (from the repository root) fetches the Web templates alone.

```bash
godot --headless --path . --export-release "Windows Desktop" builds/windows/Wonderlings.exe
godot --headless --path . --export-release "Web" builds/web/index.html
```

## Accessibility notes

- Every piece and control is a focusable Control: Tab to a piece, Enter/Space places it in
  the next open spot (or sends it home), arrows move the frog along the number line.
- Screen readers work in the **desktop** builds through Godot's AccessKit support. Godot's
  web export has no screen-reader support yet, so the browser version of Wonderlings for
  screen-reader users remains the web app in the parent folder.
- Reduce motion and calm mode are in Grown-ups; the OS "reduce motion" setting is also
  honoured (Windows/macOS, and `prefers-reduced-motion` on the web).
- Saves stay on the device (`user://wonderlings_save.json`, migrated from the old Mathlings save);
  no accounts, no network.
