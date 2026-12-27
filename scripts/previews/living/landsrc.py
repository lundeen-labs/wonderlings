"""One land's layers for its living page, read the same way for every land (scripts/previews/living/build.py).

load(land) returns a LandSource: the painting (1664x928), a dry plate and a depth map (the painting itself and a flat
grey where the GPU layers have not been made yet), the water mask (R pool, G fall), the leaf mask, the spring, the
places the animals walk between (spots) and each animal's start. Word Waterfall uses its GPU layers and hand-traced
falls (scripts/previews/swap_spring_2d/water_mask.py); every other land takes its water from the motion mask's red,
kept only where the painting is a water colour and below the land's water_top (lands.json), so sky is never water.
"""
from __future__ import annotations

import json
import os
import re
import sys
from dataclasses import dataclass, field

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..", "swap_spring_2d"))
import water_mask  # noqa: E402  (Word Waterfall's traced falls)

W, H = 1664, 928  # every land painting
CONFIG = json.load(open(os.path.join(HERE, "lands.json")))
SPACING = 190  # px between the generated spots


@dataclass
class LandSource:
    land: str
    title: str
    map: Image.Image
    dry: Image.Image
    depth: Image.Image  # L
    water: Image.Image  # RGB: R pool, G fall
    fall_dir: tuple | None
    leaf: Image.Image  # the motion mask (green = leaves)
    air: np.ndarray  # bool HxW: sky, cloud, water: never ground
    spring: tuple | None
    stages: dict = field(default_factory=dict)  # place id -> (x, y)
    starts: dict = field(default_factory=dict)  # animal id -> place id


def _jungle_layers():
    pad = (576, 144)  # worldmap/journey.ts LANDSCAPE.artPad: the art inside the wide painting
    wide = Image.open(os.path.join(ROOT, "public/sprites/jungle/map_landscape_wide.webp")).convert("RGB")
    mask = Image.open(os.path.join(ROOT, "public/sprites/jungle/mask_map_landscape.webp")).convert("RGB").resize(wide.size, Image.BILINEAR)
    box = (pad[0], pad[1], pad[0] + W, pad[1] + H)
    return wide.crop(box), mask.crop(box)


def _jungle_stages() -> dict:
    src = open(os.path.join(ROOT, "worldmap/journey.ts")).read()
    block = src[src.index("export const LANDSCAPE"):]
    block = block[block.index("stages: {"):block.index("\n  },", block.index("stages: {"))]  # up to the stages' closing brace
    return {m.group(1): (int(m.group(2)), int(m.group(3))) for m in re.finditer(r"(\w+): \{ x: (\d+), y: (\d+) \}", block)}


def place_of_cast() -> dict:
    """Each guide's place, read from story/lands.ts and scienceLands.ts (the nearest place id before its cast
    line). A Jungle cast guide written as a shared base (`cast(ZEN_HANG, ...)`) is looked up in castGuides.ts."""
    src = "\n".join(open(os.path.join(ROOT, "story", f)).read() for f in ("lands.ts", "scienceLands.ts"))
    bases = dict(re.findall(r'const (\w+): CastGuide = \{\s*cast: "([a-z]+)"', open(os.path.join(ROOT, "story/castGuides.ts")).read()))
    ids = [(m.start(), m.group(1) or m.group(2)) for m in re.finditer(r'\bid: "([a-z_]+)"|jungle\("([a-z_]+)"', src)]
    out = {}
    for m in re.finditer(r'cast: "([a-z]+)"|\bcast\((\w+),', src):
        animal = m.group(1) or bases.get(m.group(2))
        if animal is None:
            continue
        prev = [i for p, i in ids if p < m.start()]
        out.setdefault(animal, prev[-1] if prev else None)
    return out


def _water_from_mask(img: Image.Image, mask: Image.Image, top: float | None) -> tuple[Image.Image, np.ndarray]:
    m = np.asarray(mask.resize((W, H), Image.BILINEAR).convert("RGB"))
    red = nd.binary_opening(m[..., 0] > 128, iterations=2)
    air = nd.binary_dilation(red, iterations=6)  # never ground, with a margin round it
    out = np.zeros((H, W, 3), np.uint8)
    if top is None:
        return Image.fromarray(out), air
    hsv = np.asarray(img.convert("HSV")).astype(float)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    watery = (hue > 150) & (hue < 230) & (sat > 0.18) & (val > 0.3)  # turquoise to blue
    yy = np.arange(H)[:, None] * np.ones((1, W))
    w = red & watery & (yy > top * H)
    w = nd.binary_closing(w, iterations=4)
    w = nd.binary_fill_holes(w)
    lab, n = nd.label(w)
    if n:
        sizes = nd.sum(w, lab, range(1, n + 1))
        w = np.isin(lab, np.where(sizes > 2500)[0] + 1)  # no puddles smaller than about 50x50 px
    out[..., 0] = (np.clip(nd.gaussian_filter(w.astype(float), 1.2), 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(out), air


def load(land: str) -> LandSource:
    cfg = CONFIG[land]
    starts = dict(cfg.get("starts", {}))
    if land == "waterfall":
        d = os.path.join(ROOT, "public/sprites/lands/waterfall")
        water, *_ = water_mask.build(d)
        img = Image.open(os.path.join(d, "map.webp")).convert("RGB")
        leaf = Image.open(os.path.join(d, "mask_map.webp")).convert("RGB")
        dry = Image.open(os.path.join(d, "dry.webp")).convert("RGB")
        depth = Image.open(os.path.join(d, "depth.webp")).convert("L")
        w = np.asarray(water)
        air = (w[..., 0] > 128) | (w[..., 1] > 128)
        stages = json.load(open(os.path.join(ROOT, "world/land-maps.json")))["waterfall"]["stages"]
        src = LandSource(land, cfg["title"], img, dry, depth, water, water_mask.build.dir, leaf, air, tuple(cfg["spring"]))
    else:
        if land == "jungle":
            img, leaf = _jungle_layers()
            stages = {k: {"x": x, "y": y} for k, (x, y) in _jungle_stages().items()}
        else:
            d = os.path.join(ROOT, "public/sprites/lands", land)
            img = Image.open(os.path.join(d, "map.webp")).convert("RGB")
            leaf = Image.open(os.path.join(d, "mask_map.webp")).convert("RGB")
            stages = json.load(open(os.path.join(ROOT, "world/land-maps.json")))[land]["stages"]
        water, air = _water_from_mask(img, leaf, cfg["water_top"])
        src = LandSource(land, cfg["title"], img, img, Image.new("L", (W, H), 128), water, None, leaf.resize((W, H)), air,
                         tuple(cfg["spring"]) if cfg.get("spring") else None)
    src.stages = {k: (v["x"], v["y"]) for k, v in stages.items()}
    for aid, place in place_of_cast().items():
        if place in src.stages:
            starts.setdefault(aid, place)
    src.starts = starts
    return src


def spots(src: LandSource) -> dict:
    """The places the animals move between: every guide's stage, then generated ground and water spots
    at least SPACING apart, kept off the frame's edges and off sky and cloud."""
    water = np.asarray(src.water)
    wet = (water[..., 0] > 128) | (water[..., 1] > 128)
    out = {k: {"x": x, "y": y, "ground": not wet[min(H - 1, y), min(W - 1, x)]} for k, (x, y) in src.stages.items()}
    taken = [(v["x"], v["y"]) for v in out.values()]
    far = lambda x, y, d: all((x - a) ** 2 + (y - b) ** 2 >= d * d for a, b in taken)  # noqa: E731
    rng = np.random.default_rng(7)  # the same spots every build
    cand = [(int(x), int(y)) for y in range(90, H - 50, 30) for x in range(70, W - 70, 30)]
    rng.shuffle(cand)
    k = 0
    for x, y in cand:
        is_water = bool(wet[y - 12:y + 13, x - 12:x + 13].all())
        is_ground = not src.air[y - 30:y + 4, x - 24:x + 25].any()  # the animal's whole footprint on land
        if (is_water or is_ground) and far(x, y, SPACING if is_ground else SPACING * 0.8):
            out[f"s{k}"] = {"x": x, "y": y, "ground": not is_water}
            taken.append((x, y))
            k += 1
    return out
