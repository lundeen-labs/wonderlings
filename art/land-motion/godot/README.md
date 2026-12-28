# Moving lands for Godot 4

All 14 land maps, moving. The review page and these files use the same shader text and the same numbers.

**Tested in Godot 4.7.2**, the version the game pins, on a cloud computer with software drawing (no graphics card):

- All 14 lands load with no script or shader error, and match the review page's frames at two moments each (mean difference under 2 of 255; the wrong moment gives 7 or more).
- They play live, hold still with `still`, rest completely with every loop off, and don't jump when the clock restarts.
- In a copy of the game: the 42 existing tests still pass, the jungle runs behind its animals, and the exported pack loads it.

Not tested: speed on a tablet or phone, and the finished web and Windows builds.

## What to copy

| From here | To, in the game's `godot/` folder |
|---|---|
| `land.gdshader`, `land_pieces.gdshader` | `shaders/` |
| `land_motion.gd` | `scripts/world/` |
| `../lands/<id>/` (7 files each, about 10 MB for all 14) | `assets/lands/<id>/` |

Ids: waterfall, reef, desert, wetlands, jungle, savanna, polar, orchard, mountains, sky, space, town, grove, canyon.

## Import settings that matter

- Keep every PNG and `atlas.webp` **Lossless**, mipmaps off. The PNGs hold numbers, not pictures, so a lossy import makes the water crawl.
- `plate.webp` may use any setting.
- `land.json` goes into the export by itself (checked with the game's Web preset).

## Use

```gdscript
var land := LandMotion.new()
add_child(land)
land.size = Vector2(1664, 928)      # any size with the same shape
land.load_land("reef")
land.still = not Game.motion_allowed()
land.set_loop("bubbles", false)     # optional: one motion off
```

Put the animals and buttons above it. It ignores taps.

## Known limits

- **Jungle:** only the trail map moves. The canopy map has no motion yet. The game shows the jungle on a wider picture (2816 x 1216) with the map in the middle, so place LandMotion over the inner 1664 x 928 at (576, 144), under the stations, and set `land.edge_fade = 40.0` to hide the join (see `jungle-in-game.png`). `living_jungle.gd` has its own water and tap ripples, and these files don't replace the tap ripples.
- **Cost:** the largest land draws 224 small pieces a frame from one sheet. The sums take 1 to 2 ms a frame on the cloud computer. It hasn't been timed on a tablet.
- Water needs a flow direction. A new map needs its own data, made with `../source/`.

## Files in a land

- `plate.webp`: the painting with the moving things taken out
- `mask.png`: R still or running water, G falling water, B distance to the bank
- `wave1.png`, `wave2.png`: the flow of the water, plus where light glows and what pieces hide behind
- `sway.png`: which way and how far plants, flags and floating things move
- `atlas.webp`, `land.json`: the small moving pieces and every timing
