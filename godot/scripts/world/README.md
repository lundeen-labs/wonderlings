# Godot Living 2.5D World & Character Rigs

2.5D layered Jungle world renderer, stage stations, autonomous per-animal AI loops, and shader-integrated animated characters.

## Inventory

- `animal_ai.gd`, `animal_ai.gd.uid` — Per-animal autonomous personality scheduler (`PROFILES`) driving independent non-repeating sprite actions (`demonstrate`, `gesture`, `hint`, `welcome`, `attention`, `encourage`, `celebrate1`) and player acknowledgements.
- `living_jungle.gd`, `living_jungle.gd.uid` — Multi-layer 2.5D Jungle engine switching cleanly between **Jungle Trail** (`number_meadow`, `fact_forest`, `place_valley`, `balance_bay`) and **Canopy & Glade** (`jaguar_rocks`, `toucan_treetops`, `hammock_hollow`) with calm GPU shaders, stationary foreground rims, subtle sparse pollen motes, and interactive shimmer ripples.
- `jungle_station.gd`, `jungle_station.gd.uid` — Interactive station button holding a translucent edge-safe `MATH` topic pill, animated `JungleCharacter`, lock explanation pill, and focus/hover wave triggers.
- `jungle_character.gd`, `jungle_character.gd.uid` — Cached WebP sprite frame player (`idle`, `blink`, lively `mouth_B/E`, states) grounded solidly at neutral transforms (`0,0`, no wobble), grounded contact shadow, `AnimalAI`, and terrain-tinted shader material.
- `land_motion.gd`, `land_motion.gd.uid` — `LandMotion`: draws one moving land from `assets/lands/<id>/` (`load_land(id)`, `still`, `edge_fade`, `set_loop`, `tap`).
- `land_scene.gd`, `land_scene.gd.uid` — `LandScene`: a land outside the Jungle, its moving map with each place's animal on its stage, a hello on tap, and arrows to the next land.
- `map_fit.gd`, `map_fit.gd.uid` — `MapFit.place`: where a painted map goes on a screen so every animal, its card and the buttons fit.
- `patch_picture.gd`, `patch_picture.gd.uid` — `PatchPicture`: a stretched picture that draws only the patches you name.
- `lands.gd`, `lands.gd.uid` — `Lands`: the 14 lands' names, places, guides and stages from `data/lands.json`.

## Progress Log

### 2026-12-27
- Both Jungle maps move, draw faster and fit every screen shape: `map_fit.gd` (`MapFit`, shared with `LandScene`) places the map, `patch_picture.gd` (`PatchPicture`) draws only what can be seen, and cards and lock notes stand in front of the foreground leaves (`JungleStation.lift_labels`). Zen's stage moved to (1226, 737), so Zen's back no longer shows under the hammock; `worldmap/journey.ts` keeps (1212, 752).

### 2026-12-26
- Added `LandMotion`, `LandScene` and `Lands`, and put the moving Jungle map under the trail stations in `living_jungle.gd` (the canopy followed on 2026-12-27). `JungleStation.subject` replaces the fixed "MATH" tag.
- See `docs/product/moving-lands.md` for hooking a land up.

### 2026-12-25
- Lowered `_lock_pill` in `jungle_station.gd` (`size.y * 0.80 -> 0.98`) so `"After Banana Grove"` / `"After Lily Pond"` pills sit neatly below character feet without overlapping Atlas or Pixel.
- Upgraded `living_jungle.gd` to mirror Web's deterministic jittered intermittent breeze and damped tap-gust impulses (`_tap_gust`, capped at `0.65`, decaying smoothly to `0.0`) verified in `test_living_world.gd`.
- Replaced continuous sine wind modulation in `living_jungle.gd` with an intermittent `17.6 s` raised-cosine breeze bell curve (resting at `0.0` ~75% of the cycle and peaking softly at `0.45`) verified by `test_living_world.gd`.
- Updated `hammock_hollow` anchor in `living_jungle.gd` (`Vector2(1212, 752)`) to seat the new lounging `zen` sprite inside the rebuilt braided hammock foreground rim (`fg_map_canopy_wide.webp`) in sync with Web.

### 2026-12-22
- Lowered `place_valley` (Atlas) stage anchor in `living_jungle.gd` (`y: 272 -> 294`) and restricted `_lively_mouth` in `jungle_character.gd` to calm idle smiles (`B`/`E` only) matching Web parity.

### 2026-12-10
- Reduced pollen/sparkle motes in `living_jungle.gd` (`amount = 5`, `alpha = 0.16`, slow horizontal breeze drift) and modulated `_wind_gust` smoothly in `step_motion` while keeping `_foreground.position.x` and characters stationary.
- Added `animal_ai.gd` for independent per-animal autonomous loops, eliminated continuous bobbing/tilting/sway transforms to prevent motion sickness, and enabled `demonstrate` sprite sequences in `jungle_character.gd`.
- Built `living_jungle.gd`, `jungle_station.gd`, and `jungle_character.gd` with safe map-state guards keeping `palette` and `zen` 100% branch-free while animating continuously.
