#!/usr/bin/env python3
"""Swaps the small moving pictures that were drawn by code for ones the painter made, or takes them out.

Flat dragonflies, icon-like drops, outlined foam and grey page cards looked stuck on beside the paintings.
A piece may move in a land only when it is a cut-out of one of the paintings, or a soft light, mist or
speck with no outline. `LANDS` says what happens to each piece that was neither.

Run it after `godot_land_pieces.py` and before `godot_land_layers.py`. A second run changes nothing.
Needs numpy, Pillow and scipy.

    python3 scripts/sprites/godot_land_bits.py [land ...]
"""

import json
import sys
from dataclasses import dataclass, field

import numpy as np
from godot_land_pieces import DST, SRC, Cut, lift, membrane, pack, picture, read
from PIL import Image
from scipy import ndimage as nd


def light(land_id, x, y, r, whole):
    """A bubble or a star of light, without what is behind it: only how much brighter it is than its ground."""
    box = np.s_[y - r : y + r + 1, x - r : x + r + 1]
    part = read(SRC / land_id / "map.webp")[box]
    yy, xx = np.mgrid[-r : r + 1, -r : r + 1]
    ground = membrane(part, np.hypot(yy, xx) <= whole)
    more = np.clip(part - ground, 0, 255).max(-1)
    alpha = np.clip(more / max(more.max(), 1) * 1.1 - 0.06, 0, 1) * np.clip(whole + 1.5 - np.hypot(yy, xx), 0, 1)
    pale = 1 - (1 - np.clip(part, 0, 255) / 255) * 0.35
    return Image.fromarray(np.uint8(np.dstack([pale * 255, alpha * 255])), "RGBA")


def petal(x, y):
    paint = read(SRC / "orchard" / "map.webp")
    return picture(paint, lift(paint, Cut("petal", x, y, 15, differs=46)), rim=2)[0]


def borrowed(land_id, name):
    x, y, w, h = json.loads((DST / land_id / "land.json").read_text())["atlas"][name]
    return Image.open(DST / land_id / "atlas.webp").convert("RGBA").crop((x, y, x + w, y + h))


def speck():
    """A drop of spray as the paintings have them: a soft white dot."""
    yy, xx = np.mgrid[-8:9, -8:9]
    a = np.clip(1.25 - np.hypot(yy, xx) / 5.5, 0, 1)
    return Image.fromarray(np.uint8(np.dstack([np.full((17, 17, 3), (240, 250, 255)), a * a * (3 - 2 * a) * 235])), "RGBA")


# Where each new picture comes from. Butterflies are lifted whole in Discovery Grove
PICTURES = {
    "bubble": lambda: light("reef", 352, 35, 26, 21),
    "sparkle": lambda: light("space", 318, 71, 17, 15),
    "petalA": lambda: petal(696, 162),
    "petalB": lambda: petal(653, 154),
    "petalC": lambda: petal(764, 125),
    "blue": lambda: borrowed("grove", "bfC"),
    "orange": lambda: borrowed("grove", "bfA"),
    "speck": speck,
}
FLAP = [["flap", 1, 0.5, 0.0]]


@dataclass
class Bits:
    drop: tuple = ()  # taken out
    swap: dict = field(default_factory=dict)  # piece: (picture, or several in turn, and its width in map px)
    lose: list = field(default_factory=list)  # (piece, x, y): one of several taken out
    behind: tuple = ()  # drawn first, so the piece it shines round keeps its painted colours
    soften: tuple = ()  # its lumps and rim blurred away and spread out, so it reads as mist or smoke
    dim: dict = field(default_factory=dict)  # light that washed the painting out: how much of it stays
    names: dict = field(default_factory=dict)  # what a motion is called
    numbers: dict = field(default_factory=dict)  # the shader's numbers for this land: light that hid the painting


GLINT = {"glint": ("sparkle", 1.0)}
FLY = {"dfb": (("blue", "orange"), 46)}
LANDS = {
    "space": Bits(swap=GLINT, behind=("halo",), dim={"halo": 0.7}),
    "sky": Bits(swap={"fluff": ("speck", 0.3)}),
    "grove": Bits(swap=GLINT),
    "town": Bits(drop=("page", "leafpage", "steam0", "steam1", "steam2"), dim={"lamp": 0.6}, names={"pages": "Drifting books", "smoke": "Chimney smoke"}),
    "canyon": Bits(drop=("flame",), swap=GLINT, dim={"lamp": 0.65}, names={"gears": "Glinting copper gears"}),
    "wetlands": Bits(drop=("strider",), swap={**GLINT, "drop": ("speck", 5), "fluff": ("speck", 0.4)}),
    "reef": Bits(swap={**GLINT, "bub": ("bubble", 1.0)}, numbers={"glow": [8, 0.17], "caus": [0.06, 6, 250, 520]}),
    "polar": Bits(drop=("flake",), swap=GLINT, soften=("breath0", "breath1", "breath2"), numbers={"glow": [14, 0.2]}),
    "mountains": Bits(lose=[(f"steam{n}", 1335.0, 570.0) for n in range(3)], drop=("flake",), swap=GLINT, soften=("steam0", "steam1", "steam2")),
    "orchard": Bits(swap={**GLINT, "blos": (("petalA", "petalB", "petalC"), 17)}, names={"blossom": "Drifting petals"}),
    "savanna": Bits(swap=GLINT),
    "desert": Bits(swap=GLINT, soften=("wisp0", "wisp1", "wisp2"), dim={"sunny": 0.5}),
    "waterfall": Bits(
        drop=("puff0", "puff1", "puff2", "puff3", "dfw"),
        swap={**GLINT, **FLY, "drop": ("speck", 5), "bub": ("bubble", 1.0)},
        names={"mist": "Drifting mist and butterflies"},
        numbers={"glow": [6, 0.16]},
    ),
    "jungle": Bits(drop=("dfw", "lady"), swap={**GLINT, **FLY}, names={"bugs": "Fluttering butterflies"}),
    "canopy": Bits(drop=("dfw",), swap={**GLINT, **FLY}, soften=("mist0", "mist1", "mist2"), names={"bugs": "Fluttering butterflies"}),
}


def soft(image, reach=9):
    a = np.pad(np.asarray(image, np.float32), ((27, 27), (27, 27), (0, 0)))
    tone = (a[..., :3] * a[..., 3:]).sum((0, 1)) / a[..., 3].sum()
    alpha = nd.gaussian_filter(a[..., 3], reach)
    return Image.fromarray(np.uint8(np.dstack([np.broadcast_to(tone, alpha.shape + (3,)), alpha * 0.62])), "RGBA")


def tidy(land_id):
    look, folder = LANDS[land_id], DST / land_id
    data = json.loads((folder / "land.json").read_text())
    data["name"] = data["name"].replace("Mathlings", "Wonderlings")
    data["u"].update(look.numbers)
    data["loops"] = [[key, look.names.get(key, name)] for key, name in data["loops"]]
    if set((*look.drop, *look.swap, *look.soften, *look.dim)).isdisjoint(p["i"] for p in data["pieces"] if not p.get("own")):
        (folder / "land.json").write_text(json.dumps(data, separators=(",", ":")))
        return
    sheet = Image.open(folder / "atlas.webp").convert("RGBA")
    pictures = {n: sheet.crop((x, y, x + w, y + h)) for n, (x, y, w, h) in data["atlas"].items()}
    turn = {}
    for p in data["pieces"]:
        was = p["i"]
        if was not in look.swap or p.get("own"):
            continue
        names, wide = look.swap[was]
        names = (names,) if isinstance(names, str) else names
        turn[was] = turn.get(was, -1) + 1
        name = names[turn[was] % len(names)]
        new = pictures[name] = pictures.get(name) or PICTURES[name]()
        old = pictures[was]
        # a width of 1 or less is a share of the old one; more than that is map pixels
        p["s"] = round(p["s"] * wide * old.width / new.width if wide <= 1 else wide / new.width, 4)
        p.update(i=name, px=0.5, py=0.5, own=1)
        if name in ("blue", "orange"):
            p["sx"] = FLAP
    for name in look.soften:
        pictures[name] = soft(pictures[name])
    for p in data["pieces"]:
        if p["i"] in look.soften:
            p.update(s=round(p["s"] * 1.4, 4), own=1)
        if p["i"] in look.dim:
            p.update(a=[*p.get("a", []), ["k", look.dim[p["i"]]]], own=1)
    data["pieces"] = [p for p in data["pieces"] if p["i"] not in look.drop and (p["i"], p["x"], p["y"]) not in look.lose]
    data["pieces"].sort(key=lambda p: p["i"] not in look.behind)
    used = {p["i"] for p in data["pieces"]}
    moves = {p.get("loop") for p in data["pieces"]} | set(data["parts"])
    data["loops"] = [loop for loop in data["loops"] if loop[0] in moves]
    data["atlas"] = pack({n: im for n, im in pictures.items() if n in used}, folder / "atlas.webp")
    (folder / "land.json").write_text(json.dumps(data, separators=(",", ":")))
    print(land_id, "pieces from the painter:", ", ".join(sorted({p["i"] for p in data["pieces"] if p.get("own")})))


if __name__ == "__main__":
    for one in sys.argv[1:] or LANDS:
        tidy(one)
