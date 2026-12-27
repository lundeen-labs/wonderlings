# ComfyUI 2D Sprite Pipeline

Active local ComfyUI character animation, world map extension, extended gesture library, alignment, and WebP packing pipeline outputting shippable frames to `public/sprites/`.

## Inventory

- **Specs & Prompts**: `cast.py` (core animal definitions and prompt templates), `cast_extras.py` (extended variant sequences).
- **Generation & Extension**: `generate.py` (drives local ComfyUI workflow), `extend.py` (extends wide/portrait world maps beyond viewport bleed).
- **Packing & QC Sheets**: `pack.py` (foot/center registration, breathing stretch frames, WebP export), `pack_extras.py` (extended library manifests), `land_sheet.py` (per-land visual QC contact sheets).
- **Chibi Queue** (`docs/product/chibi-repaint.md`): `chibi.py` (prompts from `docs/product/chibi-spec.json`), `repaint.py` (the resumable queue; by default only routine and signature over the shipped art, `--full` repaints all), `repaint_chibi.ps1` / `repaint_chibi.sh` (wrappers), `contact_sheet.py` (choosing sheets), `preview.py` (animated WebP previews), `godot_import.py` (`npm run godot:assets`: the one copier of maps and animal frames into the Godot project, replacing `sync-godot-assets.mjs`), `gemini_prompts.py` (Gemini prompt pack).
- **Tests (no GPU)**: `run-python.mjs` (finds Python for `npm run sprites:test` and `npm run godot:assets`), `test_repaint.py`, `test_one_go.py`.
- **Science Props & Word Pictures**: `cutouts.json` (the candidate chosen for each `public/sprites/props/*` and `public/sprites/words/*` picture, packed by `pack.py prop|word <id> <N>`).
- **Godot**: `godot_blinks.py` (an animal's standing picture with only its eyes shut, `shut_01.webp`; needs scipy).
- **Runner Scripts**: `queue_natives.sh`, `repack.ps1`, `reroll.ps1`, `ship_animal.sh`, `ship_extras.ps1`, `ship_natives.ps1`.

## Tried, Superseded & Do-Not-Duplicate

- **Baked-In Orphan Branches in Prompts (Superseded 2026-12-10)**: Replaced floating branch clauses for `palette`, `zen`, `pixel`, and `echo` in `cast.py` with prop-free feet/seated descriptions (and explicit single curled tail for `pixel`) so perches come from world scenery rather than floating sprite cutouts.

## Progress Log

### 2026-12-27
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
