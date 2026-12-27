#!/usr/bin/env python3
"""Closed-eye pictures for the Godot game that keep each animal's own look.

The painted blink frames change an animal's colours, and sometimes its body. This takes only the
closed eyes from `blink_01.webp`, matches them to the standing picture around each eye, and writes
`godot/assets/sprites/<animal>/shut_01.webp`: the standing picture with its eyes shut and nothing
else changed. Needs numpy, Pillow and scipy.

    python3 scripts/sprites/godot_blinks.py [animal ...]
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "public" / "sprites"
DST = ROOT / "godot" / "assets" / "sprites"
HEAD = 0.68  # the eyes are above this share of the picture
# Eyes set by hand where the finder takes in too much or too little: middle x, y and half width, height,
# in 220ths of the picture. An empty row means no blink: that blink frame shows another body.
BY_HAND = {
    "albert": [(92, 84, 20, 23), (147, 83, 20, 23)],
    "bea": [(57, 100, 21, 23), (104, 100, 21, 23)],
    "bluebell": [(63, 99, 21, 23), (122, 98, 21, 23)],
    "dabble": [(75, 95, 21, 24), (133, 95, 21, 24)],
    "dash": [(64, 92, 22, 24), (126, 92, 22, 24)],
    "hattie": [(78, 82, 20, 23), (128, 82, 20, 23)],
    "hummy": [(56, 87, 20, 23), (113, 84, 23, 24)],
    "inchy": [(55, 87, 22, 23), (110, 87, 22, 23)],
    "mimi": [(63, 92, 20, 22), (117, 92, 20, 22)],
    "moss": [],
    "nell": [(48, 86, 23, 25), (122, 87, 23, 25)],
    "penny": [(68, 88, 21, 24), (130, 88, 21, 24)],
    "poppy": [(73, 87, 18, 22), (141, 87, 18, 22)],
    "rhythm": [(62, 65, 31, 32), (148, 65, 31, 32)],
    "sal": [(27, 92, 21, 23), (88, 90, 21, 23)],
    "shelly": [],
}


def read(path):
    return np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)


def same_colours(shut, still, where):
    """`shut` with each colour channel's middle and spread moved to those of `still`."""
    out = shut.copy()
    for c in range(3):
        a, b = shut[..., c][where], still[..., c][where]
        out[..., c] = (shut[..., c] - a.mean()) / (a.std() + 1e-3) * b.std() + b.mean()
    return np.clip(out, 0, 255)


def eyes(still, shut):
    """A mask over the open eyes: the round spots on the face where only the lids differ."""
    h, w = still.shape[:2]
    solid = nd.binary_erosion((still[..., 3] > 250) & (shut[..., 3] > 250), iterations=3)
    change = np.abs(still[..., :3] - same_colours(shut[..., :3], still[..., :3], solid)).max(-1)
    spots = nd.binary_closing(solid & (change > 50), iterations=4) & solid
    spots = nd.binary_opening(nd.binary_fill_holes(spots), iterations=4)
    spots[int(h * HEAD) :] = False
    label, count = nd.label(spots)
    found = []
    for i in range(1, count + 1):
        spot = label == i
        ys, xs = np.nonzero(spot)
        tall, wide = np.ptp(ys) + 1, np.ptp(xs) + 1
        if spot.sum() > 0.0025 * h * w and 0.6 < tall / wide < 2.2:
            found.append((change[spot].sum(), spot))
    found = sorted(found, key=lambda f: -f[0])[:2]
    mask = np.zeros((h, w), bool)
    for _, spot in found:
        mask |= nd.binary_dilation(spot, iterations=5)
    return mask & solid, len(found)


def ellipses(shape, places):
    yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]] * 220.0 / shape[0]
    mask = np.zeros(shape, bool)
    for x, y, rx, ry in places:
        mask |= ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2 <= 1
    return mask


def join(over, under, mask):
    """`over` inside the mask, shifted smoothly so that it meets `under` at the mask's edge."""
    ys, xs = np.nonzero(mask)
    n = len(ys)
    at = np.full(mask.shape, -1)
    at[ys, xs] = np.arange(n)
    rows, cols = [np.arange(n)], [np.arange(n)]
    values = [np.full(n, 4.0)]
    edge = np.zeros((n, 3))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = at[ys + dy, xs + dx]
        rows.append(np.nonzero(j >= 0)[0])
        cols.append(j[j >= 0])
        values.append(np.full((j >= 0).sum(), -1.0))
        out = j < 0
        edge[out] += (under - over)[ys[out] + dy, xs[out] + dx]
    grid = csr_matrix((np.concatenate(values), (np.concatenate(rows), np.concatenate(cols))), (n, n))
    result = under.copy()
    result[ys, xs] = over[ys, xs] + np.stack([spsolve(grid, edge[:, c]) for c in range(3)], -1)
    return np.clip(result, 0, 255)


def make(animal):
    still, shut = read(SRC / animal / "idle_01.webp"), read(SRC / animal / "blink_01.webp")
    solid = nd.binary_erosion((still[..., 3] > 250) & (shut[..., 3] > 250), iterations=3)
    if animal in BY_HAND:
        mask, count = ellipses(solid.shape, BY_HAND[animal]) & solid, len(BY_HAND[animal])
    else:
        mask, count = eyes(still, shut)
    if count == 0:
        return 0
    lids = same_colours(shut[..., :3], still[..., :3], solid)
    out = still.copy()
    out[..., :3] = join(lids, still[..., :3], mask)
    Image.fromarray(out.round().astype(np.uint8), "RGBA").save(
        DST / animal / "shut_01.webp", "WEBP", quality=92, method=6
    )
    return count


if __name__ == "__main__":
    for name in sys.argv[1:] or sorted(d.name for d in DST.iterdir() if (d / "idle_01.webp").exists()):
        n = make(name)
        if n != 2:
            print(f"{name}: found {n} eyes")
