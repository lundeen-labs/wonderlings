# Chibi repaint runbook

Tyler (2026-12-10): everything chibi, both animals and environments. Every sprite and landscape is repainted. Animals get
expressions, gestures, a short idle routine that plays every so often, and one signature action tied to their home.
Every land gets ambient loops and small background motion. Every animation gets a preview in the docs. The spec is
`docs/product/chibi-spec.json`; `npm run docs:chibi` renders it as `docs/product/chibi-animation-spec.md`.

Tyler (2026-12-26): *"Rename mathings to Wonderlings everywhere and again I all sprites to be being generated right
now regarding all animals and their activities using godot 4".* So the hold on sprite art is lifted for all 67 animals,
the engine is Godot 4, and the whole queue runs **in one go** on the PC: `repaint_chibi.ps1 -All` (below).

This runbook covers the repaint on Tyler's PC, using the local ComfyUI. Nothing goes to a cloud service. A local Claude
Code session can run it end to end from `docs/product/chibi-repaint-handoff.md`.

## Scope: the default keeps the shipped art (2026-12-27)

The app now ships base frames for **all 67 animals** (`public\sprites\<id>\`: idle, blink, welcome, the celebrations,
hints and the six mouths, 67 files each) and a painted map for every land. When the two versions of the game were joined
(branch `claude/wonderlings-integration`), the queue was changed so it no longer repaints that approved art by default:

- **Default (`-All`, `run`, `plan`):** for every animal whose base frames ship, only its two new sequences, the idle
  `routine` and the `signature` action (540 + 650 = **1,190 frames**), each an edit of the animal's shipped picture. The
  run copies that picture into the raw folder as `base99` (`base99.raw.png` on white, `base99.cut.png` for registering
  the frames) and writes `chosen.txt` as `99` with a `shipped` line. The picture is the shipped art's own raw base
  (`E:\tmp\sprites-raw\<id>\base<chosen>.raw.png` and `.cut.png`, 1024 px) when that folder is on the PC, else the
  packed resting frame `public\sprites\<id>\idle_01.webp` (264 px) scaled up, which is a softer reference: look at the
  first few routine frames before leaving the night run alone. No map, no base candidate and no other sequence is drawn,
  and the pack step packs only `routine_NN.webp` and `signature_NN.webp` (`pack.py animal <id> --chibi --only
  routine,signature`), leaving every shipped file and mouth as it is. An animal or a land map that does not ship gets the
  full treatment below. Today every animal and map ships, so the default run is 1,190 GPU jobs.
- **Full repaint (`-Full`, or `--full` on `repaint.py run | plan | all | status`):** the original plan described in the
  rest of this runbook: every map, four new base candidates per animal, every sequence (5,740 GPU jobs), packed over the
  shipped files. Use it only once Tyler wants the shipped art replaced.

The step tables below give the full repaint's counts; the default run's are maps 0, bases 0, frames 1,190.

## What waits for the PC

Everything that draws or packs a picture. The cloud sessions that prepared the kit had no GPU, no ComfyUI and no
`E:\tmp\sprites-chibi`, so they drew nothing: no animal has `routine` or `signature` frames yet, and
`godot/data/sprites.json` is committed with no animals, so the Godot build draws each animal's routine as a code
stand-in until the PC run finishes and `godot_import.py` runs. What is ready: the queue, the shipped-picture reference,
the automatic base choice, the pack step, the Godot import and their tests (`npm run sprites:test`).

## One go (the command to run)

Prerequisites: everything in "Prerequisites" below (ComfyUI running with its six model files; the ComfyUI venv's Python
with Pillow, numpy and scipy). Then, in PowerShell:

```powershell
cd E:\source\repos\Apps\Mathlings
git pull --ff-only
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Check         # names anything missing
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -All -DryRun   # every step and its job count
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -All           # the new sequences, shipped art kept
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -All -Full     # the full repaint (replaces shipped art)
```

`-All` (that is, `repaint.py all`) runs these steps in order and stops at the first that fails (job counts are the full
repaint's, `-Full`; by default maps and bases are 0, choose uses the shipped picture and frames are 1,190):

| # | Step | Jobs (dry run) | What it does |
|---|---|---:|---|
| 1 | check | | ComfyUI answers at `127.0.0.1:8188` with its 13 nodes and 6 model files; this Python has Pillow, numpy and scipy (the pack step needs them, so a missing one stops the run before the GPU work, not after it) |
| 2 | maps | 60 | 13 land maps, the Jungle's 2 maps and 5 backgrounds, 3 candidates each. **Left raw** (see below) |
| 3 | bases | 268 | 4 base candidates for each of the 67 animals, each cut out by BiRefNet in the same ComfyUI graph (`base<n>.cut.png`, which `pack.py` needs) |
| 4 | choose | 67 animals | every animal without a chosen base gets its first finished candidate that is not in `rejected\`, written to `chosen.txt` with an `auto` line |
| 5 | frames | 5,412 | every sequence from the chosen base: 63 frames of the existing sequences per animal (4,221), Beaker's vine hang (1), plus 540 idle-routine and 650 signature-action frames |
| 6 | pack | 67 animals | `pack.py animal` and `pack.py mouths` with `--chibi`, into `public\sprites\<id>\` (`-PackOut <folder>` packs a review copy instead) |
| 7 | godot | 67 animals | `godot_import.py`: copies the chibi-packed frames to `godot\assets\sprites\<id>\` (where Godot loads every animal) and the chibi land maps to `godot\assets\land_maps\<land>\map.webp` (apart from the moving lands in `godot\assets\lands\`), and writes `godot\data\sprites.json`. It never deletes a file. Runs even when some animals failed; the run then ends non-zero with `RE-ROLL` lines |

5,740 GPU jobs in all with `-Full`, 1,190 by default. **Resumable:** a rerun skips every finished render, keeps every choice, packs only animals whose
raw frames are newer than their packed copy, and copies only changed files into the Godot project. Ctrl+C is always
safe. One queue at a time: it refuses to start while another runs.

**Land maps are left raw.** Packing a land map means choosing a candidate *and* measuring where each guide stands on
it (`world/land-maps.json`), which needs a person; there is no automatic path, so the one-go run never touches
`land-maps.json` or `public\sprites\lands`. The Godot import takes an animal once its `routine_01` and `signature_01`
are packed (by default those are edits of the shipped picture, so the copied folder is one look), and a land map once
`land-maps.json` names a `chibi_` painting for it. Choose and pack the chibi land maps by hand
afterwards ("How to pack", step 2), then run `godot_import.py` again.

**One bad animal does not stop the night.** A cut-out that comes out (nearly) empty (under 2% of the canvas opaque;
BiRefNet can lose a white animal on the white background) is redrawn on two more seeds; if it stays empty the job is
marked failed, logged as `EMPTY CUT-OUT` and the queue goes on. Auto-choose never picks an empty base. A pack that fails
for one animal is logged and the others are packed and imported. The run then ends with `RE-ROLL` lines and exit code 1;
fix those and run `-All` again (it resumes there).

**Watch it** from a second window: `repaint_chibi.ps1 -Status` (counts per stage, the measured seconds a job and the
time left, and the automatic base choices), or `Get-Content E:\tmp\sprites-chibi\repaint.log -Tail 20 -Wait`.

**How long.** The repo holds no measured times yet; `-Status` measures each stage from its first drawn job and prints
the time left from then on. Planning estimates for one desktop RTX GPU (Qwen-Image Lightning, 4 steps):

| Step | Jobs | Assumed per job | Step total |
|---|---:|---|---|
| maps | 60 | 15-30 s | 15-30 min |
| bases | 268 | 10-20 s | 45-90 min |
| frames at 1024 px, default (routine + signature) | 1,190 | 15-30 s | 5-10 h |
| frames at 1024 px, `-Full` | 5,412 | 15-30 s | 23-45 h |
| frames at 768 px (`$env:SPRITE_SIDE = "768"` before starting), `-Full` | 5,412 | 8-15 s | 12-23 h |
| pack | 67 animals | 20-40 s an animal (CPU) | 20-45 min |
| godot | about 5,000 files | copies | under a minute |

So the default run is one night; `-Full` is about one to two days at 1024 px, or most of a day at 768 px. These are
estimates, not measurements.

**After it finishes:**

1. **Look over the automatic choices.** `-Status` lists them (`automatic base choices to look over (67): beaker 0, ...`),
   and the contact sheets are in `E:\tmp\sprites-chibi\sheets\`. Keep a good one with `-Choose <animal> -Base <n>` (same
   number: nothing is redrawn, it is just no longer listed as automatic). A different number moves that animal's frames
   to `v2\stale\` and the next `-All` redraws them from the new base, then packs and imports again. If no candidate is
   good, `-Reroll bases/<animal>`: the four pictures move to `rejected\`, a re-rolled chosen base voids the choice and
   retires its frames, and the next `-All` draws four new ones, picks the first, and redraws the frames.
2. **Re-roll bad frames** (`-Reroll beaker_signature_04`; `pack.py`'s `RE-ROLL` lines in `repaint.log` name frames that
   are cut off or have a white remnant), then `-All` again.
3. **Tell the app about the new animals.** The pack step writes 53 new folders under `public\sprites`; add those ids to
   `DRAWN_NATIVES` in `game/characters/types.ts`, or `game/characters/roster.test.ts` fails (it checks the folders and
   `DRAWN` agree).
4. **Open the Godot project once** (Godot 4.7.2: open `godot\project.godot`, or
   `godot --headless --path godot --import`) so it imports the new `.webp` files. The copies in `godot\assets` are
   tracked by git: commit them with their `.import` notes and `godot/data/sprites.json`. `npm run godot:assets`
   (`scripts/sprites/godot_import.py`, no GPU, seconds) rebuilds them from `public\sprites`. A repainted animal's
   shut eyes for the Godot maps come from `python scripts\sprites\godot_blinks.py <animal>` (`docs/product/moving-lands.md`).
5. **Test:** `npm run sprites:test`, `npm test`, `npm run verify`, `bash godot/tools/verify.sh`. Then choose and pack the
   land maps by hand, make the previews and commit in small pieces ("How to pack", "How to verify").

## What the kit is

| File | What it does |
|---|---|
| `scripts/sprites/chibi.py` | Builds every prompt from `chibi-spec.json`. Each land's map uses its `look`. Each animal's base uses its `chibi_look`. Frames use the cast's "Same &lt;animal&gt; ..." edit method. Each animal also gets two new sequences: `routine` (its idle routine) and `signature` (its signature action, holding its home prop). The code is plain text processing: no GPU and no Pillow. |
| `scripts/sprites/repaint.py` | The queue. It plans every job up front and writes `manifest.json` / `manifest.csv`. It draws the jobs in order and resumes after a stop. It refuses to start while another queue runs, and it checks ComfyUI first. `all` runs every step in one go; `run --auto-choose` picks bases itself. |
| `scripts/sprites/godot_import.py` | `npm run godot:assets`: the one copier into the Godot project. Copies the living world's maps and pictures and the chibi-packed frames into `godot/assets/sprites`, the chibi land maps into `godot/assets/land_maps`, and writes `godot/data/sprites.json`. `--dry-run` prints what it would do; `--no-world` copies only the chibi pack. No GPU. |
| `scripts/sprites/repaint_chibi.ps1` | The single Windows command, a wrapper around `repaint.py`. `repaint_chibi.sh` does the same from Git Bash. |
| `scripts/sprites/generate.py` | Draws one job. It takes the old commands as before. With `--chibi` it uses the repaint's prompts and folder. `--dry-run` prints jobs without drawing them. |
| `scripts/sprites/contact_sheet.py` | Makes labelled grids for choosing candidates (maps, bases, an animal's frames). It can also overlay a 100 px grid on a painting, for measuring stages. |
| `scripts/sprites/pack.py` | Exports the WebP files to `public/sprites`, as before. It writes only when you run it. `--chibi` reads the repaint's frames, including `routine_NN` and `signature_NN`. `--out` writes a review copy somewhere else. |
| `scripts/sprites/preview.py` | Writes an animated WebP preview of every animation to `docs/product/previews/` for the spec. |
| `scripts/sprites/gemini_prompts.py` | Writes `docs/product/gemini-prompts.md`: the base-picture and land-map prompts with the size and background the kit expects, for pasting into Gemini by hand. Calls nothing and needs no key. |
| `scripts/sprites/test_repaint.py`, `test_one_go.py` | Tests that need no GPU. Run them with `npm run sprites:test`. |

**Separate folders.** Raw repaint renders go to `SPRITE_RAW`, which defaults to `E:\tmp\sprites-chibi`. Two things are
protected:

- `E:\tmp\sprites-raw`, which holds the raw renders behind the shipped art, is never written to;
- `public\sprites`, which holds the shipped art, is written only by `pack.py`: run on purpose, or as the pack step of
  `-All`.

Repaint paintings have stems that start with `chibi_`, such as `chibi_land_reef_1`, so `pack.py` always reads them from
the repaint folder.

## Prerequisites (on the PC)

- The repo at `E:\source\repos\Apps\Mathlings`, on branch `claude/cool-mayer-anbxg7`, with `npm install` already run.
- ComfyUI at `E:\ComfyUI`, running on `http://127.0.0.1:8188`, with these files:
  - `models/diffusion_models`: `qwen_image_2512_fp8_e4m3fn.safetensors` and `qwen_image_edit_2511_fp8_e4m3fn_scaled_lightning_comfyui_4steps_v1.0.safetensors`
  - `models/loras`: `Qwen-Image-Lightning-4steps-V2.0-bf16.safetensors`
  - `models/text_encoders`: `qwen_2.5_vl_7b_fp8_scaled.safetensors`
  - `models/vae`: `qwen_image_vae.safetensors`
  - BiRefNet: `birefnet.safetensors`, in the folder `LoadBackgroundRemovalModel` lists
- Python: `E:\ComfyUI\.venv\Scripts\python.exe`, which has Pillow and numpy. `pack.py` also needs scipy
  (`-Check` says so; install it with `E:\ComfyUI\.venv\Scripts\python.exe -m pip install scipy` if missing).
- About 15 GB free on `E:` for raw renders, and as much again for ComfyUI's own copies in `E:\ComfyUI\output\chibi\`.
  You can empty that folder once the renders are packed. This is an estimate: about 2 MB for each raw and cut-out PNG
  pair, times about 5,700 jobs.
- No other GPU job running, such as a narration render. Only one GPU queue can run at a time.

If ComfyUI moved, set `COMFY_DIR` (for example, `C:\ComfyUI`) and `COMFY_HOST` before running anything.

Check that everything is ready (this draws nothing):

```powershell
cd E:\source\repos\Apps\Mathlings
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Check
```

The check names any missing node or model file and the folder it belongs in.

## The commands, step by step (instead of `-All`)

```powershell
# 0. See the whole plan: every prompt, seed and output path. Writes manifest.json, prompts.txt and jobs.json to the raw folder.
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -DryRun

# 1 + 2. Draw the maps and backgrounds, then the animal base candidates. The queue stops itself
#        at the choosing step. Ctrl+C is always safe: running it again resumes where it left off.
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1

# Progress and an ETA from the measured times, at any moment (also from a second window):
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Status

# STOP: choose (see "How to choose" below), then record each choice (or run with -AutoChoose to skip the stop):
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Choose beaker -Base 2     # once per animal

# 3. Draw the frames of every animal with a chosen base: all existing sequences, plus routine and signature.
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1
```

Useful variants:

- `-Stages frames -Only beaker,rhythm` draws only some animals.
- `-Stages scenes` draws the optional place close-ups for every land beyond the Jungle. These are not in the default
  run, because the app does not show them yet.
- `-Limit 20` stops after 20 jobs. Use it to time a batch.
- `-Only` and `-Stages` take a comma list (`-Only beaker,rhythm`). A name that is no land, animal or place stops the
  command with an error instead of quietly drawing nothing.

**Re-roll.** Every job has a fixed seed, so deleting a render and running again would draw the same picture. Re-roll
instead: it moves the render into a `rejected\` subfolder next to it and the next run draws that job on a new seed
(the seed moves on by 10,007 for each re-roll, so a third try is new again).

```powershell
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Reroll bases/beaker/base2         # one candidate
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Reroll bases/beaker               # all four of an animal
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Reroll beaker_routine_03,chibi_land_reef_1   # by file stem
powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Stages bases -Only beaker          # draw them again
```

A target is a job key (the `key` column of `manifest.csv`), a key prefix, or an output file's stem. Rejected renders
are kept, never deleted, and no contact sheet or `pack.py` reads the `rejected\` folders. A job that failed is retried
first on the next run.

The queue stops at the first failure, so a sick GPU never burns the night. The failure is written in `manifest.csv`
(column `error`) and in `repaint.log`. Do not keep `manifest.csv` open in Excel while the queue runs: Excel locks it and
the queue skips updating it (with a note) until it is closed. To read it safely, use
`Import-Csv E:\tmp\sprites-chibi\manifest.csv | Where-Object status -eq failed`, or open a copy.

## Job counts (from the dry run)

| Stage | Jobs | What |
|---|---:|---|
| maps | 60 | 13 land maps, the Jungle's landscape and portrait maps, and its 5 backgrounds, 3 candidates each |
| bases | 268 | 67 animals, 4 candidates each |
| frames | 5,412 | 67 animals × 63 frames of the existing sequences (4,221), Beaker's vine hang (1), plus 540 idle-routine frames and 650 signature-action frames |
| scenes (optional) | 174 | 58 places beyond the Jungle, 3 candidates each |

`-All -DryRun` adds the steps that draw nothing: check, choose (67 animals), pack (67 animals) and godot (67 animals).

Frame counts follow the cast's rule of two frames a second, rounded up. For example, a 3 s routine has 6 frames, 4 s
has 8, and 5 s has 10. The breathing idle loop is made from the base picture by `pack.py`, so it costs no GPU time.

## Timings (estimates, not measurements)

The repo holds no measured render times. The old queue printed per-job seconds to `E:\tmp\natives_queue.log`; read that
log if it is still there. Planning assumptions for Qwen-Image Lightning at 4 steps on one desktop GPU:

| Job | Assumed time per job | Stage total |
|---|---|---|
| map or background, 1664×928 | 15-30 s | 60 jobs: 15-30 min |
| base, 1024², with BiRefNet cut-out | 10-20 s | 268 jobs: 45-90 min |
| frame edit, 1024², with cut-out | 15-30 s | 5,412 jobs: 23-45 h |

These are estimates. `-Status` replaces them with real numbers: after the first job of each stage, it prints the measured
mean and the time left for the stages already timed, and lists the stages not timed yet (frames are timed only once the
first frame is drawn, after the choosing step). It reports the default run; the optional scenes appear only once one
has been drawn. `generate.py` notes that frames drawn at 768 px take about half as long as at 1024 px. If the
frames stage is too slow, set `$env:SPRITE_SIDE = "768"` before step 3. The app shows a frame at no more than 400 px
and packs it to 264 px.

## How to choose

As soon as a stage's candidates are drawn, the queue makes contact sheets in `E:\tmp\sprites-chibi\sheets\`. To make
them again:

```powershell
& E:\ComfyUI\.venv\Scripts\python.exe scripts\sprites\contact_sheet.py maps     # maps_<land>.png
& E:\ComfyUI\.venv\Scripts\python.exe scripts\sprites\contact_sheet.py bases    # bases_<land>.png, one row per animal
& E:\ComfyUI\.venv\Scripts\python.exe scripts\sprites\contact_sheet.py frames beaker   # review one animal's frames
```

Each picture's label is exactly what to type.

**Maps.** Choose the candidate that:

- has no book or paper frame around it, and no lettering or signs;
- shows every place as a clearly separate area, in its region (bottom left, top left, and so on, in path order);
- has open, flat stages where an animal can stand;
- matches the land's look in the spec.

**Bases.** Choose the candidate that:

- matches the spec's `chibi_look`: the same colours, markings and props (for example, Newton's neckerchief and Beaker's
  goggles and coat);
- has the whole body in the picture, facing the viewer;
- has the right anatomy: Inky has tentacles, not legs; Atlas has no tail; the fish and the whale have no hands;
- has a clean cut-out on the checkerboard.

Record each base choice with `repaint_chibi.ps1 -Choose <animal> -Base <n>` (or `repaint.py choose <animal> <n>`). This
writes `chosen.txt`, which `pack.py` also reads (its first line is the number; an automatic pick adds an `auto` line).
If no candidate is good, re-roll them (`-Reroll bases/<animal>`) and run the queue again: four new pictures, the old
ones kept in `rejected\`.

**Frames follow their base.** Each animal's frame folder records the base (number and seed) its frames were drawn from
(`<animal>\v2\drawn_from.txt`), also when drawn by hand with `generate.py --chibi frames <animal> --base <n>` (it records
base `n` and first moves aside frames from any other base). A different choice, a hand-edited `chosen.txt` or a re-rolled chosen base moves the old
frames to `v2\stale\<base>\` (kept, never read by a pack or a sheet) and queues them again from the new base. A
re-rolled chosen base also voids the choice: choose again, or let `-All` / `-AutoChoose` pick.

**Frames.** After the frames are drawn, check each animal's frames sheet. Re-roll any frame that changes the animal's
look, adds lettering or loses a prop (`-Reroll beaker_signature_04`), then run the queue again. `pack.py` also prints `RE-ROLL` lines for
frames that are cut off or have a white remnant.

## How to pack (this is the step that changes the app)

Pack into a review copy first. Make previews from it and look at them:

```powershell
$py = "E:\ComfyUI\.venv\Scripts\python.exe"
$env:SPRITE_RAW = "E:\tmp\sprites-chibi"
& $py scripts\sprites\pack.py animal beaker --chibi --out E:\tmp\sprites-chibi\_packed
& $py scripts\sprites\pack.py mouths beaker --chibi --out E:\tmp\sprites-chibi\_packed
& $py scripts\sprites\preview.py animals beaker --src E:\tmp\sprites-chibi\_packed --dest E:\tmp\sprites-chibi\_previews
```

The `--dest` keeps review previews out of the repo; without it they would land in `docs\product\previews`.

When it looks right, pack into the app:

1. **Animals.** `-All` does this step for every animal whose frames are all drawn. By hand: run
   `pack.py animal <id> --chibi` and `pack.py mouths <id> --chibi`. These write to
   `public\sprites\<id>\`. For a native animal that is not in `DRAWN_NATIVES` (`game/characters/types.ts`), add its id
   there; `roster.test.ts` checks that the sprite folders and `DRAWN` agree. The new `routine_NN.webp` and
   `signature_NN.webp` frames ship next to the old sequences. The app does not play them yet; see "Open points".
2. **Land maps.** For each land:
   1. Set `painting` to the chosen stem (for example, `chibi_land_reef_1`) in `world/land-maps.json`, and keep `width`
      1664 and `height` 928.
   2. Measure the stages again on the new painting. Run `contact_sheet.py grid <land> <stem>`: it draws a 100 px grid and
      today's stages in orange. Move each stage to where that guide's feet rest.
   3. Run `pack.py land <land>`. This writes `public\sprites\lands\<land>\map.webp` and `mask_map.webp`. Stems that
      start with `chibi_` are read from the repaint folder automatically.
3. **Jungle backgrounds.** For each of journey, grove, pond, cliffs and river, run
   `pack.py world <scene> chibi_background_<scene>_<n>` and then `pack.py masks <scene>`.
4. **Jungle map (last, optional).** The journey map is two steps beyond a pack:
   1. Paint it past its edges with `extend.py`. Save the chosen candidate as
      `E:\tmp\sprites-chibi\world\extend\map_landscape.webp`. With `SPRITE_RAW` set to the repaint folder, run
      `extend.py paint landscape 3`, then `extend.py pick landscape <n>`.
   2. Measure its stations again in `worldmap/journey.ts` and in `STILL` in `pack.py`. Then run
      `pack.py masks map_landscape`.

   Leave it for last. Skip it if the time runs out: the old map still matches the old stations.
5. **Previews and spec.** Run `preview.py animals` and `preview.py lands` (from `public\sprites`), then `npm run docs:chibi`.
6. **Godot 4.** Run `python scripts\sprites\godot_import.py` (`-All` does it as its last step) and open the Godot project
   once so it imports the files. It lists every packed animal and land map in `godot/data/sprites.json`; an animal with
   no packed frames is left out and drawn as a code stand-in. Each sequence's `fps` is its frame count over the app's
   timing (`STATE_DURATION_MS`, `IDLE_LOOP_MS`, `GESTURE_MS`, `BLINK_MS`; the spec's `length_s` for `routine` and
   `signature`; 120 ms a mouth shape), and only `idle` loops. The mouth sequence lists `mouth_A.webp` to `mouth_F.webp`.

## How to verify

```powershell
npm run sprites:test     # the kit's own tests (no GPU)
npm test                 # the full suite, including game/characters/roster.test.ts and world/landMaps.test.ts
npm run check:fit        # every guide and card still fits on the six phone sizes with the new stages
npm run verify           # typecheck, tests, lint, build and bundle budget
npm run docs:chibi       # the spec, with its previews
bash godot/tools/verify.sh   # the Godot 4 build: import, GUT tests, autoplay screenshots
```

Then look at the app (`npm run dev`):

- the World map;
- every repainted land page, held sideways and upright;
- a play screen in each land.

The e2e screenshot baselines (`npm run e2e:update`) need re-baselining once the art changes.

## How to roll back

- **Before packing:** nothing in the repo has changed. Delete `E:\tmp\sprites-chibi` if you no longer want the renders.
  The old raw art in `E:\tmp\sprites-raw` was never touched.
- **After packing, before a commit:** run `git restore public/sprites world/land-maps.json worldmap/journey.ts game/characters/types.ts docs/product/previews docs/product/chibi-animation-spec.md godot/data/sprites.json`
  and remove any new sprite folders with `git clean -fd public/sprites docs/product/previews`.
- **After a commit:** `git revert <commit>`. Pack in small commits (one per land, or one per few animals), so one bad
  land can be reverted alone.
