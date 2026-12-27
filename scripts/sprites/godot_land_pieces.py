#!/usr/bin/env python3
"""Lifts the moving pieces of the Godot lands out of their paintings, whole, and paints in behind them.

The first cut of the lands (2026-12-26) left the tips of some stars, petals and bees in the painting,
and lifted a few bits of rock and leaf as if they were petals. This does those pieces again from the
untouched painting in `public/sprites/lands/<id>/map.webp`: it writes `plate.webp`, `atlas.webp` and
`land.json` in `godot/assets/lands/<id>/`. A second run looks the same (only the WebP saving differs). Needs numpy, Pillow
and scipy.

    python3 scripts/sprites/godot_land_pieces.py [land ...]
    godot --headless --path godot --import

Then look at every changed land running, and take the land buttons' pictures again
(`godot/tools/land_thumbs.gd`).
"""

import json
import sys
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.signal import fftconvolve
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "public" / "sprites" / "lands"
DST = ROOT / "godot" / "assets" / "lands"
W, H = 1664, 928


@dataclass
class Cut:
    """One moving piece: found by how it differs from the smooth ground round it, or drawn as an outline."""

    name: str
    x: float
    y: float
    r: float  # a circle that holds the whole piece
    differs: float = 40.0  # how far from the ground a pixel must be, of 255
    grow: int = 7  # how much more than the piece is painted over, for its soft rim
    glow: float = 0.0  # radius of light round it that goes too
    outline: tuple = ()
    yellow: bool = False  # leaves out a comet's tail and the like
    ground: str = "copy"  # how the ground behind is made: a name in GROUNDS
    keep: bool = False  # its first picture was whole: only the ground is done again
    fill: bool = True  # False: the ground behind it is already painted
    stays: bool = False  # it moves on the spot, so it goes back where it was painted
    rim: int = 0  # map px of rim coloured from further in: petals and leaves bring a little of their old ground along. -1: the rim is as painted


@dataclass
class Land:
    cuts: list = field(default_factory=list)
    restore: list = field(default_factory=list)  # put the painting back: (x, y, rx, ry) or an outline
    drop: tuple = ()  # pieces that were bits of rock or leaf
    clear: list = field(default_factory=list)  # outlines to smooth over, with no piece lifted
    ropes: list = field(default_factory=list)  # a rope that ran behind a piece: start, middle, end
    drifts: list = field(default_factory=list)  # boxes of clouds taken out because copies of them drift by: leave these
    lose: list = field(default_factory=list)  # (piece, x, y): one of several copies taken out
    moves: list = field(default_factory=list)  # (piece, old x and y, new x and y): clouds off an island, bugs off the grass
    reset: bool = True  # start from the painting wherever the old fill was


SAIL = (
    (711, 56), (824, 181), (804, 206), (829, 233), (830, 246), (818, 239), (795, 216), (673, 99), (674, 92),
    (684, 95),
)
BOOK_ON_THE_CLIFF = (
    (1055, 514), (1055, 510), (1069, 478), (1073, 472), (1090, 476), (1104, 484), (1112, 489), (1119, 480),
    (1131, 472), (1147, 466), (1147, 471), (1156, 473), (1155, 483), (1149, 510), (1130, 519), (1112, 530),
    (1106, 532), (1099, 531), (1084, 525),
)
BOOK_ON_THE_GRASS = (
    (880, 770), (923, 723), (930, 719), (951, 731), (962, 742), (967, 756), (976, 752), (990, 751), (1005, 753),
    (1017, 757), (1019, 764), (1025, 771), (993, 819), (988, 822), (940, 811), (935, 812), (927, 809), (919, 803),
)
BIG_BEE = (
    (984, 451), (991, 453), (992, 445), (997, 446), (1002, 455), (1007, 447), (1015, 444), (1017, 449), (1021, 451),
    (1020, 458), (1012, 462), (1016, 468), (1013, 480), (1007, 479), (999, 479), (993, 475), (986, 470), (985, 462),
    (988, 457),
)
SMALL_BEE = (
    (1057, 421), (1060, 420), (1065, 424), (1070, 421), (1075, 426), (1075, 430), (1073, 434), (1069, 437),
    (1064, 438), (1059, 436), (1058, 432), (1060, 428),
)
WIND_SCRAP = ((150, 228), (196, 218), (200, 228), (176, 244), (172, 264), (164, 280), (152, 268))  # a stray wisp in the painting
# Every part of the gears that were drawn by code. The painted ones are worn metal, sunk in dust and grass: they stay
DRAWN_GEARS = ("gdisc", "gshade", "gfog", *(f"g{one}{part}" for one in "ABCDEFGH" for part in ("", "b", "s", "h")))

def star(name, x, y, r, glow, ground="night", rim=-1):
    return Cut(name, x, y, r, differs=105, glow=glow, yellow=True, stays=True, ground=ground, rim=rim)


LANDS = {
    "space": Land(
        cuts=[
            star("star0", 691, 44, 19, 30),
            star("star1", 199, 166, 33, 46),
            star("star2", 99, 295, 23, 36),
            star("star3", 865, 296, 16, 24),
            star("star4", 1584, 360, 18, 26),
            star("star5", 804, 379, 25, 34),
            star("star6", 640, 476, 14, 20),
            star("star7", 1596, 514, 16, 24),
            star("star12", 1096, 894, 14, 22),
            star("star13", 1433, 778, 30, 40, ground="smooth", rim=1),
            star("star14", 1391, 479, 28, 36),
            star("star15", 1329, 476, 12, 16),
            star("star16", 1351, 517, 16, 22),
            star("star17", 1442, 523, 18, 24),
        ],
        restore=[(1571, 797, 60, 60), (1479, 539, 34, 34), (1021, 855, 40, 40)],
        drop=("star8", "star9", "star10", "star11", "star18"),
    ),
    "sky": Land(
        clear=[WIND_SCRAP],  # the drifting copies of a cloud ran into the islands: the clouds stand still
        cuts=[
            Cut(f"petal{n}", x, y, r, rim=2)
            for n, x, y, r in (
                (7, 77, 256, 36), (22, 773, 855, 34), (20, 183, 514, 35), (12, 1616, 671, 24),
                (1, 773, 134, 25), (17, 1421, 209, 23), (6, 347, 475, 22), (9, 1440, 264, 22),
                (16, 86, 595, 22), (2, 1511, 153, 19), (13, 684, 102, 19), (4, 169, 189, 17),
                (8, 872, 249, 17), (14, 812, 198, 18), (3, 238, 172, 16), (10, 172, 373, 17),
                (19, 714, 720, 14), (15, 437, 490, 15),
            )
        ],
        drop=("cl", "petal0", "petal5", "petal11", "petal18", "petal21", "petal23"),
        restore=[(517, 890, 30, 30)],
    ),
    "grove": Land(
        drop=("leaf4",),  # it carried its dew drop with it, sideways: both stay on the plant
        drifts=[(950, 0, 1268, 124), (618, 60, 812, 142)],
        cuts=[
            Cut("bfA", 1112, 164, 52, keep=True),
            Cut("bfB", 940, 533, 48, keep=True),
            Cut("bfC", 896, 739, 50, ground="grow", keep=True),
            Cut("leaf0", 864, 254, 48),
            Cut("leaf1", 977, 190, 36, rim=2),
            Cut("leaf2", 962, 140, 32, rim=2),
            Cut("leaf3", 1215, 128, 24, rim=2),
            Cut("petal0", 189, 166, 28, rim=2),
            Cut("petal1", 622, 179, 22, rim=2),
            Cut("petal2", 799, 194, 28, rim=2),
            Cut("petal3", 722, 224, 36, rim=2),
        ],
    ),
    "town": Land(
        cuts=[
            Cut("sail", 750, 150, 110, outline=SAIL, fill=False),  # `patches/town.png` is behind it
            Cut("book0", 1106, 499, 55, outline=BOOK_ON_THE_CLIFF, stays=True, ground="smooth"),
            Cut("book1", 952, 770, 80, outline=BOOK_ON_THE_GRASS, stays=True, ground="smooth"),
        ],
        restore=[(951, 772, 96, 66), (1107, 499, 72, 54)],
        ropes=[((906, 729), (965, 755), (1023, 763))],
        reset=False,
    ),
    "canyon": Land(
        drop=DRAWN_GEARS,
        restore=[(1070, 300, 110, 90), (1100, 530, 140, 150), (645, 478, 60, 60)],
        reset=False,
    ),
    "wetlands": Land(
        restore=[(787, 119, 105, 72), (680, 116, 60, 46), (494, 73, 22, 22)],
        drop=("cloud",),  # it carried blue sky with it, so the painted cloud stays still
        moves=[  # these water bugs skated on the bank and through the reeds
            ("strider", (700, 640), (748, 640)),
            ("strider", (1010, 400), (1590, 708)),
            ("strider", (620, 560), (655, 565)),
            ("strider", (860, 470), (900, 405)),
            ("fluff", (223, 344), (305, 352)),  # with another it looked like two eyes on the log
        ],
        reset=False,
    ),
    "reef": Land(  # its pearls were taken for bubbles, and a bubble bobbed on top of each
        lose=[("bub", 1288, 675), ("bub", 1216, 730), ("bub", 1500, 738), ("bub", 1430, 700)],
        restore=[(1478, 733, 56, 38), (1282, 674, 36, 36), (1217, 734, 30, 32), (1269, 756, 18, 18), (1429, 716, 18, 18)],
        reset=False,
    ),
    "orchard": Land(
        drop=("cloud",),  # its soft puffs crossed in front of the blossom tree
        cuts=[
            Cut("bee0", 1048, 257, 24, differs=45, ground="smooth"),
            Cut("bee1", 1067, 430, 20, outline=SMALL_BEE),
            Cut("bee2", 1003, 462, 24, outline=BIG_BEE),
            Cut("bee3", 1132, 437, 24, differs=45),
            Cut("bee4", 1335, 571, 22, differs=45),
            Cut("bee5", 1507, 552, 26, differs=45),
            Cut("bee6", 1140, 763, 28, differs=45),
        ],
    ),
}


def ellipse(x, y, rx, ry):
    yy, xx = np.mgrid[0:H, 0:W]
    return ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2 <= 1


def polygon(points):
    im = Image.new("L", (W * 4, H * 4))
    ImageDraw.Draw(im).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255


def membrane(values, hole):
    """The smoothest surface through `hole` that meets `values` at its rim."""
    out = values.copy()
    ys, xs = np.nonzero(hole)
    if not len(ys):
        return out
    index = -np.ones(hole.shape, int)
    index[ys, xs] = np.arange(len(ys))
    rows, cols, vals = [], [], []
    rhs = np.zeros((len(ys), values.shape[2]))
    count = np.zeros(len(ys))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        ny, nx = ys + dy, xs + dx
        ok = (ny >= 0) & (ny < hole.shape[0]) & (nx >= 0) & (nx < hole.shape[1])
        k = np.nonzero(ok)[0]
        count[k] += 1
        j = index[ny[k], nx[k]]
        inside = j >= 0
        rows += [k[inside]]
        cols += [j[inside]]
        vals += [-np.ones(inside.sum())]
        rhs[k[~inside]] += values[ny[k[~inside]], nx[k[~inside]]]
    n = np.arange(len(ys))
    a = csr_matrix(
        (np.concatenate([count, *vals]), (np.concatenate([n, *rows]), np.concatenate([n, *cols]))),
        shape=(len(ys), len(ys)),
    )
    for c in range(values.shape[2]):
        out[ys, xs, c] = spsolve(a, rhs[:, c])
    return out


def window(mask, pad):
    ys, xs = np.nonzero(mask)
    return (
        slice(max(0, ys.min() - pad), min(H, ys.max() + pad + 1)),
        slice(max(0, xs.min() - pad), min(W, xs.max() + pad + 1)),
    )


def paint_behind(plate, hole, avoid):
    """Copies a near piece of the same picture that fits the rim of `hole`, and melts it in."""
    box = window(hole, 14)
    h = hole[box]
    here = plate[box]
    ring = nd.binary_dilation(h, iterations=9) & ~h & ~avoid[box]
    smooth = membrane(here, h)
    wy, wx = h.shape
    best = None
    reach = 260
    for top in range(max(0, box[0].start - reach), min(H - wy, box[0].start + reach) + 1, 6):
        for left in range(max(0, box[1].start - reach), min(W - wx, box[1].start + reach) + 1, 6):
            spot = (slice(top, top + wy), slice(left, left + wx))
            if avoid[spot][h].any():
                continue
            there = plate[spot]
            cost = ((there[ring] - here[ring]) ** 2).mean() + 1.2 * ((there[h] - smooth[h]) ** 2).mean()
            cost += 0.004 * np.hypot(top - box[0].start, left - box[1].start)
            if best is None or cost < best[0]:
                best = (cost, spot)
    if best is None:
        fill = smooth
    else:
        there = plate[best[1]]
        fill = there + membrane(np.where(h[..., None], 0, here - there), h)
    soft = nd.gaussian_filter(nd.binary_erosion(h, iterations=1).astype(np.float32), 1.0)[..., None]
    out = plate.copy()
    out[box] = here * (1 - soft) + fill * soft
    return out


def grow_in(plate, hole, avoid, half=7, reach=110):
    """Fills `hole` patch by patch from its rim, each patch copied from the near picture that fits it best.
    Follows Criminisi, Perez and Toyama, "Region filling and object removal" (2004)."""
    box = window(hole, reach)
    im = plate[box].copy()
    todo = hole[box].copy()
    banned = nd.binary_dilation(avoid[box] | todo, np.ones((3, 3)))
    size = 2 * half + 1
    sure = (~todo).astype(np.float64)
    # a place to copy from has no hole under the patch
    free = nd.maximum_filter(banned, size) == 0
    free[:half] = free[-half:] = False
    free[:, :half] = free[:, -half:] = False
    grey = im.mean(-1)
    source = [im[..., c].astype(np.float64) for c in range(3)]
    while todo.any():
        rim = todo & nd.binary_dilation(~todo)
        trust = nd.uniform_filter(sure, size)
        known = np.where(todo, nd.gaussian_filter(np.where(todo, 0, grey), 2), grey)
        edge = nd.maximum_filter(np.where(nd.binary_dilation(todo, iterations=2), 0, nd.gaussian_gradient_magnitude(known, 1)), 5)
        score = np.where(rim, trust * (4 + edge), -1)
        score[:half] = score[-half:] = -1
        score[:, :half] = score[:, -half:] = -1
        y, x = np.unravel_index(score.argmax(), score.shape)
        spot = (slice(y - half, y + half + 1), slice(x - half, x + half + 1))
        have = ~todo[spot]
        cost = np.zeros(todo.shape)
        flip = have[::-1, ::-1].astype(np.float64)
        for c in range(3):
            want = np.where(have, im[spot][..., c], 0)
            cost += fftconvolve(source[c] ** 2, flip, "same") - 2 * fftconvolve(source[c], want[::-1, ::-1], "same")
        yy, xx = np.ogrid[: todo.shape[0], : todo.shape[1]]
        cost += 0.5 * have.sum() * np.hypot(yy - y, xx - x)
        cost[~free] = np.inf
        sy, sx = np.unravel_index(cost.argmin(), cost.shape)
        copy = im[sy - half : sy + half + 1, sx - half : sx + half + 1]
        im[spot] = np.where(have[..., None], im[spot], copy)
        grey[spot] = im[spot].mean(-1)
        sure[spot] = np.where(have, sure[spot], trust[y, x])
        todo[spot] = False
    out = plate.copy()
    soft = nd.gaussian_filter(nd.binary_erosion(hole[box]).astype(np.float32), 1.0)[..., None]
    out[box] = plate[box] * (1 - soft) + im * soft
    return out


def smooth_over(plate, hole, _avoid):
    box = window(hole, 4)
    out = plate.copy()
    out[box] = membrane(plate[box], hole[box])
    return out


def without_dark_marks(plate, hole):
    """Copied sky can bring a small dark mark along: lift it to the sky around it."""
    ys, xs = np.nonzero(hole)
    box = np.s_[max(0, ys.min() - 20) : ys.max() + 20, max(0, xs.min() - 20) : xs.max() + 20]
    part, inside = plate[box], hole[box]
    around = np.stack([nd.median_filter(part[..., k], 25) for k in range(3)], -1)
    dark = nd.binary_dilation(inside & (part.mean(-1) < around.mean(-1) - 7), iterations=2) & nd.binary_dilation(inside, iterations=2)
    dark &= part.mean(-1) < around.mean(-1)
    soft = nd.gaussian_filter(dark.astype(np.float32), 0.8)[..., None]
    out = plate.copy()
    out[box] = np.where(dark[..., None], around, part * (1 - soft) + around * soft)
    return out


def night_behind(plate, hole, avoid):
    return without_dark_marks(paint_behind(plate, hole, avoid), hole)


GROUNDS = {"copy": paint_behind, "night": night_behind, "grow": grow_in, "smooth": smooth_over}


def hang(plate, rope):
    a, b, c = (np.array(p, float) for p in rope)
    bend = 2 * b - (a + c) / 2
    line = [tuple(4 * ((1 - t) ** 2 * a + 2 * t * (1 - t) * bend + t * t * c)) for t in np.linspace(0, 1, 40)]
    for width, colour, up in ((14, (104, 62, 34), 0), (7, (214, 160, 104), -3)):
        im = Image.new("L", (W * 4, H * 4))
        ImageDraw.Draw(im).line([(x, y + up) for x, y in line], fill=255, width=width)
        k = np.asarray(im.resize((W, H), Image.BOX), np.float32)[..., None] / 255
        plate = plate * (1 - k) + np.array(colour, np.float32) * k
    return plate


def lift(painting, cut):
    """The whole piece: how much of each pixel is the piece."""
    if cut.outline:
        return polygon(cut.outline)
    area = ellipse(cut.x, cut.y, cut.r, cut.r)
    box = window(area, 4)
    ground = membrane(painting[box], area[box])
    far = nd.gaussian_filter(np.abs(painting[box] - ground).max(-1), 0.6) * area[box] > cut.differs
    if cut.yellow:
        far &= painting[box][..., 0] - painting[box][..., 2] > 20
    labels, n = nd.label(far, np.ones((3, 3)))
    if n == 0:
        raise SystemExit(f"nothing found for {cut.name} at {cut.x}, {cut.y}")
    sizes = nd.sum(far, labels, range(1, n + 1))
    keep = nd.binary_fill_holes(nd.binary_closing(np.isin(labels, np.nonzero(sizes > 0.12 * sizes.max())[0] + 1)))
    if cut.yellow:  # a star's edge is round, and its orange rim is part of it
        keep = nd.binary_dilation(nd.gaussian_filter(keep.astype(np.float32), 1.8) > 0.48)
    full = np.zeros((H, W), np.float32)
    full[box] = nd.gaussian_filter(keep.astype(np.float32), 0.7)
    return full


def picture(painting, alpha, rim=0):
    """The piece on its own, its rim coloured from just inside so no ground shows round it."""
    box = window(alpha > 0.02, 1)
    a = alpha[box]
    core = nd.binary_erosion(a > 0.6, iterations=1)
    if rim > 0:
        core = nd.binary_erosion(core, iterations=rim) if nd.binary_erosion(core, iterations=rim).sum() > 0.2 * core.sum() else core
        a = nd.gaussian_filter(nd.binary_erosion(a > 0.5).astype(np.float32), 0.7)
    near = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
    rgb = painting[box][near[0], near[1]]
    even = np.stack([nd.gaussian_filter(rgb[..., c], 1) for c in range(3)], -1)
    rgb = painting[box] if rim < 0 else np.where(core[..., None], rgb, even)
    out = np.dstack([rgb, a * 255])
    return Image.fromarray((np.clip(out, 0, 255) + 0.5).astype(np.uint8), "RGBA"), box


def pack(pictures, path):
    x = y = row = wide = 0
    place = {}
    for name, im in sorted(pictures.items(), key=lambda k: -k[1].height):
        if x + im.width + 4 > 2048:
            x, y, row = 0, y + row, 0
        place[name] = [x + 2, y + 2, im.width, im.height]
        x += im.width + 4
        row = max(row, im.height + 4)
        wide = max(wide, x)
    sheet = Image.new("RGBA", (wide, y + row), (0, 0, 0, 0))
    for name, im in pictures.items():
        sheet.paste(im, tuple(place[name][:2]))
    sheet.save(path, quality=92, alpha_quality=100, method=6, exact=True)
    return place


def read(path):
    return np.asarray(Image.open(path).convert("RGB"), np.float32)


def redo(land_id):
    spec = LANDS[land_id]
    folder = DST / land_id
    painting = read(SRC / land_id / "map.webp")
    plate = read(folder / "plate.webp")
    data = json.loads((folder / "land.json").read_text())
    wet = nd.binary_dilation(read(folder / "mask.png")[..., :2].max(-1) > 20, iterations=3)

    alphas = {c.name: lift(painting, c) for c in spec.cuts}
    holes = []
    for c in spec.cuts:
        if not c.fill:
            continue
        hole = nd.binary_dilation(alphas[c.name] > 0.05, iterations=c.grow)
        holes.append((hole | ellipse(c.x, c.y, c.glow, c.glow) if c.glow else hole, c.ground))
    holes += [(nd.binary_dilation(polygon(p) > 0.3, iterations=2), "smooth") for p in spec.clear]

    back = np.zeros((H, W), bool)
    for spot in spec.restore:
        back |= polygon(spot) > 0.5 if len(spot) > 4 else ellipse(*spot)
    if spec.reset:
        old = nd.gaussian_filter(np.abs(plate - painting).max(-1), 1.0) > 5
        back |= nd.binary_dilation(old, iterations=5) & ~wet
    for x0, y0, x1, y1 in spec.drifts:
        back[y0:y1, x0:x1] = False
    soft = nd.gaussian_filter(back.astype(np.float32), 1.5)[..., None]
    plate = plate * (1 - soft) + painting * soft

    avoid = np.zeros((H, W), bool)
    for hole, _ in holes:
        avoid |= hole
    for hole, ground in holes:
        plate = GROUNDS[ground](plate, hole, avoid)
    for rope in spec.ropes:
        plate = hang(plate, rope)
    Image.fromarray((np.clip(plate, 0, 255) + 0.5).astype(np.uint8)).save(folder / "plate.webp", quality=93, method=6)

    sheet = Image.open(folder / "atlas.webp").convert("RGBA")
    pictures = {n: sheet.crop((x, y, x + w, y + h)) for n, (x, y, w, h) in data["atlas"].items() if n not in spec.drop}
    pinned = {p["i"] for p in data["pieces"] if (p["px"], p["py"]) != (0.5, 0.5)}
    for c in spec.cuts:
        if c.keep:
            continue
        image, box = picture(painting, alphas[c.name], c.rim)
        middle = ((box[1].start + box[1].stop) / 2, (box[0].start + box[0].stop) / 2)
        if c.name in pinned:  # it turns about a pin: keep the pin on the same spot of the picture
            for p in data["pieces"]:
                if p["i"] == c.name:
                    p["px"] = (p["x"] - box[1].start) / image.width
                    p["py"] = (p["y"] - box[0].start) / image.height
        elif c.stays:
            was = next(p for p in data["pieces"] if p["i"] == c.name)
            for p in data["pieces"]:
                if p["i"] in (c.name, "halo") and (p["x"], p["y"]) == (was["x"], was["y"]) and p is not was:
                    p["x"], p["y"] = middle
            was["x"], was["y"] = middle
        pictures[c.name] = image
    gone = {(p["x"], p["y"]) for p in data["pieces"] if p["i"] in spec.drop}
    data["pieces"] = [
        p for p in data["pieces"] if p["i"] not in spec.drop and not (p["i"] == "halo" and (p["x"], p["y"]) in gone)
    ]
    data["pieces"] = [p for p in data["pieces"] if (p["i"], p["x"], p["y"]) not in spec.lose]
    for name, old, new in spec.moves:
        for p in data["pieces"]:
            if p["i"] == name and (p["x"], p["y"]) == old:
                p["x"], p["y"] = map(float, new)
    data["atlas"] = pack(pictures, folder / "atlas.webp")
    (folder / "land.json").write_text(json.dumps(data, separators=(",", ":")))
    print(land_id, len(spec.cuts), "pieces")


if __name__ == "__main__":
    for one in sys.argv[1:] or LANDS:
        redo(one)
