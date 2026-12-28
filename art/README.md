# Wonderlings working files

Everything made for the game in the Wonderlings project folder up to 2026-12-28 that was not on GitHub yet: the animals' animations, the moving-land files, the art comparisons, the K-5 plan and the scripts that made them. Copied here unchanged so nothing lives in one place only.

**The game does not load any of this.** This branch is an archive. Don't merge it into `main`: `main`'s README keeps raw art out of the main version, so that copies of the game stay small.

## What is where

| Folder | What it holds | State |
| --- | --- | --- |
| `animation-pilot/<animal>/` | For each of the 67 animals, an idle loop and a signature loop: a 24-pictures-a-second loop, a 12-a-second sheet with its JSON, and usually a still | Finished, first version (about 300 px high, moved in code from a few painted poses) |
| `animation-pilot/hd/moves/<animal>/` | The smooth, full-size animations with their Godot data (`<animal>.json`) and quality scores (`report.json`) | Resting set and tap finished for all 67. Beaker, Sage and Palette also have some bigger movements |
| `animation-pilot/hd/ledger.json`, `ledger.csv` | The one list of what is painted and what is not: 1,611 movements | 142 checked, 6 painted but not looked at, 8 to paint again, 1 to repair, 2 reuse another movement, 1,452 not painted |
| `animation-pilot/hd/prompts/` | First painting orders, 536 | Replaced by `prompts2/` |
| `animation-pilot/hd/prompts2/` | Painting orders for 1,477 sheets | Current |
| `animation-pilot/hd/prompts-finer/` | 23 orders with finer steps that replace the ones of the same name in `prompts2/` | Current |
| `animation-pilot/hd/code/` | Scripts that cut sheets, draw in-between pictures, check and build the page | Working |
| `animation-pilot/hd/game/`, `play/`, `check/` | Beaker's first set, 4 or 5 pictures a movement | Replaced, don't use in the game |
| `animation-pilot/hd/raw/beaker-follow-nod.webp` | A sheet put together from two earlier ones. It exists nowhere else | Checked |
| `animation-pilot/cut/`, `sheets/`, `source/`, `code2/` | Painted poses, props and scripts behind the first version | Finished |
| `animation-pilot/nb/` | First test of painting 25 steps in one sheet | Finished test |
| `animation-pilot/page/`, `page2/`, `hd/page/` | The preview pages. The pictures `page2/` needs are in `page2/m/` | Finished |
| `land-motion/lands/` | The first moving version of 15 maps (the 14 lands and the Jungle's treetops) | Replaced: the reviewed version is on `main` in `godot/assets/lands/` |
| `land-motion/source/`, `godot/` | Scripts, shaders and tests behind the moving lands | Finished |
| `land-motion/in-game/`, `review/` | Pictures and clips from each review, and the findings | Finished, the sixth review passed |
| `sprite-methods/` | The test of painted pictures against painted parts, on Beaker | Finished test. Painted pictures were chosen |
| `art-look/` | All 67 animals in the Dec 10 look, in two poses | Finished, the chosen look |

Documents, on this branch too:

- `docs/k5-plan/`: the kindergarten to 5th grade plan, one file per tab, and `working-files/` with the data and scripts behind it
- `docs/product/sprite-methods.md`: how to make and manage the sprites
- `docs/product/nano-banana-method.md`: what painting whole sheets can and can't do

The painted 4096 x 4096 sheets are on the branch `art/ai-studio-sheets`.

## What was left out, and why

| Left out | Files | Why |
| --- | --- | --- |
| `hd/raw/`, all but one sheet | 166 | The same pictures are on `art/ai-studio-sheets`. The picture data matches exactly; only an embedded origin label differs |
| Python caches (`__pycache__`) | 19 | Rebuilt by themselves |
| Private working notes | 15 | This repository is public |
| Painting queues (`hd/next-orders.json`, `hd/tonight/`) | 9 | Bundles of orders and reference pictures. Every order in them is in the `prompts` folders above |
| `hd/tool/rife/` | 6 | Someone else's program, see below |
| `hd/code/runner.js` | 1 | Ran the painting website in a browser. Not part of the game |
| A usage log | 1 | This repository is public |

Three working files were edited before copying, to take out prices, account details and private messages: `docs/k5-plan/working-files/build-brief.md`, `docs/product/nano-banana-method.md` and `animation-pilot/page/index.html`. The same was done to three exported documents: `docs/k5-plan/01-the-plan.md`, `docs/k5-plan/10-build-brief.md` and `docs/product/sprite-methods.md`. Every other working file is an exact copy.

## In-between pictures: RIFE

`hd/code/inb.py` uses RIFE v4, model file `IFNet_HDv3`. The licence in the copy we used is MIT, "Copyright (c) 2021 HolyWu", so it most likely came from https://github.com/HolyWu/vs-rife. It looks for the program in `hd/tool/rife/`: `IFNet_HDv3.py`, `refine.py`, `warplayer.py` and the weights `flownet.pkl`, 35,037,125 bytes, SHA-256 `b234ad8d0acfcb6d9eaf2791eb7ddebdaab58bd862b229c703f8073e56d99c29`. The files don't name a more exact version.

## Good to know

- `MANIFEST.sha256` lists every file of this copy. Check them from the top folder with `sha256sum -c art/MANIFEST.sha256`.
- Scripts still hold the folder paths of the cloud computers they ran on, so change those before running one.
- `art/` is in `.gitignore`, so add files here with `git add -f`.
- Put `[skip ci]` in every commit message.
