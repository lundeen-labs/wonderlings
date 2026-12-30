# ComfyUI 2D Sprite Pipeline

Active local ComfyUI character animation, world map extension, extended gesture library, alignment, and WebP packing pipeline outputting shippable frames to `public/sprites/`.

## Inventory

- **Specs & Prompts**: `cast.py` (core animal definitions and prompt templates), `cast_extras.py` (extended variant sequences).
- **Generation & Extension**: `generate.py` (drives local ComfyUI workflow), `extend.py` (extends wide/portrait world maps beyond viewport bleed).
- **Packing & QC Sheets**: `pack.py` (foot/center registration, breathing stretch frames, WebP export), `pack_extras.py` (extended library manifests), `land_sheet.py` (per-land visual QC contact sheets), `measure_frame_scales.py` (computes per-frame size-lock multipliers into `public/sprites/frame-scales.json` and mirrors to `godot/assets/sprites/frame-scales.json` so all 67 animals hold constant visual size across animation frames).
- **Godot**: `godot_blinks.py` (an animal's standing picture with only its eyes shut, `shut_01.webp`; needs scipy), `godot_land_pieces.py` (lifts a land's moving pieces whole out of its painting and paints in behind them; needs scipy), `godot_land_bits.py` (swaps moving pictures that were drawn by code for cut-outs of the paintings, or takes them out; needs scipy), `godot_land_layers.py` (mends the painting, sway and sky of all 15 maps; `--check` finds plants that tear, `--note` tells the game's tests what was taken out; needs scipy), `godot_land_water.py` (makes water and falls slide with the painting's own pixels, and keeps stems and rocks out of it; needs scipy), `godot_land_gears.py` (Tinker Canyon only: turns its painted gears; needs scipy), run in that order, `godot_edges.py` (finishes Albert's wing and Sal's outline, which their frame cut off; run after `godot_blinks.py`). `patches/town.png` is the mill behind its sails, painted by code.
- **Runner Scripts**: `queue_natives.sh`, `repack.ps1`, `reroll.ps1`, `ship_animal.sh`, `ship_extras.ps1`, `ship_natives.ps1`.

## Tried, Superseded & Do-Not-Duplicate

- **Baked-In Orphan Branches in Prompts (Superseded 2026-12-10)**: Replaced floating branch clauses for `palette`, `zen`, `pixel`, and `echo` in `cast.py` with prop-free feet/seated descriptions (and explicit single curled tail for `pixel`) so perches come from world scenery rather than floating sprite cutouts.

## Progress Log

### 2026-12-30
- Added `BIRD_IDS` (all 17 birds ordered by audit defect severity), `wait_for_gpu_budget(50%, 60%)` GPU/VRAM guard in `post()`, and the `birds` CLI subcommand in `generate.py` (supports `--dry-run`).

### 2026-12-29
- Removed broad `except Exception:` in `pack.py` `defringe_white_remnants` (imports `scipy.ndimage` directly like `faults()`), aligned its docstring/comments to `alpha < 24` border-seed flood-fill, and updated `nell`'s `cast.py` pointing cue to `"pointing with one tiny front foot"`.
- Hardened `cast.py` with `_body_plan(a)` covering all 9 anatomy plans (`wing`, `fin`, `hoof`, `foot`, `claw`, `tentacle`, `worm`, `trunk`, `paw`) so zero birds/non-paw animals receive `"hands"`/`"arms"`/`"hand on heart"` prompts, removed literalized `"belted"` (`kip`), cloud perch (`bluebell`), and `"drummer"` (`tucker`) clauses, fixed `hummy`/`albert` anatomy wording, and added explicit wing/beak/plumage `KEEP` locks for all 17 birds.
- Added exterior connected near-white sticker cleanup (`defringe_white_remnants`) inside `clean()` and lossless alpha encoding (`quality=85, alpha_quality=100, method=6`) in `pack.py`; cleaned and visually verified 4 white-halo bird celebration frames (`dabble/celebrate3_06`, `poppy/celebrate3_05`, `tucker/celebrate3_04`, `dash/celebrate2_02`, `19,796` exterior white sticker pixels removed with interior faces/bellies intact).
- Added `measure_frame_scales.py` and generated `public/sprites/frame-scales.json` (mirrored identically to `godot/assets/sprites/frame-scales.json`, 67/67 animals compensated, 1,249 frame entries clamped to `[0.78, 1.38]`) plus `public/sprites/jungle/river_stage_base.webp` and `prop_river_log.webp` (synced to Godot) for Seesaw River's live pivoting painted wooden plank.

### 2026-12-27
- Water now runs three to four times as fast (12 map pixels a second in rivers against 3.4), and `godot_land_gears.py` turns the canyon's eight gears again, with the painting's own metal, light, hubs, grass and dust. Change on the screen against the first version, before and now: Jungle trail 69% and 83%, wetlands 57% and 68%, Polar Ice 63% and 85%, canyon 39% and 82%. A patch-by-patch fill behind the gears left red blocks, so the ground behind them is blended from between the painted teeth.
- Added `godot_land_bits.py` and `godot_land_water.py`, after a review found parts that looked stuck on: flat gears, cartoon foam on a rainbow, water over thin stems, white outlines round reeds. All four came from code drawing over the painting, so the painting's own water moves now and its own cut-outs fly. The water mending in `godot_land_layers.py` (`soften`, `pour`, `fades`, slivers) is gone with the drawn water it was for. Four at a time, all 15 maps take about 5 minutes.
- Stars, petals and leaves keep a clean edge (`Cut.rim`), and the mill's roof in `patches/town.png` is tiled again as one, with bricks on the shaded wall.
- Added `godot_land_layers.py` and ran it on all 14 lands and both Jungle maps, after a review found clouds with holes, blurred snow spots, torn kelp and trees dissolving in water. No land's sway folds or stretches past 0.5 to 1.7 times its painted size any more (before: every land did somewhere, the reef most). Known: a full run takes about 8 minutes.
- Added `godot_land_pieces.py` and ran it on 9 lands (space, sky, grove, town, canyon, wetlands, reef, polar, orchard). The first cut had left star tips, petal and bee parts, a gear and a book's edge in the paintings, and had lifted bits of rock, bush, ice and pearls as if they moved. Three ways to paint in: `copy` (a near patch), `grow` (patch by patch, best on grass and paths) and `smooth` (soft blend, best on sky). `grow` copies fences and flags into the hole when they are near, so look at each result.
- Added `godot_blinks.py`. The painted blink frames change most animals' colours and some bodies. Moss and Shelly get no closed eyes: their blink frames show another body.

### 2026-12-25
- Hardened fish prompts (`clementine`, `sal`, `bella`) in `cast.py` (added `KEEP["clementine"]`, `VIEW["clementine"]`, species-neutral `support_heart`, fish-safe `idle`/`support`/`frame_prompt`, and fin-only `_BODY["fin"]` replacing `wave`/`point` cues), regenerated and packed 56 swimming clownfish action frames for `clementine` from `base0` (61/67 clean fish; 6 action frames `welcome_03/04`, `demonstrate_04`, `encourage_03`, `hint_05`, `support_06` still show fingered hands and await regeneration when ComfyUI is running), and cleared the blurry grass patch over Atlas in `fg_map_landscape_wide.webp`.
- Added horizontal width-cap `base_scale` normalization and full-silhouette reclining `anchor` centring in `pack.py`, rewrote `zen` in `cast.py` for a prop-free U-shaped reclining lounging posture (`base2`, zero baked hammock/tail/branch), regenerated and packed all 67 lounging `zen` frames (4 idle, 57 action/blink, 6 talking mouths), rebuilt the full golden braided hammock crescent rim in `fg_map_canopy_wide.webp`, and aligned `STILL["map_canopy"]` to `(1212, 752)`.

### 2026-12-22
- Hardened `cast.py` (flat-footed standing Gorilla `atlas`, symmetrical-eye 4-foot single-tail Chameleon `pixel`, friendly soft-browed `beaker`, drum-free `rhythm`, non-fanged `mouth_B`, purely positive edit templates), added ComfyUI auto-directory lookup and 4-frame VRAM cache clearing in `generate.py`, and added body-height `SCALE-FIX` normalization in `pack.py`.
- Regenerated and packed all 67 standing `atlas` frames (`base2`) plus 32 targeted defect frames across `pixel` (15), `beaker` (10), `rhythm` (5), and `sage` (2), verified via visual contact sheets, and synced 370 sprites into Godot via `npm run godot:assets`.

### 2026-12-10
- Regenerated and packed all 8 map-active prop-free sequences (`blink`, `mouth`, `gesture`, `welcome`, `attention`, `encourage`, `hint`, `celebrate1` + `idle`) for `palette` (`base0`) and `zen` (`base1`) so neither animal flashes floating branches while animating on Canopy & Glade.
- Generated `map_canopy_wide.webp` (`2816x1216` ComfyUI base + reflect outpaint), `mask_map_canopy.webp`, `fg_map_canopy_wide.webp`, and clean 4-stage `fg_map_landscape_wide.webp`, updating `STILL` and `pack_masks` in `pack.py` (superseding the earlier road-overlay inpaint on `map_landscape_wide.webp`).
- Switched `palette`, `zen`, `pixel`, and `echo` specs in `cast.py` to prop-free poses, updated `STILL["map_landscape"]` in `pack.py` to hold all 7 grounded Jungle stages steady during canopy sway, packed prop-free `pixel` (all 67 frames) + `palette`/`zen` idles, and generated the 3-stage Jungle inpaint + foreground occlusion mask.
- Added folder README and complete active ComfyUI sprite pipeline inventory for `scripts/sprites/`.
