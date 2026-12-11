"""Paint the landscape pieces in docs/product/landscape-plan.json through the local ComfyUI, reusing the existing maps.

Two kinds of work, both resumable (a file that already exists is skipped):
  layers   each land's 5 depth layers (sky, far, mid, near, front), cut by Qwen-Image-Edit out of the land's
           EXISTING painted map, so nothing is repainted; the game scrolls them at different speeds
  sprites  the small new elements the paintings do not contain (a bug, a fish, a cloud), each drawn once;
           shared ones serve every land
  python paint_landscape.py <land ...|all> [--only layers|sprites]
Raw output goes to E:/tmp/sprites-raw/landscape/ (never into the repo).
"""
from __future__ import annotations  # allow "list[str]" style hints on every Python version in use

import argparse  # read the command line
import json  # read the landscape plan
import time  # measure seconds per picture for the log
from pathlib import Path  # build file paths

import generate  # the ComfyUI graph builders, poller and cut-out helpers already used for the sprites

ROOT = Path(__file__).resolve().parents[2]  # the repo root, two folders above scripts/sprites
PLAN = json.loads((ROOT / "docs" / "product" / "landscape-plan.json").read_text(encoding="utf-8"))  # layers, loops, sprites
OUT = generate.RAW / "landscape"  # raw output folder, outside the repo
STYLE = "glossy chibi storybook cartoon style, soft outline and gentle shading, plain pure white background, no text"  # shared look for new elements


def stem(file: str) -> str:
    """Turns a plan file name like lands/jungle/bug.webp into the raw stem lands/jungle/bug."""
    return file.removesuffix(".webp")  # drop the shipped extension; raw files are PNG


def done(path_stem: str) -> bool:
    """True when this piece was already drawn on an earlier run, so it is skipped."""
    return (OUT / f"{path_stem}.cut.png").exists()  # the cut-out file is written last, so it marks completion


def draw_layer(land: str, layer: dict) -> None:
    """Cuts one depth layer out of the land's existing map with an edit, kept at the map's wide shape."""
    s = f"lands/{land}/layer_{layer['layer']}"  # e.g. lands/jungle/layer_far
    if done(s):  # already drawn
        return  # resumable
    t = time.time()  # start the timer
    files = generate.edit_image(ROOT / layer["source"], layer["edit_prompt"], 11, f"land/{land}_{layer['layer']}", True,
                                size=generate.BG_EDIT)  # edit the existing painting, wide, with a cut-out
    generate.keep(files, (OUT / s).parent, Path(s).name)  # copy raw and cut-out into the raw folder
    print(f"{s}: {time.time() - t:.0f}s", flush=True)  # progress line


def draw_sprite(file: str, prompt: str) -> None:
    """Draws one new small element on white and cuts it out; skipped if it exists."""
    s = stem(file)  # raw stem of this element
    if done(s):  # already drawn (a shared element is drawn once for every land)
        return  # resumable
    t = time.time()  # start the timer
    files = generate.text_to_image(f"{prompt.rstrip('.')}, single isolated element, {STYLE}", 31, 1024, 1024,
                                   f"land/{s.replace('/', '_')}", True)  # draw it and cut it out
    generate.keep(files, (OUT / s).parent, Path(s).name)  # copy raw and cut-out into the raw folder
    print(f"{s}: {time.time() - t:.0f}s", flush=True)  # progress line


def sprites_of(land: dict) -> list[dict]:
    """Every new element a land's loops and background motions name that has its own prompt (shared ones have none here)."""
    return [sp for item in land["loops"] + land["background"] for sp in item.get("sprites", []) if sp.get("prompt")]  # land-specific elements


def main() -> None:
    """Reads the command line and draws the asked lands' layers and elements, shared elements first."""
    ap = argparse.ArgumentParser()  # the command-line reader
    ap.add_argument("lands", nargs="+")  # land ids or "all"
    ap.add_argument("--only", choices=["layers", "sprites"])  # draw just one kind
    a = ap.parse_args()  # parse
    lands = [l for l in PLAN["lands"] if a.lands == ["all"] or l["land"] in a.lands]  # the lands to work on
    used = {sp["file"] for l in lands for item in l["loops"] + l["background"] for sp in item.get("sprites", [])}  # every element these lands reference
    if a.only != "layers":  # elements are wanted
        for sp in PLAN["shared_sprites"]:  # shared elements, drawn once
            if sp["file"] in used:  # only the ones these lands use
                draw_sprite(sp["file"], sp["prompt"])  # draw it
    for land in lands:  # land by land
        if a.only != "sprites":  # layers are wanted
            for layer in land["layers"]:  # sky, far, mid, near, front
                draw_layer(land["land"], layer)  # cut it from the existing map
        if a.only != "layers":  # elements are wanted
            for sp in sprites_of(land):  # this land's own elements
                draw_sprite(sp["file"], sp["prompt"])  # draw it


if __name__ == "__main__":  # run only when called as a script
    main()  # start
