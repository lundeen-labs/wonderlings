#!/usr/bin/env python3
"""Checks and mends the layers that make a Godot land move: its painting, water, sway and sky.

A few causes made the lands look wrong in motion, and each has one mend here:

- `snow`: painted snowflakes were smudged out over roofs and trees. The painting comes back, and only
  round flakes on smooth ground are taken out, because loose snow falls in the game.
- `dry`, `soften`, `fades` and `pour`: water that ran over trees, stopped at a straight line in the
  open sea, or met its fall in a torn line.
- `settle`: plants that bent further than they are wide, so they tore. The bend spreads to the ground
  round them and shrinks until nothing folds or stretches more than `STRETCH` allows.
- `patch`: what a big piece hides, painted again by hand: the mill behind its sails (`patches/town.png`).
- `trim`: a fringe of sky left round a cut-out.
- `sky`: holes in the sky that clouds drift through. The sky is found again by its colour.

Run it after `godot_land_pieces.py`. A second run looks the same. Needs numpy, Pillow and scipy.

    python3 scripts/sprites/godot_land_layers.py [land ...]
    python3 scripts/sprites/godot_land_layers.py --check   # changes nothing, fails when a land needs mending
    python3 scripts/sprites/godot_land_layers.py --note    # after looking: tells the tests what was taken out
    godot --headless --path godot --import
"""

import json
import sys
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from godot_land_pieces import DST, H, SRC, W, membrane, polygon
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HOLES = DST.parents[1] / "test" / "data" / "holes"
SWAY_PX = 28.0  # sway.png holds -14..14 map px in each of its first two channels
STILL = 0.50196
STRETCH = (0.5, 1.7)  # how small or big a patch of the painting may get while it sways, 1 = as painted
QUICK = 0.497  # above this in the third channel, the quick clock (flags, smoke)


@dataclass
class Sky:
    """The open sky: colours that count, a line below which there is none, and where clouds fade in."""

    hue: tuple = (175, 225)
    sat: float = 0.12
    val: float = 0.5
    below: int = H
    fade: tuple = ()
    hole: int = 900  # specks smaller than this in the sky are sky


@dataclass
class Layers:
    snow: bool = False
    dry: list = field(default_factory=list)  # outlines where nothing is water
    fades: list = field(default_factory=list)  # lines where moving water starts gradually
    widen: float = 0.0  # spread the bend this many times its own length into the ground round a plant
    still: list = field(default_factory=list)  # outlines that never sway, such as a post beside an awning
    sky: Sky | None = None
    patch: bool = False  # lay `patches/<land>.png` over the painting
    patch_at: tuple = (0, 0)
    trim: tuple = ()  # pieces whose rim still shows the sky behind them
    glow: tuple = ()  # outlines of the sky that soft glows drift through


def tip(x, y, half=8, up=6, down=34):
    """The top of a tree that stands in front of water: x, y is its tip."""
    return ((x - 3, y - up), (x + 3, y - up), (x + half + 4, y + down), (x - half - 4, y + down))


# Where the nebulae glow, clear of the planet, the comet, the decks and the hills
NIGHT_SKY = (
    ((-40, -40), (640, -40), (620, 80), (500, 42), (410, 70), (345, 140), (335, 210), (235, 285), (225, 335), (120, 345), (-40, 370)),
    ((700, -40), (1230, -40), (1190, 110), (1130, 205), (1070, 265), (1010, 245), (825, 215), (745, 225), (725, 205), (805, 130), (800, 85), (700, 85)),
    ((1620, -40), (1710, -40), (1710, 410), (1610, 415), (1520, 385), (1440, 385), (1400, 320), (1300, 255), (1480, 150)),
    ((1210, 860), (1260, 815), (1420, 735), (1530, 670), (1610, 700), (1640, 745), (1540, 765), (1450, 845), (1390, 970), (900, 970), (890, 890), (960, 825), (1020, 800), (1150, 860)),
)

LANDS = {
    "space": Layers(glow=NIGHT_SKY),
    "sky": Layers(trim=("cl",), sky=Sky(hue=(180, 218), sat=0.33, val=0.4)),
    "grove": Layers(sky=Sky(sat=0.12, val=0.55, below=200, fade=(640, 730), hole=3000)),
    "polar": Layers(
        snow=True,
        dry=[
            ((895, 176), (1078, 176), (1078, 232), (1056, 262), (900, 272)),  # a wooded hill
            *(tip(x, y) for x, y in ((969, 440), (1016, 444), (1242, 456), (1326, 422), (1360, 424), (1395, 420))),
            *(tip(x, y) for x, y in ((1566, 304), (1604, 279), (1630, 282), (1650, 270))),
        ],
    ),
    "mountains": Layers(snow=True),
    "town": Layers(patch=True, patch_at=(660, 40), trim=("sail",)),
    "canyon": Layers(still=[((1493, 636), (1550, 620), (1550, 850), (1478, 850))]),
    "reef": Layers(widen=5.0),
    "waterfall": Layers(fades=[((770, 535), (800, 518), (850, 524), (930, 536), (1000, 505), (1045, 512)), ((652, 868), (668, 876), (680, 896), (682, 928))]),
    **{name: Layers() for name in ("wetlands", "orchard", "savanna", "desert")},
    **{name: Layers() for name in ("jungle", "canopy")},
}


def painting(land_id):
    """The untouched painting. The Jungle's two maps are the middle of wider ones."""
    path = SRC / land_id / "map.webp"
    if path.exists():
        return read(path)
    name = {"jungle": "landscape", "canopy": "canopy"}[land_id]
    wide = Image.open(SRC.parent / "jungle" / f"map_{name}_wide.webp").convert("RGB")
    return np.asarray(wide.crop((576, 144, 576 + W, 144 + H)), np.float32)


def read(path):
    return np.asarray(Image.open(path).convert("RGB"), np.float32)


def save(path, pixels):
    image = Image.fromarray((np.clip(pixels, 0, 255) + 0.5).astype(np.uint8))
    image.save(path, **({"quality": 93, "method": 6} if path.suffix == ".webp" else {"optimize": True}))


def big_parts(mask, least):
    parts, n = nd.label(mask)
    return np.isin(parts, np.flatnonzero(nd.sum(mask, parts, range(1, n + 1)) >= least) + 1)


# ---------- snow


def flakes(paint, wet):
    """Round white dots with only smooth ground behind them."""
    light = paint.mean(-1)
    parts, _ = nd.label(light - nd.median_filter(light, 21) > 26)
    hole = np.zeros((H, W), bool)
    for i, at in enumerate(nd.find_objects(parts), 1):
        dot = parts[at] == i
        h, w = dot.shape
        if not 5 <= dot.sum() <= 420 or max(h, w) > 1.7 * min(h, w) + 1 or dot.sum() < 0.6 * h * w:
            continue
        box = tuple(slice(max(0, s.start - 9), s.stop + 9) for s in at)
        dot = parts[box] == i
        near = nd.binary_dilation(dot, iterations=4 if dot.sum() > 90 else 3)
        ys, xs = np.nonzero(nd.binary_dilation(near, iterations=4) & ~near)
        if len(ys) < 20:
            continue
        ring = paint[box][ys, xs]
        slope = np.c_[ys, xs, np.ones(len(ys))]
        rough = np.sqrt(((ring - slope @ np.linalg.lstsq(slope, ring, rcond=None)[0]) ** 2).mean(0)).max()
        if rough < 9 and np.ptp(paint[box][dot], axis=-1).mean() < 70:
            hole[box] |= near
    return hole & ~wet


def without_flakes(paint, wet):
    hole = flakes(paint, wet)
    soft = nd.gaussian_filter(hole.astype(np.float32), 0.8)[..., None]
    smooth = membrane(paint, hole)
    return np.where(hole[..., None], smooth, paint * (1 - soft) + smooth * soft)


# ---------- water


def soften(mask, paint, reach=26):
    """Fades the moving water out where it stops in open water, so no line shows."""
    out = mask.copy()
    wet = mask[..., 0] > 127
    rim = wet & ~nd.binary_erosion(wet, iterations=2, border_value=1)
    steep = nd.gaussian_gradient_magnitude(mask[..., 0], 1.0) > 40
    blur = np.stack([nd.uniform_filter(paint[..., k], 5) for k in range(3)], -1)
    deep = nd.distance_transform_edt(wet)
    gy, gx = np.gradient(nd.gaussian_filter(np.where(wet, deep, -nd.distance_transform_edt(~wet)), 3))
    size = np.maximum(np.hypot(gy, gx), 1e-3)
    yy, xx = np.mgrid[0:H, 0:W]

    def at(step):
        y = np.clip(yy + gy / size * step, 0, H - 1).astype(int)
        x = np.clip(xx + gx / size * step, 0, W - 1).astype(int)
        return blur[y, x]

    same = np.abs(at(7) - at(-7)).max(-1) < 26
    edge = (yy > 4) & (yy < H - 5) & (xx > 4) & (xx < W - 5)
    open_rim = big_parts(nd.binary_closing(rim & same & steep & edge, np.ones((5, 5))), 40)
    if not open_rim.any():
        return out
    k = np.clip(nd.distance_transform_edt(~open_rim) / reach, 0, 1)
    out[..., 0] = mask[..., 0] * k * k * (3 - 2 * k)
    return out


def without_slivers(mask, reach=7):
    """Takes thin slivers off a fall's outline: splashes in the painting that were taken for falling water."""
    fall = mask[..., 1] > 127
    wet = np.pad(mask[..., :2].max(-1) > 127, 30, mode="edge").astype(np.float32)
    smooth = nd.gaussian_filter(wet, reach)[30:-30, 30:-30] > 0.5
    gone = fall & ~smooth
    if not gone.any():
        return mask
    k = 1 - np.clip(nd.gaussian_filter((~nd.binary_dilation(gone, iterations=2) | smooth).astype(np.float32), 0.8), 0, 1)
    return np.dstack([mask[..., 0], mask[..., 1] * (1 - k), mask[..., 2]])


def pour(mask, plate, paint, reach=26):
    """Melts a pool into the fall it runs over, where the two met in a torn line with a shore along it."""
    wet = nd.binary_closing(np.pad(mask[..., :2].max(-1) > 127, 8, mode="edge"), iterations=3)[8:-8, 8:-8]
    lip = (nd.binary_dilation(mask[..., 0] > 127, iterations=3) & nd.binary_dilation(mask[..., 1] > 127, iterations=3)) & wet
    lip = big_parts(nd.binary_dilation(lip, iterations=3), 150)
    parts, n = nd.label(lip)
    rows = np.mgrid[0:H, 0:W][0]
    for i in range(1, n + 1):  # only the tops of falls: foam hides where they land
        here = parts == i
        pool, fall = (rows[here & (mask[..., c] > 127)].mean() for c in (0, 1))
        lip &= ~here | (fall - pool > 2)
    if not lip.any():
        return mask, plate
    near = np.clip(1.6 - nd.distance_transform_edt(~lip) / reach, 0, 1) * wet
    near = near * near * (3 - 2 * near)
    total = nd.gaussian_filter(mask[..., :2].sum(-1), 9) + 1e-3
    fall = nd.gaussian_filter(mask[..., 1], 9) / total
    body = nd.gaussian_filter(wet.astype(np.float32), 1.0) * 255
    shore = np.clip(nd.distance_transform_edt(np.pad(wet, 1, mode="edge"))[1:-1, 1:-1] / 32, 0, 1) * 255
    # Less of both on the lip itself: the painting's own water shows the bend
    calm = 1 - 0.45 * np.exp(-((nd.distance_transform_edt(~lip) / 12) ** 2))
    new = np.stack([body * (1 - fall) * calm, body * fall * calm, shore], -1)
    near = near[..., None]
    return mask * (1 - near) + new * near, plate * (1 - near) + paint * near


def fade_in(mask, lines, reach=46):
    """The water starts moving gradually along these lines, where mist or a bridge hides its edge."""
    for line in lines:
        drawn = Image.new("L", (W, H))
        ImageDraw.Draw(drawn).line(line, fill=255, width=3)
        k = np.clip((nd.distance_transform_edt(np.asarray(drawn) == 0) - 6) / reach, 0, 1)
        mask = np.dstack([mask[..., 0] * k * k * (3 - 2 * k), mask[..., 1:]])
    return mask


# ---------- sway


def clocks(land):
    return land["u"]["sway"]


GY, GX = np.mgrid[0 : H // 2, 0 : W // 2] * 2 + 1.0


def bend(sway, clock, t):
    """Where each pixel of the painting has gone at `t` seconds, as `land.gdshader` works it out."""
    turn = 2 * np.pi
    v = (sway[..., :2] / 255 - STILL) * SWAY_PX
    b = sway[..., 2] / 255
    v = np.where((v**2).sum(-1, keepdims=True) < 0.0004, 0, v)
    q = turn * ((t / clock[3]) % 1 - (b - 0.5) * 2.04)
    quick = 0.82 * np.sin(q) + 0.18 * np.sin(2 * q + 1)
    p = turn * (b * 2.04 + GX / clock[2])
    a, c = turn * ((t / clock[0]) % 1), turn * ((t / clock[1]) % 1)
    slow = (0.72 + 0.28 * np.sin(c - GX * 0.0045)) * np.sin(a - p) + 0.22 * np.sin(2 * a + p * 1.7 + GY * 0.02)
    return v * np.where(b > QUICK, quick, slow)[..., None]


def torn(sway, clock, moments=60):
    """Where the painting folds over itself or stretches too far, at any of `moments` through both clocks."""
    bad = np.zeros(sway.shape[:2], bool)
    both = np.lcm(round(clock[0] * 10), round(clock[1] * 10)) / 10
    for t in np.linspace(0, both, moments, endpoint=False):
        d = bend(sway, clock, t)
        dy, dx = np.gradient(d, 2.0, axis=0), np.gradient(d, 2.0, axis=1)
        size = (1 - dx[..., 0]) * (1 - dy[..., 1]) - dx[..., 1] * dy[..., 0]
        bad |= (size < STRETCH[0]) | (size > STRETCH[1])
    return bad


def pack(v, b):
    out = np.stack([v[..., 0] / SWAY_PX * 255 + 128, v[..., 1] / SWAY_PX * 255 + 128, b * 255], -1)
    out[np.hypot(v[..., 0], v[..., 1]) < 0.05] = (128, 128, 0)
    return np.round(np.clip(out, 0, 255))


def unpack(sway):
    return (sway[..., :2] - 128) / 255 * SWAY_PX, sway[..., 2] / 255


def widen(sway, reach):
    """Lets the ground beside a plant bend with it, fading out, so the plant's edge has room to move."""
    v, b = unpack(sway)
    size = np.hypot(v[..., 0], v[..., 1])
    quick = nd.binary_dilation((b > QUICK) & (size > 0.3), iterations=8)
    plant = (size > 1.2) & (b <= QUICK)
    far, (iy, ix) = nd.distance_transform_edt(~plant, return_indices=True)
    k = np.clip(1 - far * 2 / (reach * np.maximum(size[iy, ix], 1e-3)), 0, 1)
    k = np.where(quick, 0, k * k * (3 - 2 * k))
    spread = v[iy, ix] * k[..., None]
    v2 = np.where((np.hypot(*spread.transpose(2, 0, 1)) > size)[..., None] & ~plant[..., None], spread, v)
    v2 = np.stack([nd.gaussian_filter(v2[..., i], 2.5) for i in (0, 1)], -1)
    weight = np.where(b <= QUICK, np.hypot(v2[..., 0], v2[..., 1]) + 1e-3, 0)
    b2 = nd.gaussian_filter(np.where(plant, b, b[iy, ix]) * weight, 9) / np.maximum(nd.gaussian_filter(weight, 9), 1e-6)
    keep = quick | (b > QUICK)
    return pack(np.where(quick[..., None], v, v2), np.where(keep, b, np.clip(b2, 0, 0.49)))


def settle(sway, clock, reach):
    bad = torn(sway, clock)
    if bad.any() and reach:
        sway = widen(sway, reach)
        bad = torn(sway, clock)
    while bad.any():
        near = nd.gaussian_filter(nd.binary_dilation(bad, iterations=7).astype(np.float32), 4)
        v, b = unpack(sway)
        sway = pack(v * (1 - 0.16 * np.clip(near * 1.3, 0, 1))[..., None], b)
        bad = torn(sway, clock)
    return sway


# ---------- sky


def find_sky(plate, falls, look):
    top, low = plate.max(-1), plate.min(-1)
    spread = np.maximum(top - low, 1e-3)
    r, g, b = plate[..., 0], plate[..., 1], plate[..., 2]
    hue = 60 * np.where(top == r, ((g - b) / spread) % 6, np.where(top == g, (b - r) / spread + 2, (r - g) / spread + 4))
    sky = (hue > look.hue[0]) & (hue < look.hue[1]) & (spread / np.maximum(top, 1) > look.sat) & (top > look.val * 255)
    sky &= ~nd.binary_dilation(falls > 20, iterations=12)
    sky = np.pad(sky, 8, mode="edge")
    sky = ~big_parts(~nd.binary_closing(sky, iterations=2), look.hole)
    sky = big_parts(nd.binary_opening(sky, iterations=2)[8:-8, 8:-8], 5000).astype(np.float32)
    # A drifting cloud melts into a painted one instead of being cut off at its soft edge
    puffs = big_parts((sky < 0.5) & (low > 150) & (spread < 0.3 * top), 400)
    k = np.clip((nd.distance_transform_edt(~puffs) - 4) / 44, 0, 1)
    sky *= k * k * (3 - 2 * k)
    sky[look.below :] = 0
    if look.fade:
        k = np.clip((np.arange(W) - look.fade[0]) / (look.fade[1] - look.fade[0]), 0, 1)
        sky *= k * k * (3 - 2 * k)
    return half(nd.gaussian_filter(sky, 1.0)) * 255


def half(a):
    return a.reshape(H // 2, 2, W // 2, 2).mean((1, 3))


# ---------- pieces


def trim(picture):
    """Takes the bluish rim off a cut-out, from the outside in, and softens the new edge."""
    a = np.pad(np.asarray(picture, np.float32), ((2, 2), (2, 2), (0, 0)))
    clear = a[..., 3] < 250
    for _ in range(3):
        rim = nd.binary_dilation(clear) & ~clear
        clear |= rim & (a[..., 2] > a[..., 0] + 4)
    a[..., 3] = np.clip((nd.gaussian_filter(np.where(clear, 0, 1.0), 1.6) - 0.5) * 2.6 + 0.35, 0, 1) * 255
    return Image.fromarray(np.clip(a[2:-2, 2:-2], 0, 255).astype(np.uint8), "RGBA")


# ---------- one land


def mend(land_id):
    look = LANDS[land_id]
    folder = DST / land_id
    paint = painting(land_id)
    plate, mask = read(folder / "plate.webp"), read(folder / "mask.png")
    sway, wave = read(folder / "sway.png"), read(folder / "wave2.png")
    done = []

    if look.dry:
        gone = np.max([polygon(p) for p in look.dry], axis=0)[..., None]
        mask = mask * (1 - gone)
        plate = plate * (1 - gone) + paint * gone
        done.append("dry land")
    if look.snow:
        wet = nd.binary_dilation(mask[..., :2].max(-1) > 4, iterations=3)
        k = nd.gaussian_filter(wet.astype(np.float32), 1.5)[..., None]
        plate = plate * k + without_flakes(paint, wet) * (1 - k)
        done.append("snow")
    softer = without_slivers(fade_in(soften(mask, paint), look.fades))
    softer, poured = pour(softer, plate, paint)
    pours = poured is not plate
    plate = poured
    if np.abs(softer - mask).max() > 1 or look.dry:
        save(folder / "mask.png", softer)
        done.append("water's edge")
    if look.patch:
        patch = Image.open(Path(__file__).parent / "patches" / f"{land_id}.png")
        x, y = look.patch_at
        box = np.s_[y : y + patch.height, x : x + patch.width]
        plate[box] = paint[box]  # nothing of an older fill stays beside it
        whole = Image.fromarray(plate.astype(np.uint8))
        whole.paste(patch, look.patch_at, patch)
        plate = np.asarray(whole, np.float32)
        done.append("patch")
    if look.trim:
        atlas = Image.open(folder / "atlas.webp").convert("RGBA")
        for name in look.trim:
            x, y, w, h = json.loads((folder / "land.json").read_text())["atlas"][name]
            atlas.paste(trim(atlas.crop((x, y, x + w, y + h))), (x, y))
        atlas.save(folder / "atlas.webp", quality=92, method=6, exact=True)
        done.append("rims")
    if look.dry or look.snow or look.patch or pours:
        save(folder / "plate.webp", plate)
    for outline in look.still:
        v, b = unpack(sway)
        sway = pack(v * (1 - half(polygon(outline)))[..., None], b)
    calm = settle(sway, clocks(json.loads((folder / "land.json").read_text())), look.widen)
    if look.still or (calm != sway).any():
        save(folder / "sway.png", calm)
        done.append("sway")
    if look.sky:
        wave[..., 2] = find_sky(plate, mask[..., 1], look.sky)
        done.append("sky")
    if look.glow:
        soft = nd.gaussian_filter(np.max([polygon(p) for p in look.glow], axis=0), 11)
        wave[..., 2] = half(np.clip(soft * 2 - 1, 0, 1)) * 255
        done.append("glow")
    if look.sky or look.glow:
        save(folder / "wave2.png", wave)
    print(land_id, ", ".join(done) or "nothing to mend")


def note(land_id):
    """Writes what the approved picture hides, for the game's tests.

    0: the painting shows. 255: something was taken out here and must not come back. 128: either may be.
    Look at the land before you run this: it takes what is there now as right.
    """
    folder = DST / land_id
    plate, wet = read(folder / "plate.webp"), read(folder / "mask.png")[..., :2].max(-1) > 4
    far = np.abs(plate - painting(land_id)).max(-1)
    out = np.where(nd.binary_dilation(big_parts(far > 24, 6), iterations=5) | wet, 128, 0)
    out[big_parts(far > 40, 12) & ~nd.binary_dilation(wet, iterations=2)] = 255
    HOLES.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out.astype(np.uint8)).save(HOLES / f"{land_id}.png", optimize=True)


def check():
    """Every land, without changing it: nothing may tear while it sways."""
    bad = {}
    for land_id in LANDS:
        folder = DST / land_id
        count = int(torn(read(folder / "sway.png"), clocks(json.loads((folder / "land.json").read_text()))).sum())
        if count:
            bad[land_id] = count
    print("tears while it sways:", bad or "none")
    return not bad


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(0 if check() else 1)
    again = note if "--note" in sys.argv else mend
    for one in [a for a in sys.argv[1:] if not a.startswith("--")] or LANDS:
        again(one)
