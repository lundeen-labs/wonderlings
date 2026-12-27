# Land art pipeline

How each land beyond the Jungle gets the Jungle's level of detail: a painted map that moves, every area's own animal
standing on its painted stage, and each animal drawn and animated in the jungle cast's style. All art is made on the
local ComfyUI (Qwen-Image 2512 and Qwen-Image-Edit Lightning, 127.0.0.1:8188). It costs nothing, and it keeps the
style of the existing cast (Tyler, 2026-11-02: "Keep it local").

**Chibi repaint (2026-12-11):** the whole set (land maps, jungle backgrounds, every animal's base and frames, plus
the new routine and signature moves) is repainted chibi by one resumable queue with its own raw folder. Runbook:
[`chibi-repaint.md`](chibi-repaint.md); handoff prompt for a local session: [`chibi-repaint-handoff.md`](chibi-repaint-handoff.md).

## The four steps

| Step | Command | Output | Who checks it |
|---|---|---|---|
| 1. Render | `bash scripts/sprites/queue_natives.sh > E:/tmp/natives_queue.log 2>&1` | `E:/tmp/sprites-raw/world/land_<land>_1N.raw.png` (3 map candidates per land), `E:/tmp/sprites-raw/<animal>/base0-3` (4 picture candidates per animal), `.../<animal>/v2/*.cut.png` (frames) | the queue skips anything already drawn, so it can be stopped and restarted |
| 2. Choose | contact sheet; pick the map with no book frame or lettering; pick the animal base that matches the cast's look | `world/land-maps.json` (`painting`); `BASES` in `queue_natives.sh` | Claude, by looking at every candidate |
| 3. Measure | a 100 px grid laid over the chosen map | `world/land-maps.json` (`stages`: where each guide's feet rest) | `world/landMaps.test.ts`: one stage per place, on the painting, every guide and card fits on a laptop, tablet and sideways phone |
| 4. Pack | `python scripts/sprites/pack.py land <land>`; `bash scripts/sprites/ship_animal.sh <animal> <base>`, then add the id to `DRAWN_NATIVES` in `game/characters/types.ts` | `public/sprites/lands/<land>/map.webp` + `mask_map.webp`; `public/sprites/<animal>/` | `world/landMaps.test.ts` (files ship); `game/characters/roster.test.ts` (sprite folders and `DRAWN` agree) |

## What the app does with it

- `world/landMaps.ts` reads `land-maps.json`. A land with a row is **painted**.
- `world/LandView.tsx`, held sideways: the painting fills the screen, alive (`LivingPainting`: water ripples, leaves
  sway, sun rays drift; the motion mask holds every stage still), placed by `landPlacement` (the same `fitBox` as the
  Jungle's map). Each area is a `LandStation`: its guide on its stage, the card overhead (name, subject and topic,
  progress dot). The whole place is the button.
- Held upright, the painting is the page's backdrop behind the area cards, so the cards stay readable on a narrow screen.
- A guide whose frames are not packed yet shows its initial on a round name tag; once packed it is the animated sprite.
- A land with no row yet shows the cards on its biome colour, as before.

## Prompt lessons (`scripts/sprites/cast.py` `land_map`)

- A place's **name** in the prompt comes back as a painted, misspelled sign ("Stop 1. Shell Beach"): only the stage is
  described.
- "Storybook" and "adventure map" draw an open book around the picture (7 of the first 18 candidates): the prompt asks for
  "a cartoon landscape seen like a game's level map ... no book, no paper, no page, no border, no frame".
- Each place is given a fixed region (`SPOTS`: 4, 5 or 6 places), so every stage lands on its own part of the picture,
  in path order.

## Running jobs

- GPU jobs run one at a time. Stop the queue before a narration render and restart it after; it resumes where it was.
- Stopping the queue's shell does not stop its `bash queue_natives.sh` child. List and stop the processes by command line
  (2026-11-02: two queues ran at once and each ran at 40% speed).
- ComfyUI now lives in `%LOCALAPPDATA%\Programs\ComfyUI` (set `COMFYUI_DIR` to it). Start it with
  `--disable-pinned-memory --cache-lru 4`: with pinned memory on, Windows ran out of committed memory
  (6.8 GB of 153 GB left) and the sampler failed with `hostbuf_file_reader_read failed` (2026-12-08).

## Shipping every native in one run

`pwsh -File scripts/sprites/ship_natives.ps1 [-Lands sky,desert] *> E:\tmp\ship_natives.log` goes land by land. For each
animal it draws any frames still missing from its chosen base, packs them, re-rolls every frame `pack.py` flags (up to three
rounds, a new seed each round), then packs the six mouths. After each land it prints `LAND <land> DONE <ids>`: add those ids
to `DRAWN_NATIVES` in `game/characters/types.ts` and commit that land. The Blender animals (`scripts/blender/animals/`) are
the living-page tiles; the app's sprites are these painted chibi frames, which match the Jungle cast.

## Frame QC, re-rolls and the extended library (2026-12-08)

**QC.** Every packed animal gets a labelled contact sheet of all its frames, checked by eye before its land joins `DRAWN_NATIVES`. The first check of the 53 natives found the same defects across animals, each caused by a word in the frame description: sparkle icons ("eyes sparkling"), question marks and lightbulbs ("an idea forming"), a cup or microphone ("holding a calm deep breath"), breath puffs ("breathing out"), and rocks, dust or splashes under jumps ("leaping off a rock"). The phrases are reworded, and `frame_prompt` now names those marks as never drawn. Where an animal's frames drift from its base (Clover's lop ears standing up, Patch's bushy tail turning into a mouse tail, Hattie becoming a long-necked heron), the feature is locked in `KEEP`. Dash's base stood on a wet rock, so his base is now one without it (`chosen.txt` 2).

**Scripts.**
- `reroll.ps1 -List <file>` redraws the frames named in a list (`<id>: celebrate3_04,hint_02,...`), then re-packs those animals. `idle` and `mouth` frames are made from the base by the packer and are never redrawn.
- `repack.ps1 -Ids a,b,...` re-packs animals from their raw frames with no GPU work, several at once.
- `ship_extras.ps1` paints the extended library one animal at a time and is resumable.

**Extended library.** `cast_extras.py` lists 32 extra sequences (182 frames an animal), each a variant of one core state: a dance or a jump for a win, a bow for a welcome, breathing together for support. `pack.py extras <id>` packs the extras that are fully drawn and writes `public/sprites/<id>/extras.json`. The app (`game/characters/extras.ts`) reads that manifest and rotates the core sequence and its variants by the state's pulse, never at random. An animal with no manifest plays its core sequences.

**Speed.** On the 16 GB card the edit model (19.5 GB staged) and the text encoder (7.9 GB) swap in and out for every frame, so a frame takes about 46 s while other apps hold VRAM. It took about 18 s with the card free.
