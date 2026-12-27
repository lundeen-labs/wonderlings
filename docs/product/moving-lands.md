# Moving lands in the Godot game

The 14 land maps Tyler approved on 2026-12-26, moving inside the Godot 4.7.2 build.

## What was added

| Where | What |
|---|---|
| `godot/shaders/land.gdshader`, `land_pieces.gdshader` | One pair of shaders for every land |
| `godot/scripts/world/land_motion.gd` | `LandMotion`: draws one moving land |
| `godot/assets/lands/<id>/` | 7 files a land, plus `thumb.webp` for its button |
| `godot/data/lands.json` | Places, guides, hello words and stages, exported from `story/lands.ts` and `world/land-maps.json` |
| `godot/scripts/world/lands.gd`, `land_scene.gd`, `godot/scripts/ui/lands_page.gd` | The lands data, one land's screen, and the "All lands" page |
| `godot/assets/sprites/<animal>/` | 21 frames for each of the 57 guides outside the Jungle, copied from `public/sprites/` |

## What shows today

- **Wonderlings Jungle:** the trail map moves under its four playable stations. The canopy map has no motion data, so it keeps `living_environment.gdshader`.
- **The other 13 lands:** each opens from "All lands" with its animals on their stages. A tap makes the animal wave and say hello. They have no activities in Godot yet.

## Hooking a land up

A land's screen, ready made:

```gdscript
var scene := LandScene.new().setup("reef")
scene.place_pressed.connect(func(place_id: String): start_activity(place_id))
add_child(scene)
```

Only the moving map, under a scene of your own:

```gdscript
var land := LandMotion.new()
add_child(land)
land.size = Vector2(1664, 928)      # any size with the same shape
land.load_land("reef")
land.still = not Game.motion_allowed()  # set it again whenever that changes
land.tap(Vector2(800, 400))         # a ring, in map pixels
```

It ignores taps, so put the animals and buttons above it. Over a wider painting, set `edge_fade` to 40 to hide the join, as `living_jungle.gd` does.

Ids: waterfall, reef, desert, wetlands, jungle, savanna, polar, orchard, mountains, sky, space, town, grove, canyon.

## Import settings that matter

- `mask.png`, `wave1.png`, `wave2.png`, `sway.png` and `atlas.webp` stay **Lossless**, mipmaps off. The PNGs hold numbers, so a lossy import makes the water crawl.
- `plate.webp`, `thumb.webp` and the 57 guides' frames import as Lossy 0.92. Lossless made the Web pack 132 MB; this makes it 65 MB (it was 36 MB).

## Refreshing

- Changed a place, guide or stage: `npm run godot:data`, then `npm run godot:assets`.
- Repainted an animal: `npm run godot:assets`.
- Changed a plate: `python3 scripts/sprites/godot_land_thumbs.py`.
- Then `godot --headless --path godot --import`, and commit the `.import` files.

A repainted map needs new flow and sway data. The tools that make it are not in this repository.

## Joining with other branches

This branch is `claude/moving-lands-ye3pmu`, one commit on `main` 39bc31c. A trial join with `claude/cool-mayer-anbxg7` (903685b) stops at the same 47 files as joining `main` with it, and none are new. So join `main` first, then this branch, and expect these:

- `godot/scripts/ui/world_map.gd`: keep the `lands_requested` signal and the "All lands" button in `_build_bottom_bar`.
- `godot/README.md`: keep both rows and both log entries.
- `.gitignore`: that branch ignores `godot/assets/lands/`. Remove that line, or a changed land file is silently left out of a commit. Its `scripts/sprites/godot_import.py` writes `map.webp` into the same folders, which clashes with nothing here.
- `scripts/sync-godot-assets.mjs` and `scripts/sprites/godot_import.py` both copy animal frames. This branch reads `godot/assets/sprites/<animal>/`, the other `godot/assets/animals/<id>/`. Keep one.

## Known gaps

- Speed has not been timed on a tablet or phone. On a cloud computer with no graphics card, the Jungle map went from about 18 ms to about 39 ms a frame.
- The finished Web and Windows builds were not made. An exported Web pack runs in the desktop engine and shows all 14 lands.
- On a 4:3 screen the Jungle map still cuts off Pixel at the right edge, as it did before this change. The other lands fit.
- Starlit Space still says Math, because `world/graph.ts` does. Tyler picked Science for it on 2026-12-26; change it there and run `npm run godot:data`.
- `LandScene.NUDGE` moves the raccoon in Storybook Town 66 px left, off a painted lamp post. The web app still has it on the post.
