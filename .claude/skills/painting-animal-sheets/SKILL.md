---
name: painting-animal-sheets
description: Paints and checks the sprite sheets of the Wonderlings animals. Covers picking sheets from the painting ledger, the order sent to the image model, measuring a sheet or a finished movement, and judging it by eye. Use when painting, repainting, repairing, checking or reviewing an animal's sprites, sheets, movements, taps, talk or activity art.
---

# Painting and checking an animal sheet

One sheet is 25 small steps of one movement, 5 across and 5 down, on a transparent background. In-between
pictures are drawn afterwards, so a movement plays at 30 pictures a second.

Tyler's bar: "i want more than 25 sprites because every movement should fluent no looked lagged or choppy", and
"If the animal still looks wrong after an agent finishes, then the agent isn't finished."

## Before painting anything

1. The painting code, sheets and ledger are in the Wonderlings chat's shared folder, `/mnt/project-files/animation-pilot/hd/`
   (`code/`, `raw/`, `moves/`, `ledger.json`). If this computer doesn't have that folder, you can check art but not
   paint: say so.
2. One task owns the painting run and those files. If you aren't that task, change nothing there. Send it your findings.
3. Painting: read the ledger row first, `python3 code/ledger.py counts`, then `next`. Reviewing someone else's sheet: judge
   it first, then read the note, so it doesn't steer your eyes. Paint only `to paint` and `repaint`. The
   other states mean the picture exists, and Tyler asked for nothing to be painted twice.
4. An animal's resting sheet comes first. Every other sheet uses the finished resting picture as its reference.

## Paint

5. The order's text comes from `code/moves.py` (`order(animal, sheet)`), never from memory. An activity's movement comes
   from the K-5 plan's line for that animal; run `code/actcheck.py` before the first activity sheet.
6. What the model gets wrong, so the order must not depend on it: counts (the game places anything a child counts),
   big props over the head (draw them as their own layer), fast alternating arms (two good pictures and code),
   and pointing at an exact spot (paint one arc, the game picks the picture).
7. Stop and tell Tyler at any request to pay, verify, link a key or raise a limit. Don't press it.
8. Save the sheet at full size as `<animal>-<sheet>.webp` and mark the ledger `painted` right away.

## Check: measure, look, decide

9. Measure (about a second a sheet, several at once):

   ```bash
   HD=/mnt/project-files/animation-pilot/hd
   python3 .claude/skills/painting-animal-sheets/scripts/check_art.py sheet $HD/raw/beaker-tap.webp --out /tmp/check
   ```

   It flags empty, cut-off, crossing, mirrored, off-colour and off-size drawings and loose lines. "Nothing flagged" says
   nothing about faces and hands: half the faults found by eye were on sheets it passed.
10. Open both pictures it saves, every time: `<name>-sheet.jpg` (all 25) and `<name>-heads.jpg` (heads enlarged, with the
    reference as number 0). Know what each drawing should show: a resting sheet is 1 to 5 breathing and a blink, 6 to 10
    eyes, 11 to 15 mouths, 16 to 25 spare; for the others read `order(animal, sheet)` in `code/moves.py`. Go through all 25:
    - the beak or mouth is there on every head, the right length and shape (closed-eye drawings lose it most often)
    - two arms or wings, no third one left folded at the side; the right number of fingers, ears and legs
    - the tail, bag or badge stays on its side in every drawing that faces the viewer
    - clothes and markings are the same; glasses, hats and tufts neither shrink nor vanish
    - it is the chibi look: big head, soft shading, warm brown outline
11. Decide, and write the drawing numbers and what is wrong in the ledger note:
    - **checked**: all good, or the bad drawings aren't used (1 and 5 to 16 of a resting sheet are) or can be left out.
      One wrong mouth can borrow another drawing's: `SUB` in `code/flow.py`
    - **repair**: one or two missing steps; order only those
    - **repaint**: the resting pose, or drawings the movement can't do without, are wrong
12. Build the movement with `code/flow.py <animal> <movement>` (never two at once for one animal: they write the same
    file), then measure it and look at `<animal>-<movement>-movement.jpg`:

    ```bash
    python3 .claude/skills/painting-animal-sheets/scripts/check_art.py movement $HD/moves/beaker/beaker.json tap --out /tmp/check
    ```

    It counts different pictures and finds hops. Smeared in-betweens at fast hands and at goggles or hats going on and
    off need your eyes: leave those out in `fixes.json`, or order the missing steps.
13. Anything still wrong goes back to step 5. Hand over only what you would show Tyler, and name what you looked at.

## Example

The first `hummy-rest.webp` printed "looks mirrored: drawing 17, 22, 23, 24" and "has a loose speck or line
beside it: drawing 19, 22". By eye, drawings 5 and 25 had also lost the long beak. Verdict: repaint, with the beak's
length and side spelled out in the order. The next one passed.

`twinkle-rest.webp` printed "nothing flagged". On the heads picture, 11 has a stitched-looking mouth and every sentence
starts and ends on it; 21 has a hooked one, but nothing uses 21. Verdict: checked, once 11 borrows 1.
