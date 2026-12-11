"""Paint the new frames in docs/product/frame-manifest.json through the local ComfyUI (Qwen-Image), no hand drawing.

Nothing already drawn is drawn again: every frame is an edit of the animal's existing chosen base picture
(E:/tmp/sprites-raw/<id>/chosen.txt), and frames the manifest marks `reused_from` (base, blink, mouths) are skipped.
  python paint_manifest.py <ids|land|all>   draw every new frame; resumable (a frame whose file exists is skipped)
Raw output goes to E:/tmp/sprites-raw/chibi/<id>/frames/ (never into the repo).
"""
from __future__ import annotations  # allow "list[str]" style hints on every Python version in use

import argparse  # read the command line
import json  # read the manifest and the spec
import sys  # exit with a message on bad input
import time  # measure seconds per frame for the log
from pathlib import Path  # build file paths

import cast  # each species' must-keep body parts (KEEP), e.g. fins for a fish
import generate  # the ComfyUI graph builders and the poller already used for the jungle sprites

ROOT = Path(__file__).resolve().parents[2]  # the repo root, two folders above scripts/sprites
MANIFEST = json.loads((ROOT / "docs" / "product" / "frame-manifest.json").read_text(encoding="utf-8"))  # every frame
SPEC = json.loads((ROOT / "docs" / "product" / "chibi-spec.json").read_text(encoding="utf-8"))  # the 14 lands, 4 animals each
LAND_OF = {a["id"]: land["land"] for land in SPEC for a in land["animals"]}  # animal id -> its land id
OUT = generate.RAW / "chibi"  # this run's raw folder, beside (never over) the earlier renders


def pick(targets: list[str]) -> list[str]:
    """Turns the command-line words (animal ids, land ids or "all") into animal ids in spec order."""
    if targets == ["all"]:  # every animal in the manifest
        return [a["id"] for a in MANIFEST["animals"]]  # all 56, land by land
    ids: list[str] = []  # the animals asked for, in order
    for t in targets:  # each word on the command line
        if t in LAND_OF:  # an animal id
            ids.append(t)  # take it as is
        elif t in set(LAND_OF.values()):  # a land id
            ids += [a for a, land in LAND_OF.items() if land == t]  # every animal of that land
        else:  # neither: a typo, so stop rather than paint the wrong thing
            sys.exit(f"unknown animal or land: {t}")  # fail loudly
    return ids  # the animal ids to work on


def frame_prompt(animal: str, pose: str, face: str) -> str:
    """The edit prompt for one frame: keep the character, change only the pose and face the manifest names."""
    keep = cast.KEEP.get(animal, "accessories and body parts")  # species safety (fins, tentacles) where cast.py has it
    return (  # the full instruction sent to Qwen-Image-Edit
        f"Same character with exactly the same design, colors, {keep} and art style as the picture. "  # identity lock
        f"Pose: {pose.rstrip('.')}. Face: {face.rstrip('.')}. "  # what changes in this frame
        "Keep the character the same size and in the same place in the picture, the whole body inside the picture "  # no drift or cropping
        "with empty white space below the feet, the same glossy chibi cartoon style, outline and shading, "  # style lock
        "plain pure white background, only the objects named here and the character's own items, "  # props the pose names are allowed
        "no text, no letters, no captions."  # image models draw stray lettering otherwise
    )


def chosen(animal: str) -> Path:
    """The animal's existing chosen base picture; chosen.txt holds its number. Fails if there is none."""
    note = generate.RAW / animal / "chosen.txt"  # written when the base was picked (all 56 animals have one)
    if not note.exists():  # frames need one fixed base, so refuse to guess
        sys.exit(f"{animal}: no chosen base at {note}")  # fail loudly
    return generate.RAW / animal / f"base{int(note.read_text().strip())}.raw.png"  # the picked base


def paint(ids: list[str]) -> None:
    """Draws every new manifest frame of each animal as an edit of its chosen base, at SPRITE_SIDE px (768 is enough)."""
    by_id = {a["id"]: a for a in MANIFEST["animals"]}  # look up an animal's frames by id
    for animal in ids:  # one animal at a time (the GPU runs one job at a time)
        ref = chosen(animal)  # the base every frame is edited from
        out = OUT / animal / "frames"  # where this animal's new frames go
        out.mkdir(parents=True, exist_ok=True)  # make the folder on first use
        n = 0  # frame counter for the seed, so every frame of an animal gets its own seed
        for seq in by_id[animal]["sequences"]:  # expressions, gestures, idle routine, signature (and reused ones)
            for f in seq["frames"]:  # every frame in the sequence
                if f.get("reused_from"):  # already drawn (base, blink, mouths): never repaint
                    continue  # skip it
                n += 1  # next seed
                stem = f["file"].removesuffix(".webp")  # e.g. gesture2_03
                if (out / f"{stem}.cut.png").exists():  # drawn on an earlier run
                    continue  # resumable
                t = time.time()  # start the timer
                for retry in range(3):  # an all-black picture means the sampler failed; redraw on a new seed
                    files = generate.edit_image(ref, frame_prompt(animal, f["pose"], f["face"]), 7 + n + 1000 * retry,
                                                f"chibi/{animal}_{stem}", True)  # draw the edit and cut it out
                    generate.keep(files, out, stem)  # copy both pictures into the frame folder
                    if not generate.black(out / f"{stem}.raw.png"):  # a real picture came back
                        break  # done with this frame
                    print(f"{animal} {stem}: black frame, redrawing", flush=True)  # report the retry
                else:  # three black pictures in a row: the GPU or model is unhealthy
                    for kind in ("raw", "cut"):  # remove the bad files so a rerun redraws them
                        (out / f"{stem}.{kind}.png").unlink(missing_ok=True)  # delete
                    raise RuntimeError(f"{animal} {stem} came out black 3 times")  # stop loudly
                print(f"{animal} {stem}: {time.time() - t:.0f}s", flush=True)  # progress line


def main() -> None:
    """Reads the command line and paints the animals asked for."""
    ap = argparse.ArgumentParser()  # the command-line reader
    ap.add_argument("targets", nargs="+")  # animal ids, land ids or "all"
    paint(pick(ap.parse_args().targets))  # draw their new frames


if __name__ == "__main__":  # run only when called as a script
    main()  # start
