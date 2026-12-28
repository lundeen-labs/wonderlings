# AI Studio sprite sheets

The painted sprite sheets for the Wonderlings animals, copied unchanged from Google Drive on 2026-12-27.
They are the raw paintings, kept here for reference. The game does not load them.

## What is here

- `*.webp` in this folder: 152 sheets (351.5 MB), the newest version of each.
- `earlier/`: 29 sheets (69.9 MB), older versions that a newer sheet replaced, and first tests. Do not use them in the game.

Every sheet is 4096 x 4096 pixels with a transparent background: 25 drawings in 5 rows of 5, read left to right, top row first.

## How the files are named

`ws-<animal>-<movement>-<number>.webp`, for example `ws-zen-tap-1.webp`.

- `rest`: the resting pose with blinks, looks and mouth shapes.
- `tap`: the reaction when a child taps the animal.
- Two movements in one name, such as `follow-nod`, share one sheet.
- The number at the end came from saving the file and has no other meaning.

All 67 animals have a `rest` and a `tap` sheet. Only Beaker, Sage and Palette have other movements so far.

## Which sheets are not ready

Looked at and good: 140 sheets. All others are listed here.

**Painted but not looked at yet**

- `ws-beaker-dance-1.webp`
- `ws-beaker-notebook-1.webp`
- `ws-palette-follow-nod-1.webp`
- `ws-sage-jump-1.webp`
- `ws-sage-your_turn-1.webp`

**Looked at, and to be painted again**

- `ws-beaker-proud-1.webp`: To be painted again in finer steps.
- `ws-beaker-slow_breath-clap-1.webp`: The slow breath is clean. The clap has too few steps and the hands jump.
- `ws-beaker-surprise-1.webp`: To be painted again in finer steps.
- `ws-sage-follow-nod-1.webp`: To be painted again in finer steps.
- `ws-sage-point-1.webp`: The pointing arm swaps sides and never points straight up.
- `ws-sage-try_again-1.webp`: The hand snaps between the chin and reaching out.

**Good apart from one part**

- `ws-beaker-idle-1.webp`: Lifting the goggles on and off moves in steps that are too big.

## Good to know

- Beaker's follow and nod have no sheet of their own. They were put together from `earlier/ws-beaker-tap-follow-1.webp` and `earlier/ws-beaker-nod-tryagain-1.webp`.
- Extra steps for the two fast arm swings in `ws-beaker-jump-1.webp` are in `earlier/ws-beakerfix1-jump25-1.webp` and `earlier/ws-beakerfix2-jump-1.webp`.
- `art/` is in `.gitignore`, so add new files here with `git add -f`.
- Put `[skip ci]` in every commit message on this branch.
