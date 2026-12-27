#!/usr/bin/env python3
"""Turns Tinker Canyon's painted gears in the Godot game.

The gears are painted from the side, half hidden by each other, by grass and by dust, so a flat cut-out
turning in place would tear or show its missing half. Instead each gear is measured on the painting (the
numbers in GEARS) and `land_gears.gdshader` turns that shape with its thickness, while everything that
gives it its look stays the painter's and stays where it was painted: the colour and light on the metal,
the hub, and the dust and grass in front of its feet. This writes, for the land:

- `gears.webp`: for each gear, the painting's metal and light over the whole wheel, and its hub (alpha);
- `plate.webp`: the painting with what is behind the gears, painted in from the gaps between their teeth;
- `front.webp`: the grass and dust in front of them;
- `land.json`: `gears`, their shapes and turns.

Run it after `godot_land_layers.py`; it does a land once. Needs numpy, Pillow, scipy.

    python3 scripts/sprites/godot_land_gears.py
"""

import json
import sys
from dataclasses import asdict, dataclass

import numpy as np
from godot_land_layers import half, painting, read, save
from godot_land_pieces import DST, H, W, polygon
from PIL import Image
from scipy import ndimage as nd

SHADOW = 62.0  # darker than this through a gear's hole is what lies behind it
TILE = 160  # each gear's own square in gears.webp


@dataclass
class Gear:
    """One painted gear, in map px. Sizes are heights; `wide` is how much narrower it is seen from the side."""

    x: float
    y: float
    wide: float
    tip: float  # radius to the end of a tooth
    root: float  # and to the foot of it
    hole: float
    eye: float  # how much narrower the hole is seen
    teeth: int
    half: float  # half a tooth's width at its foot
    top: float  # and at its end
    spokes: int
    spoke: float  # half a spoke's width
    deep: tuple  # how far the back is behind the front
    phase: float  # where one tooth points, in degrees, as painted
    turn: float  # seconds for one turn, less than 0 the other way; it has to divide 5040
    hub: tuple  # the painted hub: x, y, half its width, half its height
    lean: float = 0.0  # where one spoke points, counted from that tooth


# From back to front
GEARS = [
    Gear(1055.4, 286.2, 0.78, 56, 45, 36.5, 0.715, 14, 6.6, 4.6, 7, 3.6, (10, -0.8), -87, 12, (1054.2, 287, 11.4, 14)),
    Gear(1105.4, 331.0, 0.78, 28.5, 24, 17.6, 0.75, 13, 3.4, 2.3, 5, 2.4, (5.5, -1.6), -77, -7, (1104.0, 331.5, 5, 6.4), -23),
    Gear(1104.8, 484, 0.84, 58.5, 46.5, 34.5, 0.80, 12, 8.0, 6.0, 5, 5.2, (10.5, -2.4), -86, 12, (0, 0, 0, 0)),
    Gear(1137, 503.5, 0.80, 51.5, 41.5, 29.5, 0.71, 11, 7.4, 5.4, 5, 5.0, (11, -2.6), -84, -10, (1133.6, 502.3, 10.4, 12.4)),
    Gear(1057.5, 533.5, 0.87, 60, 48.5, 40, 0.87, 14, 7.0, 5.0, 5, 5.2, (9.5, -2.4), -92, 12, (1054.6, 534.5, 12.2, 12.4), 6),
    Gear(1049.6, 588, 0.96, 42.5, 34.5, 24.5, 0.94, 14, 5.0, 3.8, 6, 3.4, (4.0, -2.4), -96, -9, (1050.4, 590.4, 10.8, 11.4), 4),
    Gear(1122.8, 588, 0.76, 43.5, 33.5, 22.5, 0.74, 12, 5.0, 4.0, 0, 0, (6.0, -1.8), -93, 9, (1123, 586.5, 8, 8.4)),
    Gear(643.6, 476.8, 0.96, 33, 27, 19.5, 0.95, 17, 3.1, 2.7, 6, 2.6, (1.8, -2.2), -98, 10, (643.4, 477.8, 8.8, 9.2), 6),
]


def rounded(x, y, long, wide, r):
    dx, dy = np.abs(x) - long + r, np.abs(y) - wide + r
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r


def shape(g, back=0.0):
    """How far each spot of the map is from the gear's metal as painted (less than 0 is metal). The shader's sum."""
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32) + 0.5
    x, y = (xs - g.x - g.deep[0] * back) / g.wide, ys - g.y - g.deep[1] * back
    r, a = np.hypot(x, y), np.arctan2(y, x) - np.radians(g.phase)
    s = 2 * np.pi / g.teeth
    b = (a + s / 2) % s - s / 2
    tx, ty = r * np.cos(b), r * np.sin(b)
    half = g.half + (g.top - g.half) * np.clip((tx - g.root) / (g.tip - g.root), 0, 1)
    tooth = rounded(tx - (g.root - 4 + g.tip) / 2, ty * g.half / half, (g.tip - g.root + 4) / 2, g.half, 1.6)
    rim = np.maximum(np.minimum(r - g.root, tooth), g.hole - np.hypot(x * g.wide / g.eye, y))
    if not g.spokes:
        return rim, np.full_like(rim, 99)
    s = 2 * np.pi / g.spokes
    b = (a - np.radians(g.lean) + s / 2) % s - s / 2
    spoke = np.maximum(np.maximum(np.abs(r * np.sin(b)) - g.spoke, -r * np.cos(b)), r - g.hole - 1)
    return rim, spoke


def outer(g):
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32) + 0.5
    return np.hypot((xs - g.x) / g.wide, ys - g.y) - g.root


def spread(colour, known, reaches=(1.5, 3, 6, 12, 24, 48)):
    """Fills what isn't known from the nearest known colour, softly."""
    out = np.zeros_like(colour)
    left = np.ones(known.shape, np.float32)
    k = known.astype(np.float32)
    for reach in reaches:
        w = nd.gaussian_filter(k, reach)
        near = np.dstack([nd.gaussian_filter(colour[..., i] * k, reach) for i in range(3)]) / (w[..., None] + 1e-5)
        sure = np.clip(w * 6, 0, 1) * left
        out += near * sure[..., None]
        left = left - sure
    return out + near * left[..., None]


def disc(g, more=0.0):
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32) + 0.5
    return np.hypot((xs - g.x) / g.wide, ys - g.y) < g.tip + more


# What stands in front of the gears and is not dust: the tuft before the upper pair, the bush and the ledge before the lower ones
TUFT = ((1005, 300), (1030, 312), (1045, 324), (1088, 334), (1092, 352), (1005, 360))
BUSH = ((985, 590), (1012, 596), (1036, 612), (1044, 640), (985, 660))
LEDGE = ((1080, 665), (1084, 625), (1110, 606), (1150, 600), (1180, 604), (1188, 575), (1205, 555), (1220, 555), (1220, 665))
# The far gears in the dust stay as painted, still
FAR_GEARS = ((1152, 548), (1176, 536), (1205, 532), (1205, 606), (1160, 606))


def nearer(paint):
    """How much each spot of the painting lies in front of the gears."""
    r, g, b = (paint[..., i] for i in range(3))
    green = np.clip((g - np.maximum(r, b) + 6) / 12, 0, 1)
    leaves = np.maximum(polygon(TUFT), polygon(BUSH)) * green
    # the ledge is all that lies below its bright upper edge
    ledge = polygon(LEDGE) * np.clip(np.maximum((r - b - 92) / 20, (r - 222) / 12), 0, 1)
    return np.maximum(leaves, nd.gaussian_filter(np.maximum.accumulate(ledge, 0) * polygon(LEDGE), 0.7))


GAPS = (0, 1, 2, 4, 7)  # what shows between these gears' painted teeth is clearly not gear

# Where the dust in front of the lower gears gets too thick to see through: x, and the first and last y of its edge
DUST = ((985, 606, 640), (1030, 598, 632), (1060, 594, 626), (1090, 582, 616), (1120, 580, 612), (1150, 574, 608), (1180, 566, 604))


def dust():
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    x, first, last = zip(*DUST)
    top, low = np.interp(xs, x, first), np.interp(xs, x, last)
    a = np.clip((ys - top) / (low - top), 0, 1)
    a *= (xs > 975) & (xs < 1215)
    return a * a * (3 - 2 * a)


def turn_them(land_id="canyon"):
    folder = DST / land_id
    data = json.loads((folder / "land.json").read_text())
    if "gears" in data:
        print(land_id, "has its gears already")
        return
    paint, plate = painting(land_id), read(folder / "plate.webp")
    parts = [shape(g) for g in GEARS]
    backs = [[np.minimum(*shape(g, k)) for k in (0.25, 0.5, 0.75, 1.0)] for g in GEARS]
    metal = [np.minimum.reduce([rim, spoke, *back]) for (rim, spoke), back in zip(parts, backs)]
    in_front = [np.zeros((H, W), bool)]
    for one in reversed(metal[1:]):
        in_front.insert(0, in_front[0] | (one < 2))
    blades, haze = nearer(paint), dust()

    sheet = np.zeros((TILE, TILE * len(GEARS), 4), np.float32)
    for n, (g, (rim, spoke)) in enumerate(zip(GEARS, parts)):
        hub = np.zeros((H, W), np.float32)
        if g.hub[2]:
            ys, xs = np.mgrid[0:H, 0:W].astype(np.float32) + 0.5
            away = (np.hypot((xs - g.hub[0]) / g.hub[2], (ys - g.hub[1]) / g.hub[3]) - 1) * g.hub[2]
            hub = np.clip(0.5 - away / 1.4, 0, 1)
        # the flat ring alone: teeth and spokes are too thin to read the colour from
        ring = np.maximum(outer(g) + 3.5, rim + 2.0) < 0
        light = spread(paint, ring & ~in_front[n] & (blades < 0.05), (2.5, 5, 10, 20, 40))
        seen = nd.gaussian_filter((~in_front[n]).astype(np.float32), 1)
        hub *= np.clip(seen * 2 - 1, 0, 1)
        light = light * (1 - hub[..., None]) + paint * hub[..., None]
        x0, y0 = round(g.x) - TILE // 2, round(g.y) - TILE // 2
        sheet[:, n * TILE : (n + 1) * TILE] = np.dstack([light, hub * 255])[y0 : y0 + TILE, x0 : x0 + TILE]

    # behind them: what lies around, drawn in under the teeth, and the dark seen through the holes
    swept = np.logical_or.reduce([disc(g, 5) | np.roll(disc(g, 3), round(g.deep[0]), 1) for g in GEARS])
    far = (polygon(FAR_GEARS) > 0.5) & (np.minimum.reduce(metal) > 3)
    swept &= ~far
    near = blades > 0.05
    # between the painted teeth, where the gear is not
    r, g_, b = (paint[..., i] for i in range(3))
    brass = nd.binary_dilation((g_ - b > 60) & (r > 140) | (paint.min(-1) > 125) & (r - b > 35), iterations=2)
    between = np.logical_or.reduce([disc(GEARS[n], 5) for n in GAPS]) & (np.minimum.reduce(metal) > 3) & ~brass
    for n, g in enumerate(GEARS):
        if n not in GAPS:
            between &= ~disc(g, 5) & ~np.roll(disc(g, 3), round(g.deep[0]), 1)
    behind = spread(paint, (~swept | between) & ~near)
    holes = np.logical_or.reduce([outer(g) + g.root < g.hole + 3 for g in GEARS])
    dark = spread(paint, holes & (paint.mean(-1) < SHADOW), (3, 6, 12, 24, 48))
    k = np.clip(nd.gaussian_filter(holes.astype(np.float32), 1.5), 0, 1)[..., None]
    behind = behind * (1 - k) + dark * k
    k = nd.gaussian_filter((swept & ~between).astype(np.float32), 0.8)[..., None]
    plate = plate * (1 - k) + behind * k

    front = np.zeros((H, W, 4), np.float32)
    cloud = spread(paint, (haze > 0.5) & ~nd.binary_dilation(near, iterations=6) & (np.minimum.reduce(metal) > 3))
    # only as far as the gears reach; past them the painting is already whole
    reach = np.clip(nd.gaussian_filter(nd.binary_dilation(swept, iterations=5).astype(np.float32), 2), 0, 1)
    a = np.maximum(blades, haze) * reach
    own = np.maximum(blades, 1 - nd.gaussian_filter(swept.astype(np.float32), 1.5))[..., None]
    # the soft rim of a leaf or a rock keeps its colour, not that of the metal it was painted against
    rim = spread(paint, blades > 0.7, (0.8, 1.5, 3, 6))
    solid = np.clip(blades / 0.7, 0, 1)[..., None]
    nearest = paint * solid + rim * (1 - solid)
    dusty = (haze / np.maximum(a, 0.01)).clip(0, 1)[..., None] * (1 - blades[..., None])
    front[..., :3] = nearest * (1 - dusty) + (cloud * (1 - own) + paint * own) * dusty
    front[..., 3] = a * 255
    # the tuft and the bush in front hold still, so the grass they grow from does too
    sway = read(folder / "sway.png")
    calm = half(np.clip(nd.gaussian_filter(nd.binary_dilation(a > 0.05, iterations=6).astype(np.float32), 4) * 1.4, 0, 1))
    sway[..., :2] = 128 + (sway[..., :2] - 128) * (1 - calm[..., None])

    ys, xs = np.nonzero(a > 0.004)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1

    data["gears"] = [asdict(g) | {"tile": n * TILE} for n, g in enumerate(GEARS)]
    data["front"] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
    save(folder / "plate.webp", plate)
    save(folder / "sway.png", sway)
    for name, pixels in (("gears.webp", sheet), ("front.webp", front[y0:y1, x0:x1])):
        Image.fromarray(np.uint8(pixels.clip(0, 255) + 0.5), "RGBA").save(folder / name, quality=95, alpha_quality=100, method=6, exact=True)
    (folder / "land.json").write_text(json.dumps(data, separators=(",", ":")))
    print(land_id, len(GEARS), "gears turn")


if __name__ == "__main__":
    turn_them(*sys.argv[1:])
