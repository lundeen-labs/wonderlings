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
| `assets/lands/` | The 14 moving land maps, 8 files each (`docs/product/moving-lands.md`). |
| `shaders/` | Moving-land shaders and unified GL Compatibility shaders (`living_environment.gdshader`, `unified_character.gdshader`). |
| `data/` | `skills.json` and `story.json` exported from TypeScript via `scripts/export-godot-data.ts`. |
| `scenes/` | Root `main.tscn` Godot scene. |
| `scripts/world/` | `living_jungle.gd`, `jungle_station.gd`, `jungle_character.gd` — 2.5D layered Jungle Trail & Canopy Glade engine with terrain shaders, lively facial micro-expressions, and round-robin invitations. |
| `scripts/core/` | `skills.gd` (skill graph, regions, locks), `content.gd` (every item family), `mastery.gd` (BKT + item selection, no-repeat), `story.gd` (Pip's asks, process praise, answer keys, hints) |
| `scripts/board/` | the play engine: `board.gd` (rules: tap-to-place, drag-to-snap, send home, drawn == counted), `piece.gd`, `slot.gd`, `art.gd`, and one board per activity |
| `scripts/ui/` | `main.gd` (shell + autoplay driver), `world_map.gd`, `region_card.gd`, `activity_screen.gd` (celebration beat, hints), `pip.gd` (the companion), `grown_ups.gd` (gated settings), `ui_theme.gd` |
| `test/` | GUT 9.7.1 tests: core logic, every board, the activity flow, map locks, and living 2.5D world engine |
| `tools/verify.sh` | import + all tests + a windowed autoplay of every region with screenshots |
| `tools/time_jungle.gd` | frame time of both Jungle maps (windowed, vsync off) |
| `tools/land_thumbs.gd` | takes the "All lands" pictures from the moving maps |

## Progress Log

### 2026-12-29
- Regenerated `data/story.json` via `npm run godot:data` (clearing cross-place palm-date leaks and keeping `number_meadow` banana copy aligned), wired `assets/sprites/jungle/river_stage_base.webp` into `scripts/ui/activity_screen.gd` for `balance_bay`, and dropped unwired Godot mirror copies of `frame-scales.json` and `prop_river_log.webp` until Godot's board-parity pass.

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
templates installed:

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
- Saves stay on the device (`user://mathlings_save.json`); no accounts, no network.
