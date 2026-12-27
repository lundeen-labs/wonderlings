# Moving lands in the Godot game

The 14 land maps Tyler approved on 2026-12-26, moving inside the Godot 4.7.2 build.

## What was added

| Where | What |
|---|---|
| `godot/shaders/land.gdshader`, `land_pieces.gdshader` | One pair of shaders for every land |
| `godot/scripts/world/land_motion.gd` | `LandMotion`: draws one moving land |
| `godot/scripts/world/map_fit.gd`, `patch_picture.gd` | `MapFit`: fits a map, its animals and the buttons on any screen. `PatchPicture`: draws only the parts of a picture that can be seen |
| `godot/assets/lands/<id>/` | 7 files a land, plus `thumb.webp` for its button |
| `godot/data/lands.json` | Places, guides, hello words and stages, exported from `story/lands.ts` and `world/land-maps.json` |
| `godot/scripts/world/lands.gd`, `land_scene.gd`, `godot/scripts/ui/lands_page.gd` | The lands data, one land's screen, and the "All lands" page |
| `godot/assets/sprites/<animal>/` | One standing picture for each of the 57 guides outside the Jungle, copied from `public/sprites/`, and `shut_01.webp`, the same picture with its eyes shut |
| `godot/scripts/world/animal_moves.gd` | `AnimalMoves`: the hop, lean and swell of each move, worked out in code every frame |

## What shows today

- **Wonderlings Jungle:** both maps move under their stations: the trail (`assets/lands/jungle/`) and the treetops (`assets/lands/canopy/`: river, waterfall and mist, leaves and orchids, vines, sun rays, butterflies). The canopy is the Jungle's second map, so it is not in `lands.json` or on the "All lands" page.
- **The other 13 lands:** each opens from "All lands" with its animals on their stages. A tap makes the animal hop and say hello on a card beside it. They have no activities in Godot yet.
- **Every animal is one picture.** The painted move, blink and mouth frames change an animal's colours and sometimes its body, so none are played, the Jungle's included. The Jungle's painted frames stay in `godot/assets/sprites/` until the animals are painted again.

## What may move

The painting comes first. Anything drawn by code beside it looks stuck on, so a thing moves in a land only when it is one of these:

- **The painting's own pixels.** Water and falls slide along their stream as painted, two copies melting into each other (`stream` in `land.gdshader`), so every ripple, splash and reflection is the painter's. Leaves, flags and smoke bend. No spot of water slides further than the water it is in, so stems, buds, pads and rocks stay whole. Rivers and streams run at about 12 map pixels a second and ponds at 10 at the most, slower beside a bank (`slide`, `POND` and `PACE` in `godot_land_water.py`); falls run at 40. Soft light comes and goes on the painted ripples (`glitter`), never in bands. `test_land_art.gd` fails when a land's water gets too slow to see.
- **A cut-out of a painting**: stars, petals, leaves, bees, butterflies, books, the mill's sails, one bubble and one sparkle.
- **Soft light, mist, rain, snow or specks** with no outline.

**Tinker Canyon's gears** are seen from the side and half hidden by each other, by grass and by dust, so a flat cut-out would tear as it turns. `godot_land_gears.py` measures the eight painted gears, and `land_gears.gdshader` turns those shapes with their thickness. The colour and light on the metal, the hubs, and the grass, dust and rock in front of them are the painting's own pixels and stay where they were painted. Only the teeth and spokes are worked out by the shader, so look at them beside the painting after any change.

Taken out on 2026-12-27 because they were drawn: flat gears in the canyon (see below), foam clouds, drop icons, dragonflies and ladybugs (painted butterflies fly instead), water striders, snowflake icons, page cards, the lantern's second flame, the white line along every bank. `test_land_art.gd` fails on a moving picture with a name nobody has looked at.

To check a land, put every piece beside the painting at the start, middle and end of its run and ask four things: is it in the painting's style, is its edge clean, does it cover anything it should be behind, and is the painting behind it whole? The list for all 15 maps is in the project files, `land-motion/in-game/after-fourth-review/piece-list.md`.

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

Ids: canopy (the Jungle's treetops), waterfall, reef, desert, wetlands, jungle, savanna, polar, orchard, mountains, sky, space, town, grove, canyon.

## Import settings that matter

- `mask.png`, `wave1.png`, `wave2.png`, `sway.png` and `atlas.webp` stay **Lossless**, mipmaps off. The PNGs hold numbers, so a lossy import makes the water crawl.
- `plate.webp`, `thumb.webp` and the 57 guides' frames import as Lossy 0.92. Lossless made the Web pack 132 MB; this makes it 51 MB (it was 36 MB before the lands).

## Refreshing

- Changed a place, guide or stage: `npm run godot:data`, then `npm run godot:assets`.
- Repainted an animal: `npm run godot:assets`, then `python3 scripts/sprites/godot_blinks.py <animal>`, then `python3 scripts/sprites/godot_edges.py` (Albert and Sal, whose frame cuts them off), and look at the result.
- A mark left behind a moving piece, or a piece that was cut wrong: add or change its row in `LANDS` in `scripts/sprites/godot_land_pieces.py`, run it for that land, and look at the land running.
- A small moving picture that looks drawn, or a light that washes the painting out: a row in `LANDS` in `scripts/sprites/godot_land_bits.py`.
- Water that drags something along or moves where it should not: a row in `LANDS` in `scripts/sprites/godot_land_water.py` (`dry`, `calm`, or the colours that are no water's).
- Anything else that looks wrong in motion (a plant that tears, a cloud with a hole or a hard edge, a blur in the painting): a row in `LANDS` in `scripts/sprites/godot_land_layers.py`. Fix the method there, run it for every land, then compare each land with `public/sprites/lands/<id>/map.webp` at full size, at several moments.
- When a land looks right, run `python3 scripts/sprites/godot_land_layers.py --note <id>`: `godot/test/test_land_art.gd` then fails if anything that was taken out comes back or the painting gets smudged.
- The four scripts run in this order, from a land's first files (`git show 949639c:godot/assets/lands/<id>/...` for `plate.webp`, `atlas.webp`, `land.json`, `mask.png`, `sway.png`, `wave1.png` and `wave2.png`): `godot_land_pieces.py` (only the lands in its list), `godot_land_bits.py`, `godot_land_layers.py`, `godot_land_water.py` (only the lands in its list). Do `grove` first: the butterflies are cut there.
- Changed a land's files: run `godot/tools/land_thumbs.gd` (the command is at the top of the file).
- Then `godot --headless --path godot --import`, and commit the `.import` files.

A repainted map needs new flow and sway data. The tools that make it are not in this repository: they are in the Wonderlings project files, `land-motion/source/` (`lands_canopy.py` makes the treetops).

## Joining with other branches

This branch is `claude/moving-lands-ye3pmu`, commits on `main` 39bc31c. A trial join with `claude/cool-mayer-anbxg7` (903685b) stops at the same 47 files as joining `main` with it, and none are new. So join `main` first, then this branch, and expect these:

- `godot/scripts/ui/world_map.gd`: keep the `lands_requested` signal and the "All lands" button in `_build_bottom_bar`.
- `godot/README.md`: keep both rows and both log entries.
- `.gitignore`: that branch ignores `godot/assets/lands/`. Remove that line, or a changed land file is silently left out of a commit. Its `scripts/sprites/godot_import.py` writes `map.webp` into the same folders, which clashes with nothing here.
- `scripts/sync-godot-assets.mjs` and `scripts/sprites/godot_import.py` both copy animal frames. This branch reads `godot/assets/sprites/<animal>/`, the other `godot/assets/animals/<id>/`. Keep one.

**Joined (2026-12-27, branch `claude/wonderlings-integration`):** the `godot/assets/lands/` ignore line is gone. `scripts/sync-godot-assets.mjs` is gone too: `npm run godot:assets` now runs `scripts/sprites/godot_import.py`, which copies what this branch copied (the Jungle maps, the Jungle cast's frames, every `lands.json` guide's `idle_01.webp`) into `godot/assets/sprites/`, and also the chibi-packed frames there (listed in `godot/data/sprites.json` for `AnimalActor`) and the chibi land maps into `godot/assets/land_maps/`, never into `godot/assets/lands/`. It never deletes a file. Clean-Up Creek (Newton) joined the Rainy Wetlands at (900, 700); Butterfly Meadow (Journey) and Parrot Perch (Echo) joined the Jungle's `lands.json` entry as charted places, with standing pictures copied and no shut eyes yet. `world/graph.ts` still marks Starlit Space as Math: the K-5 plan makes it Science once its math has moved.

## Speed

Middle frame of 60, 1280 x 800, on a cloud computer with no graphics card, middle of three runs each, taken in turn on 2026-12-27 (`godot/tools/time_jungle.gd`):

| Map | `main` (still lands) | First version of the moving maps | Now |
|---|---|---|---|
| Jungle trail | 22.9 ms | 47.3 ms | 25.7 ms |
| Jungle treetops | 23.4 ms | 24.0 ms (not moving yet) | 20.5 ms |

What cost the time, and what changed:

- `land.gdshader` did its water, ring and waterfall sums for every pixel, dry land too. It now skips them where they do nothing. (The water was rewritten later the same day, see "What may move".)
- The wide painting was drawn in full under the moving map that hides it. Only its border is drawn now.
- The foreground picture was blended over the whole screen for leaves that fill 0.2% of it. Only those patches are drawn now (`LivingJungle.ZONES`, `front`; a test checks that no painted pixel is left out).

## Known gaps

- Speed has not been timed on a tablet or phone (see Speed above for a computer with no graphics card).
- The finished Web and Windows builds were not made. An exported Web pack runs in the desktop engine and shows all 14 lands.
- Starlit Space still says Math, because `world/graph.ts` does. Tyler picked Science for it on 2026-12-26; change it there and run `npm run godot:data`.
- `LandScene.NUDGE` moves 22 animals off railings, posts, steps, water and edges onto something solid; each row says why. `godot/test/data/solid_ground.json` outlines the ground at all 57 places, and a test fails when an animal or its shadow leaves it. The web app still has them where they were.
- Kept still on purpose: the clouds of Sky Isles, Rainy Wetlands and the Apple Orchard. The moving copies carried a patch of sky, crossed a tree or ran into an island. The three far gears in the canyon's dust stand still too.
- The painted splash halfway down Word Waterfall's left middle fall slides a little and fades back; only seen zoomed in.
- The rainbow of Word Waterfall, and the water under it, stand still: water sliding there would smear the colours.
- Moss the turtle and Shelly the hermit crab do not blink (see `scripts/sprites/README.md`).
