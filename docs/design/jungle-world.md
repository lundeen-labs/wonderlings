# The Wonderlings jungle world: art brief

Decided 2026-10-17 with Tyler: the game is a **storybook adventure map** (the Dora the Explorer /
Adapted Mind model). Every activity is a *place* in one jungle, each guide lives *in* its place, and
everything on screen is drawn in one style: the animals' glossy chibi 2.5D cartoon look. 2D only,
frame-animated, no 3D.

## The rule

One world, one style. Nothing is laid over a scene in a different art style (the realistic leaves,
butterflies, vine-lab and carved-number trees were removed for exactly that). If a new element is
needed, it is painted into the scene or drawn with the same style words (`WORLD_STYLE` in
`scripts/sprites/cast.py`).

## The places and their stages

Each place has an empty **stage**: a spot painted for its guide to stand on, which the app reads as a
coordinate (`stages` in `worldmap/journey.ts`).

| Place | Guide | Stage | Map painting | Activity scene |
|---|---|---|---|---|
| Banana Grove | Beaker (monkey) | round wooden platform in a ring of banana trees | lower left | the platform centre stage, banana trees all round |
| Lily Pond | Rhythm (frog) | giant lily pad in the middle of the pond | upper left | the lily pad under the board |
| Tower Cliffs | Atlas (gorilla) | grassy ledge halfway up the sandstone cliffs | upper right | the ledge on the left, open ground for the board |
| Seesaw River | Pixel (chameleon) | mossy rock by the log seesaw | lower right | the seesaw over the river |
| the title | Beaker (monkey) | the Jungle's host (its first place's animal): his face beside the title (2026-12-10; Newton now guides Clean-Up Creek in Rainy Wetlands) | top-left | |

## The pieces

- **Home map**: `public/sprites/jungle/map_landscape.webp` (1664 x 928, tablets and computers) and
  `map_portrait.webp` (928 x 1664, phones). Painted from `WORLD_MAP` by
  `python scripts/sprites/generate.py world landscape|portrait`; chosen: `world_landscape_5`,
  `world_portrait_2`. Each guide stands on its stage with a soft ground shadow and a small banner
  (place name, progress, a padlock when locked). The map fills the whole screen (`mapPlacement`
  scales it so every guide fits between the title and the buttons): around the painting,
  `map_<art>_wide.webp` carries more painted jungle (Qwen-Image-Edit outpainting by
  `scripts/sprites/extend.py`, the original pasted back feathered so nothing moves), and past that
  it mirrors. Nothing is blurred.
- **Living painting**: every painting is animated on the GPU by one WebGL2 shader
  (`game/environment/LivingPainting.tsx`): water ripples and glints, leaves sway, sun rays and
  pollen drift. What moves comes from each painting's motion mask, `mask_<name>.webp` (red water,
  green leaves, the stages cleared), made by `python scripts/sprites/pack.py masks all`. Reduced
  motion and calm mode draw one still frame; without WebGL2 the 4 light frames play instead.
- **Activity scenes**: `grove|pond|cliffs|river_01..04.webp`, a close-up of each place from
  `WORLD_SCENE`; chosen: `scene_number_meadow_1`, `scene_fact_forest_1`, `scene_place_valley_0`,
  `scene_balance_bay_1`. The board has no frame: its pieces sit on the place's stage over a soft glow,
  and the guide stands on the stage beside them. Every other screen plays in the map painting
  (`journey_01..04`).
- **Light**: the 4 sunbeam phases are made in code from one painting (`pack.py world`), so the light
  changes and the composition never does.

## Making a new place

1. Add it to `PLACES` in `cast.py` with an empty stage in its description.
2. Paint candidates (`generate.py world ...` and `generate.py scene <region> --seeds 3`); reject any
   with lettering (the model writes misspelled place names unless told not to).
3. Read the stage and path points off the chosen painting into `journey.ts`.
4. `pack.py world <variant> <painting>`, then look at it on the map and in an activity, wide and phone.
