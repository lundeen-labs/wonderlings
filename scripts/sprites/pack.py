"""Align the rendered frames and export them as the WebP sprites the app plays.

Each frame was drawn by editing the animal's base picture, so the character can drift a few pixels
between frames. Played in sequence that drift reads as jitter, so every frame is registered to the
base: its feet line (the lowest opaque row) and the horizontal centre of its lower body are moved
onto the base's, and one scale per animal (the base's height filling 80% of the square) is applied
to every frame. The result is a 264 px square WebP with transparency, twice the largest size the app
draws (132 px), so it stays sharp on a tablet.

The idle breathing loop is not drawn by the model at all: its four frames are the base picture itself,
stretched upward from the feet by 0, 1.2, 2.2 and 1.2%, so the breath can never change the pose or
drop a prop (it did for five animals before 2026-10-17).

Usage:
  python scripts/sprites/pack.py animal beaker
  python scripts/sprites/pack.py background grove   # the scene's 4 sunbeam frames
  python scripts/sprites/pack.py world grove scene_number_meadow_1   # a designed scene's 4 light frames
  python scripts/sprites/pack.py masks all   # the motion masks the living painting animates

The chibi repaint (docs/product/chibi-repaint.md):
  python scripts/sprites/pack.py animal beaker --chibi    # frames from SPRITE_RAW (default E:/tmp/sprites-chibi), with
  python scripts/sprites/pack.py mouths beaker --chibi    # the idle routine (routine_NN) and signature action (signature_NN)
  python scripts/sprites/pack.py animal beaker --chibi --out E:/tmp/sprites-chibi/_packed   # a review copy, not the app's
  python scripts/sprites/pack.py world grove chibi_background_grove_1   # a painting whose stem starts chibi_ is read from
  python scripts/sprites/pack.py land reef                              # the chibi folder by itself (land-maps.json names it)
Nothing is written to public/sprites unless one of these commands is run (with no --out).
"""

import argparse
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402
from generate import CHIBI_RAW, FRAMES, REF_FILL, raw_root  # noqa: E402

RAW = raw_root(chibi=False)  # E:/tmp/sprites-raw, or SPRITE_RAW; --chibi switches to the repaint's folder
OUT = Path(__file__).resolve().parents[2] / "public" / "sprites"  # the app's sprites; --out packs a review copy elsewhere
CHIBI = False  # --chibi: the repaint's sequences (chibi.py), with the idle routine and the signature action


def sequences(animal: str) -> dict[str, list[str]]:
    """The sequences to pack: the repaint's (chibi.py) with --chibi, else the shipped set (cast.py)."""
    if CHIBI:
        import chibi

        return chibi.sequences(animal)
    return cast.sequences(animal)


def raw_for(stem: str) -> Path:
    """The raw folder a painting lives in: the repaint's for a chibi_ stem, so land-maps.json can name either kind."""
    return Path(os.environ.get("SPRITE_RAW") or CHIBI_RAW) if stem.startswith("chibi_") else RAW


def chosen_number(src: Path) -> str:
    """The chosen base's number: the first line of <animal>/chosen.txt (repaint.py's auto-choose adds a second line saying
    the pick was automatic), or 0 when nothing is chosen."""
    f = src / "chosen.txt"
    lines = f.read_text(encoding="utf-8").strip().splitlines() if f.exists() else []
    return lines[0].strip() if lines and lines[0].strip() else "0"


SIZE = 264
# The idle loop: the base stretched upward from its feet line by these amounts, one per frame.
BREATH = (0.0, 0.012, 0.022, 0.012)
FILL = 0.80  # the base picture's height as a share of the square
FEET = 0.93  # where the feet line sits, from the top


def anchor(im: Image.Image) -> tuple[float, float, float]:
    """(centre x of the body, feet line y, opaque height) of an RGBA image."""
    a = np.asarray(im.getchannel("A"), dtype=np.float32) / 255.0
    rows = np.where(a.max(axis=1) > 0.5)[0]
    cols = np.where(a.max(axis=0) > 0.5)[0]
    top, bottom = rows.min(), rows.max()
    height = bottom - top + 1
    width = cols.max() - cols.min() + 1
    if width > height * 1.05:
        # Wide reclining poses (e.g., lounging sloth): centre on full silhouette so the head never clips x=0.
        cx = float((cols.min() + cols.max()) / 2.0)
    else:
        band = a[int(bottom - height * 0.3) : bottom + 1]
        xs = np.arange(a.shape[1], dtype=np.float32)
        cx = float((band.sum(axis=0) * xs).sum() / max(band.sum(), 1e-6))
    return cx, float(bottom), float(height)


def base_scale(im: Image.Image, bh: float) -> float:
    """Uniform scale keeping upright bases at FILL height and wide reclining bases within 90% width."""
    a = np.asarray(im.getchannel("A"), dtype=np.float32) / 255.0
    cols = np.where(a.max(axis=0) > 0.5)[0]
    bw = float(cols.max() - cols.min() + 1)
    return min(SIZE * FILL / bh, SIZE * 0.90 / bw)


def place(im: Image.Image, scale: float, cx: float, feet: float) -> Image.Image:
    w, h = im.size
    small = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    canvas.alpha_composite(small, (round(SIZE / 2 - cx * scale), round(SIZE * FEET - feet * scale)))
    return canvas


def clean(im: Image.Image) -> Image.Image:
    """Drop faint halo pixels the cut-out leaves at the edge (alpha under 6%)."""
    r, g, b, a = im.split()
    a = a.point(lambda v: 0 if v < 16 else v)
    return Image.merge("RGBA", (r, g, b, a))


def head(im: Image.Image) -> tuple[float, float, float]:
    """(centre x, top y, width) of the head: the median opaque row span in the band 8-28% of the way
    down from the top of the figure. Feet and tails leave the picture when an edit drifts larger, but
    the head is always drawn whole, so it is the stable landmark to register on."""
    a = np.asarray(im.getchannel("A")) > 128
    rows = np.where(a.any(axis=1))[0]
    top, bottom = rows.min(), rows.max()
    h = bottom - top + 1
    spans = []
    for y in range(int(top + 0.08 * h), int(top + 0.28 * h) + 1):
        xs = np.where(a[y])[0]
        if len(xs):
            spans.append((xs.min(), xs.max()))
    left = float(np.median([l for l, _ in spans]))
    right = float(np.median([r for _, r in spans]))
    return (left + right) / 2, float(top), right - left + 1


def pack_animal(animal: str, seqs: dict | None = None) -> None:
    """Register and export `animal`'s frames into public/sprites/<animal>/: the core sequences, or only `seqs`
    ({name: phrases}) when given (pack_extras passes the extended library). Prints RE-ROLL lines for bad frames."""
    src = RAW / animal
    chosen = chosen_number(src)
    base = clean(Image.open(src / f"base{chosen}.cut.png").convert("RGBA"))
    bcx, bfeet, bh = anchor(base)
    hx, htop, hw = head(base)
    scale = base_scale(base, bh)
    dest = OUT / animal
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    problems: list[str] = []
    for seq, phrases in (seqs if seqs is not None else sequences(animal)).items():  # core sequences unless told otherwise
        if seq == "mouth":
            continue  # packed by pack_mouths
        for i in range(1, len(phrases) + 1):
            p = dest / f"{seq}_{i:02d}.webp"
            if seq == "idle":
                out = breathe(base, scale, bcx, bfeet, BREATH[(i - 1) % len(BREATH)])
            else:
                f = src / FRAMES / f"{animal}_{seq}_{i:02d}.cut.png"
                im = clean(Image.open(f).convert("RGBA"))
                problems += [f"{f.name}: {why}" for why in faults(im)]
                fx, ftop, fw = head(im)
                # Registration on the head: an edit can redraw the whole picture a little larger or
                # smaller and shifted, so each frame is rescaled until its head is the base's width and
                # moved so its head sits where the base's head sits. The frame is drawn from the base
                # shrunk onto a smaller canvas, so the expected ratio is the base side over the drawn
                # base's side. The edit model draws a frame up to about 1.4 times larger than its
                # reference (Atlas's heads measured 1.33 times on 2026-10-17), so the measured head is
                # trusted anywhere from 0.55 to 1.4 of that; only a head far outside it (turned away, an
                # arm across the band) falls back to the expected ratio.
                expect = base.width / (im.width * REF_FILL)
                k = hw / fw if 0.55 < (hw / fw) / expect < 1.4 else expect

                def tall(o: Image.Image) -> float:
                    """The packed figure's height against the packed base's."""
                    return anchor(o)[2] / (bh * scale)

                out = place_head(im, scale * k, fx, ftop, hx * scale, htop * scale, bcx * scale, bfeet * scale)
                # Wings or a prop raised above the head fill the band the head is measured in, so the
                # frame registers far too small or too large (Echo's spread wings packed at 30% of his
                # height). Such a frame falls back to the expected scale, stood on the base's feet line:
                # its head cannot be found, but its feet can, and its height says when to.
                if not 0.75 < tall(out) < 1.35:
                    acx, afeet, _ = anchor(im)
                    big = Image.new("RGBA", (SIZE * 3, SIZE * 3), (0, 0, 0, 0))
                    sm = im.resize((max(1, round(im.width * scale * expect)), max(1, round(im.height * scale * expect))), Image.LANCZOS)
                    big.paste(sm, (round(SIZE + SIZE / 2 - acx * scale * expect), round(SIZE + SIZE * FEET - afeet * scale * expect)), sm)
                    out = fit(big)
                    k = expect
                # Strict body-height consistency guard so shrunken or swollen action frames rescale smoothly
                # about the grounded feet point to match idle height within ~12%.
                cur_h = tall(out)
                if 0.45 < cur_h < 0.88 or 1.12 < cur_h < 1.6:
                    acx, afeet, _ = anchor(im)
                    adj = k * (1.0 / cur_h)
                    out = place_head(im, scale * adj, fx, ftop, hx * scale, htop * scale, bcx * scale, bfeet * scale)
                    if not 0.82 < tall(out) < 1.22:
                        big = Image.new("RGBA", (SIZE * 3, SIZE * 3), (0, 0, 0, 0))
                        sm = im.resize((max(1, round(im.width * scale * adj)), max(1, round(im.height * scale * adj))), Image.LANCZOS)
                        big.paste(sm, (round(SIZE + SIZE / 2 - acx * scale * adj), round(SIZE + SIZE * FEET - afeet * scale * adj)), sm)
                        out = fit(big)
                    print(f"  SCALE-FIX {f.name}: {cur_h:.0%} -> {tall(out):.0%} of base")
                # The base's own height, measured on the packed frame, against the base's: a frame
                # still far off (a head measured wrongly and no fallback possible) is drawn again.
                if not 0.6 < tall(out) < 1.6:
                    problems.append(f"{f.name}: drawn at {tall(out):.0%} of the base's height")
            out.save(p, "WEBP", quality=82, method=6)
            total += p.stat().st_size
        # Frames left over from an earlier, longer pack of this sequence (a shortened length_s) would be played on.
        for old in dest.glob(f"{seq}_[0-9][0-9].webp"):
            if int(old.stem.rsplit("_", 1)[1]) > len(phrases):
                old.unlink()
    print(f"{animal}: {total // 1024} KB")
    for line in problems:
        print(f"  RE-ROLL {line}")


def breathe(base: Image.Image, scale: float, bcx: float, bfeet: float, stretch: float) -> Image.Image:
    """The base laid out like every frame, stretched upward from its feet line by `stretch`."""
    w, h = base.size
    small = base.resize((max(1, round(w * scale)), max(1, round(h * scale * (1 + stretch)))), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(small, (round(SIZE / 2 - bcx * scale), round(SIZE * FEET - bfeet * scale * (1 + stretch))), small)
    return canvas


def faults(im: Image.Image) -> list[str]:
    """What is wrong with a raw frame that registration cannot fix, so it must be drawn again: the
    body touching the canvas edge (cut off), or a white cut-out remnant over 1,500 px."""
    a = np.asarray(im.getchannel("A")) > 128
    out = []
    if a[-1].sum() > 20:
        out.append("cut off at the bottom")
    if a[:, 0].sum() > 20 or a[:, -1].sum() > 20 or a[0].sum() > 20:
        out.append("touches a side or the top")
    rgb = np.asarray(im.convert("RGB")).astype(int)
    white = a & (rgb.min(axis=2) > 235)
    if white.sum() > 1500:
        from scipy import ndimage

        # A remnant of the white background touches the transparent area directly; white that belongs
        # to the character (Beaker's coat, eye highlights) sits inside its dark outline.
        edge = ndimage.binary_dilation(~a, iterations=2)
        lab, n = ndimage.label(white)
        sizes = np.bincount(lab.ravel())
        touching = np.unique(lab[edge & white])
        # The thin white rim some frames draw round the outline measures up to about 1,000 px; the
        # remnants the audit found were 1,880 to 11,695 px.
        if any(sizes[k] > 1500 for k in touching if k):
            out.append("white cut-out remnant")
    return out


def place_head(im, s, fx, ftop, bhx, bhtop, bcx, bfeet) -> Image.Image:
    """Scale by s, then put the frame's head (fx, ftop) on the base head's spot in the base layout
    (the base is laid out with its lower-body centre at the middle and its feet on the FEET line).
    Drawn on a canvas three squares wide, so `fit` can see what would fall outside the square."""
    w, h = im.size
    small = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    big = Image.new("RGBA", (SIZE * 3, SIZE * 3), (0, 0, 0, 0))
    ox = SIZE + SIZE / 2 - bcx + bhx - fx * s
    oy = SIZE + SIZE * FEET - bfeet + bhtop - ftop * s
    big.paste(small, (round(ox), round(oy)), small)
    return fit(big)


# The gap kept between a figure and the edge of its square, in pixels.
MARGIN = 3


def fit(big: Image.Image) -> Image.Image:
    """The middle square of `big`. When the figure reaches past it (wings spread wide, a bamboo bundle
    held over the head: Echo's and Atlas's celebrations were cut off on 2026-10-17), the whole figure
    is shrunk about its feet until it fits, so it stays standing on the same spot."""
    a = np.asarray(big.getchannel("A")) > 16
    rows, cols = np.where(a.any(axis=1))[0], np.where(a.any(axis=0))[0]
    if not len(rows):
        return big.crop((SIZE, SIZE, 2 * SIZE, 2 * SIZE))
    x0, x1, y0, y1 = cols.min() - SIZE, cols.max() - SIZE, rows.min() - SIZE, rows.max() - SIZE
    fx, fy = SIZE / 2, SIZE * FEET
    k = 1.0
    if x0 < MARGIN:
        k = min(k, (fx - MARGIN) / (fx - x0))
    if x1 > SIZE - 1 - MARGIN:
        k = min(k, (SIZE - 1 - MARGIN - fx) / (x1 - fx))
    if y0 < MARGIN:
        k = min(k, (fy - MARGIN) / (fy - y0))
    if y1 > SIZE - 1 - MARGIN:
        k = min(k, (SIZE - 1 - MARGIN - fy) / max(y1 - fy, 1e-6))
    if k < 1.0:
        n = round(SIZE * 3 * k)
        small = big.resize((n, n), Image.LANCZOS)
        cx, cy = SIZE + fx, SIZE + fy  # the feet point, in big's coordinates, stays put
        out = Image.new("RGBA", big.size, (0, 0, 0, 0))
        out.paste(small, (round(cx - cx * k), round(cy - cy * k)), small)
        big = out
    return big.crop((SIZE, SIZE, 2 * SIZE, 2 * SIZE))


def pack_background(scene: str) -> None:
    src = RAW / "background" / scene / FRAMES
    dest = OUT / "jungle"
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    for i in range(1, 5):
        im = Image.open(src / f"sunbeams_{i:02d}.raw.png").convert("RGB")
        if im.width < im.height * 3 // 2:
            raise SystemExit(f"{scene} sunbeams {i} is {im.width}x{im.height}: a background must stay wide, re-render it")
        im.thumbnail((1600, 1600), Image.LANCZOS)
        p = dest / f"{scene}_{i:02d}.webp"
        im.save(p, "WEBP", quality=78, method=6)
        total += p.stat().st_size
    print(f"{scene}: 4 sunbeam frames, {total // 1024} KB")


# The 4 sunbeam phases made in code from one painting (normal, brighter, peak, returning), so the light
# can change while the composition never does.
LIGHT = (1.0, 1.04, 1.08, 1.04)


def pack_world(variant: str, painting: str) -> None:
    """One of the designed world paintings (sprites-raw/world/<painting>.raw.png) as the 4 light frames of
    a jungle scene: `journey` (every screen off the map) or a region's place (grove, pond, cliffs, river)."""
    from PIL import ImageEnhance

    im = Image.open(raw_for(painting) / "world" / f"{painting}.raw.png").convert("RGB")
    dest = OUT / "jungle"
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    for i, k in enumerate(LIGHT, 1):
        p = dest / f"{variant}_{i:02d}.webp"
        ImageEnhance.Brightness(im).enhance(k).save(p, "WEBP", quality=78, method=6)
        total += p.stat().st_size
    print(f"{variant}: 4 light frames from {painting}, {total // 1024} KB")


# Where each painting's guides stand (the map's stages from worldmap/journey.ts, the scenes' board
# stage), as (x, y, radius) shares of the painting. Nothing sways there, so a guide never floats.
STILL = {
    "map_landscape": [
        (380 / 1664, 708 / 928, 0.09),
        (440 / 1664, 268 / 928, 0.09),
        (1150 / 1664, 294 / 928, 0.09),
        (1462 / 1664, 684 / 928, 0.09),
    ],
    "map_portrait": [
        (465 / 928, 1372 / 1664, 0.12),
        (520 / 928, 842 / 1664, 0.12),
        (390 / 928, 458 / 1664, 0.12),
        (860 / 928, 258 / 1664, 0.12),
    ],
    "map_canopy": [
        (465 / 1664, 538 / 928, 0.09),
        (840 / 1664, 248 / 928, 0.09),
        (1212 / 1664, 752 / 928, 0.09),
    ],
}
SCENE_STILL = [(0.5, 0.6, 0.3)]
MASK_W = 512


def motion_mask(im: Image.Image, stills: list[tuple[float, float, float]], pad: tuple[int, int] = (0, 0)) -> Image.Image:
    """The motion mask of one painting, read by game/environment/LivingPainting.tsx: red is water (it ripples and
    glints), green is leaves (they sway, more in the canopy than near the ground). Found by colour: saturated cyan-blue
    is water, saturated green is foliage. Inputs: the image file's picture, the stages to keep still as (x, y, radius)
    shares of the painting inside the file, and how far the file reaches past that painting (pixels per side).
    Returns the mask, MASK_W pixels wide."""
    from PIL import ImageFilter

    px, py = pad  # the margins painted past the painting
    iw, ih = im.width - 2 * px, im.height - 2 * py  # the painting inside the file
    h = round(im.height * MASK_W / im.width)  # the mask's height, same shape as the file
    hsv = np.asarray(im.convert("RGB").resize((MASK_W, h), Image.LANCZOS).convert("HSV")).astype(np.float32)  # colours at mask size
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255  # hue in degrees, saturation and value 0-1
    water = (hue > 170) & (hue < 225) & (sat > 0.35) & (val > 0.35)  # saturated cyan-blue: water
    leaves = (hue > 65) & (hue < 165) & (sat > 0.3) & (val > 0.18)  # saturated green: foliage

    def soft(a: np.ndarray, r: float) -> np.ndarray:
        """A boolean area eroded by one pixel and blurred by r pixels, as 0-1 floats."""
        m = Image.fromarray(a.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(r))  # erode then feather
        return np.asarray(m).astype(np.float32) / 255  # back to 0-1

    ys, xs = np.mgrid[0:h, 0:MASK_W]  # every mask pixel's row and column
    u, v = xs / MASK_W, ys / h  # as shares of the file
    clear = np.ones_like(u)  # 1 where motion is allowed
    for cx, cy, r in stills:  # each stage
        cx, cy, r = (cx * iw + px) / im.width, (cy * ih + py) / im.height, r * iw / im.width  # into shares of the file
        d = np.hypot((u - cx) * MASK_W / h, v - cy) / r  # distance from the stage, in stage radii
        clear = np.minimum(clear, np.clip(d - 0.8, 0, 1) / 0.4)  # still inside 0.8 radii, fading back to motion by 1.2
    sway = soft(leaves, 2) * (1 - 0.6 * v) * clear  # leaves sway more near the top
    rgb = np.stack([soft(water, 2.5) * clear, np.clip(sway, 0, 1), np.zeros_like(u)], -1)  # red water, green leaves, nothing in blue
    return Image.fromarray((rgb * 255).astype(np.uint8))  # the mask


def pack_masks(name: str) -> None:
    """The Jungle's motion masks (see motion_mask): every jungle scene and the two journey maps, or the one named."""
    names = [p.stem.removesuffix("_01") for p in sorted((OUT / "jungle").glob("*_01.webp"))] + ["map_landscape", "map_portrait", "map_canopy"]  # every jungle painting
    # The map's file is painted past the painting by these margins (scripts/sprites/extend.py PAD).
    pads = {"map_landscape": (576, 144), "map_portrait": (176, 320), "map_canopy": (576, 144)}
    for n in names if name == "all" else [name]:  # each painting asked for
        src = OUT / "jungle" / (f"{n}_wide.webp" if n.startswith("map_") else f"{n}_01.webp")  # its packed picture
        out = OUT / "jungle" / f"mask_{n}.webp"  # where its mask goes
        mask = motion_mask(Image.open(src), STILL.get(n, SCENE_STILL), pads.get(n, (0, 0)))  # its motion
        mask.save(out, "WEBP", quality=80, method=6)  # written beside the paintings
        print(f"mask_{n}: {mask.width}x{mask.height}, {out.stat().st_size // 1024} KB")


LAND_MAPS = Path(__file__).resolve().parents[2] / "world" / "land-maps.json"  # every land's chosen map and stages


def pack_land(land: str) -> None:
    """One land's painted map (or every land's, for "all"), from world/land-maps.json: the chosen render as
    public/sprites/lands/<land>/map.webp, and its motion mask with every guide's stage held still as mask_map.webp."""
    import json

    maps = {k: v for k, v in json.loads(LAND_MAPS.read_text(encoding="utf-8")).items() if not k.startswith("_")}  # the lands with a chosen map
    for land_id in maps if land == "all" else [land]:  # each land asked for
        m = maps[land_id]  # its painting and stages
        im = Image.open(raw_for(m["painting"]) / "world" / f"{m['painting']}.raw.png").convert("RGB")  # the chosen render
        if im.size != (m["width"], m["height"]):  # the stages were measured on a painting of this size
            raise ValueError(f"{m['painting']} is {im.size}, land-maps.json says {m['width']}x{m['height']}")
        dest = OUT / "lands" / land_id  # its folder
        dest.mkdir(parents=True, exist_ok=True)
        im.save(dest / "map.webp", "WEBP", quality=80, method=6)  # the painting
        stills = [(s["x"] / m["width"], s["y"] / m["height"], 0.07) for s in m["stages"].values()]  # every stage, 7% of the width across
        motion_mask(im, stills).save(dest / "mask_map.webp", "WEBP", quality=80, method=6)  # its motion
        kb = sum(f.stat().st_size for f in dest.glob("*.webp")) // 1024  # what the land adds to the download
        print(f"{land_id}: map and mask from {m['painting']}, {kb} KB")


# Lip sync's mouth shapes, in the order of the "mouth" sequence in cast.py (Rhubarb's A to F).
MOUTHS = ("A", "B", "C", "D", "E", "F")


def pack_mouths(animal: str) -> None:
    """The six talking frames of an animal: its resting frame with only the mouth changed.

    Each mouth drawing is registered to the base like any frame, then nudged a few pixels until its
    face lies exactly on the base's face. Only the region that differs around the mouth is kept (the
    largest changed area in the lower half of the head, grown a little and feathered) and laid onto
    the base, so eyes, ears, body and outline never move while the animal talks.
    """
    from PIL import ImageFilter
    from scipy import ndimage

    src = RAW / animal
    chosen = chosen_number(src)
    base = clean(Image.open(src / f"base{chosen}.cut.png").convert("RGBA"))
    bcx, bfeet, bh = anchor(base)
    hx, htop, hw = head(base)
    scale = base_scale(base, bh)
    rest = breathe(base, scale, bcx, bfeet, 0.0)
    rest_a = np.asarray(rest).astype(np.float32)
    # The face box on the packed base: the head's width across, from a third of the way down.
    fx, ftop, fw = hx * scale + SIZE / 2 - bcx * scale, htop * scale + SIZE * FEET - bfeet * scale, hw * scale
    y0, y1 = int(ftop + fw * 0.25), int(min(SIZE, ftop + fw * 1.15))
    x0, x1 = int(max(0, fx - fw * 0.55)), int(min(SIZE, fx + fw * 0.55))
    dest = OUT / animal
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    for i, shape in enumerate(MOUTHS, 1):
        f = src / FRAMES / f"{animal}_mouth_{i:02d}.cut.png"
        im = clean(Image.open(f).convert("RGBA"))
        mx, mtop, mw = head(im)  # the mouth frame's head landmark
        expect = base.width / (im.width * REF_FILL)  # the scale an edit drawn at the reference fill needs
        # Scale search (2026-12-08): the head-width ratio alone misreads animals whose wings or beak cross the
        # head band (Hummy's needle beak and raised wing pasted a half-size face), so try that ratio, the expected
        # scale and a range around it, and keep the scale and shift whose face box best matches the resting face.
        scales = {hw / mw, expect, *(expect * f for f in np.linspace(0.8, 1.25, 10))}  # candidate scales
        ref = rest_a[y0:y1, x0:x1]  # the resting face box every candidate is compared with
    # Fine alignment search (2026-12-25): wider reclining poses can drift slightly further horizontally.
        best, shift, moved = None, (0, 0), None  # best error so far, its shift and its placed frame
        for k in scales:  # each candidate scale
            placed = np.asarray(place_head(im, scale * k, mx, mtop, hx * scale, htop * scale, bcx * scale, bfeet * scale)).astype(np.float32)  # the frame at that scale
            for dy in range(-10, 11):  # fine alignment: vertical shift within 10 px
                for dx in range(-10, 11):  # and horizontal
                    cand = np.roll(np.roll(placed, dy, axis=0), dx, axis=1)[y0:y1, x0:x1]  # the shifted face box
                    err = float(np.abs(cand - ref).mean())  # mean colour and alpha difference from the resting face
                    if best is None or err < best:  # the closest match so far
                        best, shift, moved = err, (dy, dx), placed  # remember it
        moved = np.roll(np.roll(moved, shift[0], axis=0), shift[1], axis=1)  # apply the winning shift
        diff = np.abs(moved[..., :3] - rest_a[..., :3]).sum(-1) + np.abs(moved[..., 3] - rest_a[..., 3])
        # Where the mouth is: the centre of the strongest change below the eyes. The edit can also
        # recolour fur or redraw the eyes (Atlas's EH and AH did), so the patch is not "everything
        # that changed": it is a feathered oval around the mouth, sized to the head, and nothing
        # outside it ever comes from the edit.
        my0 = int(ftop + fw * 0.45)
        strong = np.zeros(diff.shape, bool)
        strong[my0:y1, x0:x1] = diff[my0:y1, x0:x1] > 150
        if strong.sum() > 30:
            cy, cx = ndimage.center_of_mass(strong)
        else:
            cy, cx = ftop + fw * 0.8, fx
        yy, xx = np.mgrid[0:SIZE, 0:SIZE]
        rx, ry = fw * 0.26, fw * 0.2
        d = np.hypot((xx - cx) / rx, (yy - cy) / ry)
        soft = np.clip((1.15 - d) / 0.3, 0, 1)
        keep = soft > 0
        alpha = Image.fromarray((soft * 255).astype(np.uint8))
        # Colour-match the patch to the resting face at its rim, so a recoloured edit leaves no oval.
        rim = (soft > 0) & (soft < 0.6) & (moved[..., 3] > 200) & (rest_a[..., 3] > 200)
        # Only rim pixels that already roughly agree count (a recoloured patch of fur would skew it),
        # the median resists outliers, and the shift is capped so it can only nudge, never repaint.
        close = rim & (np.abs(rest_a[..., :3] - moved[..., :3]).sum(-1) < 90)
        if close.sum() > 20:
            shift_rgb = np.clip(np.median(rest_a[..., :3][close] - moved[..., :3][close], axis=0), -20, 20)
            moved[..., :3] = moved[..., :3] + shift_rgb
        out = rest.copy()
        out.paste(Image.fromarray(moved.clip(0, 255).astype(np.uint8), "RGBA"), (0, 0), alpha)
        p = dest / f"mouth_{shape}.webp"
        out.save(p, "WEBP", quality=82, method=6)
        total += p.stat().st_size
        print(f"  mouth_{shape}: shift {shift}, mouth area {int(keep.sum())} px")
    print(f"{animal} mouths: {total // 1024} KB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["animal", "background", "world", "masks", "mouths", "land", "extras"])  # "land": a land's painted map and mask; "extras": the extended library
    ap.add_argument("id")
    ap.add_argument("painting", nargs="?", help="world: the chosen painting, e.g. scene_fact_forest_1")
    ap.add_argument("--chibi", action="store_true", help="the chibi repaint: its raw folder and sequences")
    ap.add_argument("--out", default="", help="pack into this folder instead of public/sprites (a review copy)")
    ap.add_argument("--only", default="", help="animal: pack only these sequences (repaint.py: routine,signature over shipped frames)")
    a = ap.parse_args()
    if a.chibi:
        CHIBI = True
        RAW = raw_root(chibi=True)
    if a.out:
        OUT = Path(a.out)
    if a.what == "extras":  # the extended library and its manifest (pack_extras.py)
        import pack_extras  # imported here: it imports this module
        pack_extras.pack_extras(a.id)  # pack what is drawn, write extras.json
    elif a.what == "mouths":
        pack_mouths(a.id)
    elif a.what == "masks":
        pack_masks(a.id)
    elif a.what == "land":  # a land's painted map and its motion mask
        pack_land(a.id)
    elif a.what == "world":
        pack_world(a.id, a.painting)
    elif a.what == "animal" and a.only:  # only these sequences; every other packed file stays as it is
        keep = [x for x in a.only.split(",") if x]
        pack_animal(a.id, {k: v for k, v in sequences(a.id).items() if k in keep})
    else:
        {"animal": pack_animal, "background": pack_background}[a.what](a.id)
