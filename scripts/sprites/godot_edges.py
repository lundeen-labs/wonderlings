#!/usr/bin/env python3
"""Finishes two animals that their own frame cut off: Albert's wing tip and Sal's cheek line.

Moves each animal over to make room and draws the missing end, in the still picture and in the one with
closed eyes. Run it after `godot_blinks.py albert sal`. It starts from the untouched picture, so a
second run changes nothing. Needs numpy and Pillow.

    python3 scripts/sprites/godot_edges.py
"""

import sys

import numpy as np
from godot_blinks import DST, SRC, make
from PIL import Image, ImageDraw

BIG = 8  # drawn this many times larger, then shrunk
LINE = (58, 27, 20)
LIGHT = (222, 184, 158)

# Albert's three cut feathers, from the front one back: outline past the cut, in pixels of the picture
FEATHERS = (
    (((258, 146.5), (264, 148), (267.5, 149.6), (263, 154), (257, 157)), (134, 118, 122), False),
    (((257, 129.2), (264, 127.4), (270, 127.2), (268, 133), (263, 140), (256, 143)), (128, 110, 114), True),
    (((256, 114), (264, 105.5), (269, 100.5), (274.5, 97), (273, 106), (269.5, 116), (264, 123.5), (256, 127)), (152, 130, 126), True),
)


def shifted(name, frame, by):
    picture = Image.open(DST / name / f"{frame}.webp").convert("RGBA")
    out = Image.new("RGBA", picture.size)
    out.paste(picture, (by, 0))
    return out


def wing(picture, by):
    """The feathers behind the cut edge, with the animal's own line and light."""
    w, h = picture.size
    under = Image.new("RGBA", (w * BIG, h * BIG))
    pen = ImageDraw.Draw(under)
    for points, fill, lit in reversed(FEATHERS):
        shape = [((x + by) * BIG, y * BIG) for x, y in points]
        pen.polygon(shape, fill=(*fill, 255))
        pen.line([*shape, shape[0]], fill=(*LINE, 255), width=int(2.6 * BIG), joint="curve")
        for x, y in shape:
            r = 1.3 * BIG
            pen.ellipse((x - r, y - r, x + r, y + r), fill=(*LINE, 255))
        if lit:
            tip = max(range(len(shape)), key=lambda i: shape[i][0])
            pen.line([(x - 0.4 * BIG, y + 2.1 * BIG) for x, y in shape[:tip]], fill=(*LIGHT, 200), width=int(1.0 * BIG))
    under = under.resize((w, h), Image.LANCZOS)
    cut = picture.crop((0, 0, w + by, h))
    under.alpha_composite(cut)
    return under


def cheek(picture, by):
    """Sal's outline where it ran out of the frame: a smooth curve through the line above and below."""
    a = np.asarray(picture)[..., 3] > 128
    rows = np.flatnonzero(a[:, by])  # rows that touched the old edge
    top, bottom = rows.min() - 5, rows.max() + 5
    first = lambda y: np.flatnonzero(a[y])[0]  # noqa: E731
    mid, reach = (top + bottom) / 2, 2.4
    under = Image.new("RGBA", (picture.width * BIG, picture.height * BIG))
    pen = ImageDraw.Draw(under)
    ys = np.linspace(top, bottom, 60)
    ends = np.interp(ys, [top, bottom], [first(top), first(bottom)])
    bow = (1 - ((ys - mid) / (mid - top)) ** 2) * (ends.mean() - by + reach)
    pen.line([((x - b + 1.6) * BIG, y * BIG) for x, b, y in zip(ends, bow, ys)], fill=(*LINE, 255), width=int(3.4 * BIG), joint="curve")
    under = under.resize(picture.size, Image.LANCZOS)
    under.alpha_composite(picture)
    return under


def main():
    for name, by, finish in (("albert", -13, wing), ("sal", 6, cheek)):
        Image.open(SRC / name / "idle_01.webp").save(DST / name / "idle_01.webp", lossless=True)
        make(name)
        for frame in ("idle_01", "shut_01"):
            finish(shifted(name, frame, by), by).save(DST / name / f"{frame}.webp", quality=95, method=6)
        print(name, "finished")


if __name__ == "__main__":
    sys.exit(main())
