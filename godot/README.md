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
| `assets/sprites/` | The Jungle's painted maps, every guide's standing picture and the Jungle cast's frames, copied from `public/sprites` by `npm run godot:assets` (`scripts/sprites/godot_import.py`); see `assets/README.md`. |
| `assets/lands/` | The 14 moving land maps, 8 files each (`docs/product/moving-lands.md`). |
| `shaders/` | Moving-land shaders and unified GL Compatibility shaders (`living_environment.gdshader`, `unified_character.gdshader`). |
| `scenes/` | Root `main.tscn` Godot scene. |
| `scripts/world/` | `living_jungle.gd`, `jungle_station.gd`, `jungle_character.gd` — 2.5D layered Jungle Trail & Canopy Glade engine with terrain shaders, lively facial micro-expressions, and round-robin invitations. |
| `scripts/core/` | `skills.gd` (skill graph, regions, locks), `content.gd` (every item family), `mastery.gd` (BKT + item selection, no-repeat), `story.gd` (each place's animal asks, process praise, answer keys, hints) |
| `scripts/rules/` | the level and practice rules (step 3), read from `data/rules.json` and checked by every shared rule case: `rules.gd`, `level_rules.gd`, `warmup_rules.gd`, `check_rules.gd`, `share_rules.gd`, `think_rules.gd`, `miss_rules.gd` |
| `scripts/board/` | the play engine: `board.gd` (rules: tap-to-place, drag-to-snap, send home, drawn == counted), `piece.gd`, `slot.gd`, `art.gd`, and one board per activity |
| `scripts/ui/` | `main.gd` (shell + autoplay driver), `world_map.gd`, `region_card.gd`, `activity_screen.gd` (celebration beat, hints), `place_guide.gd` (the place's own animal and its reactions), `animal_actor.gd` (any animal's idle routine and signature action), `grown_ups.gd` (gated settings), `ui_theme.gd` |
| `data/` | JSON exported from the web app's TypeScript (`npm run godot:data`): `skills.json`, `story.json`, `animals.json`, `rules.json`, `rule_cases.json`, `warmup.json`; plus `sprites.json`, the painted-frame manifest written by `scripts/sprites/godot_import.py` |
| `assets/land_maps/` | chibi land maps copied in by `godot_import.py` once the repaint packs them (none yet) |
| `test/` | GUT 9.7.1 tests: core logic, every board, the activity flow, map locks, web parity, the save migration, AnimalActor, and the living 2.5D world engine |
| `tools/verify.sh` | import + all tests + a windowed autoplay of every region with screenshots |
| `tools/time_jungle.gd` | frame time of both Jungle maps (windowed, vsync off) |
| `tools/land_thumbs.gd` | takes the "All lands" pictures from the moving maps |

## Level and practice rules (step 3, 2026-12-27)

Godot plays by the same rules as the web (`rules/` there, `scripts/rules/` here), from the same numbers:
`data/rules.json` is exported from `rules/constants.ts` and every shared rule case (`data/rule_cases.json`, the
web's `rules/cases.json`) runs through both engines (`test/test_rule_cases.gd`, vitest `rules/cases.test.ts`;
`scripts/godot-rules.test.ts` fails if either runner could skip one).

- **Levels per skill** (K.0 to 5.5, half grades) live in the active profile's `levels` with their peak; up after
  8 first-try right at 85%, down on two different misses in a row or under 60% after 6. A drop is never shown.
- **Warm-up:** a child with no progress first answers six silent questions (`data/warmup.json`), the same
  thank-you after any answer; math's start is saved one notch below where it ended. A child with progress is
  never warmed up: the start comes from the grade picked, else from what they hold.
- **Checks** at 7, 21 and 56 days replace the 14-day half-life; at most one review in any 5 questions, never the
  first; right work that uses a due skill counts as its check. An old save's mastered skill gets its first check
  at the first load (Godot saves held no dates); mastery, Wonderlings and progress are kept.
- **Miss ladder:** miss 1 a nudge, miss 2 a different, similar question worked step by step (`Content.near_twin`,
  `Worked`), then the child's own again; miss 3 the narrowed hint.
- **Thinking:** about 1 practice question in 5 shows the row's "child thinks" line with a step name (K-1 form);
  its answer touches no level, mastery or check.
- Not wired yet: mixing (no look-alike pair has two playable Godot skills), the offers after two different misses,
  CPA stages and practice rounds (ported and case-tested in `scripts/rules/`).

## Data from the web app

`npm run godot:data` (from the repository root) writes `data/skills.json` and `data/story.json`
from the skill graph, content and story copy, and `data/animals.json` from
`docs/product/chibi-spec.json` plus the motion sketch in
`scripts/docs/animation-review/sketch.json`. `scripts/godot-data.test.ts` fails when a committed
file is stale; `test/test_parity.gd` fails when the GDScript skill graph, item families or story
copy drift from the export (TypeScript is authoritative).

`data/activities.json` is the K-5 activity list (`story/activities/` on the web, exported by
`scripts/godot-activities.ts`; drift guard `scripts/godot-activities.test.ts`): `{version: 1, grades,
grade_rank, subjects, boards, standards, activities}`, one activity per place and grade with its animal,
skill, Washington standards, boards, `animal_does` and `child_thinks`. `scripts/world/activities.gd`
(`ActivityData`) reads it; nothing plays from it yet (each land's build step wires its rows).

`animals.json` holds all 67 animals, keyed by id:
`{name, species, land, home, body: {color, belly, accent, shape}, prop: {label, color, shape},
idle_routine: {beats, length_s, every_s: [min, max], steps}, signature: {name, home_prop, beats,
length_s, steps}}`, with one step `{motion, prop, effect}` per beat.

`sprites.json` is `{version: 1, animals: {<id>: {<sequence>: {frames, fps, loop}}}, lands: {<land>:
{map}}}`. Sequence names are the packer's (`idle`, `blink`, `welcome`, `celebrate1..3`,
`demonstrate`, `encourage`, `gesture`, `hint`, `support`, `attention`, `mouth`, `routine`,
`hang`, `routine`, `signature`); frames are `res://assets/sprites/<id>/…` and maps
`res://assets/land_maps/<land>/map.webp`. It is committed with no animals; after the repaint runs on the
PC, pack and run `npm run godot:assets`, then `godot --headless --path godot --import`, and commit the
copies with their `.import` notes.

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
`SaveFile.migrate_legacy_save` reads every readable legacy save (`user://mathlings_save.json`, then
`app_userdata/Mathlings/mathlings_save.json`) and writes them to the new path once, never deleting
an old file. One is copied as it is. Two are merged (`SaveFile.merge_saves`): main's build renamed the
app on 2026-12-08 without moving the save, so a player can hold a nearly empty new-folder save
beside the real one in the old folder. The merge keeps each skill's highest mastery and every
Wonderling earned, and takes settings from the newer file. `test/test_save_migration.gd` checks it
in a throwaway folder.

**Child profiles (save v2, 2026-12-27).** The save holds several children:
`{version: 2, active_profile, device, profiles: [...], extra}`; each profile keeps its own
`mastery`, `earned`, `settings` (the four on/off settings), `grade_picked`, `read_aloud`, `levels`,
`held_lands`, `attempts` and `extra`. A v1 save becomes profile `child-1` with nothing dropped:
skills and Wonderling ids this build does not know stay in the profile and are written back, and any
other top-level key goes into the profile's `extra`. Before the first v2 write the v1 file is copied
beside itself as `wonderlings_save.v1.json` (once, never deleted). A save from a later version is
played but never written over. With two or more children the game opens on "Who is playing?"
(`ui/child_picker.gd`); the grown-ups' area adds a child and switches child. The format lives in
`scripts/core/save_file.gd` (`SaveFile`); `test/test_save_v2.gd` checks it with the real old saves
in `test/fixtures/`.

## Progress Log

### 2026-12-27
- `data/activities.json` and `ActivityData`: the 204 activities of the K-5 list, the same list the web reads (step 1 of the K-5 build). GUT 91.

### 2026-12-26
- All 14 lands move in the game: the Jungle trail map under its stations, and the other 13 behind an "All lands" button, each with its animals on their stages. Those 13 have no activities here yet. The Web pack grows from 36 MB to 51 MB. Not timed on a tablet or phone.

### 2026-12-10
- Upgraded `godot/` into a unified 2.5D engine (`shaders/`, `scripts/world/`, `assets/`) combining painted Jungle Trail & Canopy Glade habitats, animated prop-free sprites, terrain-tinted rim/bounce shaders, foreground foliage occlusion, pollen particles, default-live motion (`Game.play_motion = true`), and full `test_parity.gd` / `test_living_world.gd` coverage.

## Verify

```bash
bash tools/verify.sh            # tests (must pass) + screenshots into builds/shots
```

## Export

`export_presets.cfg` has **Windows Desktop** (`builds/windows/Wonderlings.exe`, single file)
and **Web** (`builds/web/`, single-threaded, installable PWA). With the 4.7.2 export
templates installed (both presets include `data/*.json`, which the game reads at runtime):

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
