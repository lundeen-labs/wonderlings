# What was taken out of each painting

One picture for each of the 15 maps, written by `python3 scripts/sprites/godot_land_layers.py --note <land>` after somebody has looked at the land and found it right. `test_land_art.gd` reads them:

- **0**: the painting shows here, and must stay as it is.
- **255**: a moving thing was taken out here, and must not come back.
- **128**: water, or the soft edge of a hole. Not checked.

## Inventory

- `canopy.png`
- `canyon.png`
- `desert.png`
- `grove.png`
- `jungle.png`
- `mountains.png`
- `orchard.png`
- `polar.png`
- `reef.png`
- `savanna.png`
- `sky.png`
- `space.png`
- `town.png`
- `waterfall.png`
- `wetlands.png`
- `.gdignore` — keeps these pictures out of the game's imports.
