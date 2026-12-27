"""Measures painted animal art and makes one picture to look at, so eyes go to the frames that need them.

  python3 check_art.py sheet beaker-tap.webp [more sheets] [--out DIR]
      A painted sheet: 25 drawings, 5 across and 5 down, transparent background.
  python3 check_art.py movement moves/beaker/beaker.json [tap jump ...] [--out DIR]
      Finished movements: a JSON with, per movement, sheet, columns, w, h, count, play, fps and loop.

It prints one line per finding and saves pictures to look at, numbered, with flagged drawings framed in red:
<name>-sheet.jpg and <name>-heads.jpg (every head enlarged, the reference first as 0), or <name>-movement.jpg.
Exit code 1 means something was flagged. It can't judge a face, a hand or a beak: always look at the pictures too.
Needs numpy, pillow and scipy.
"""

import argparse
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

try:
    import numpy as np
    from PIL import Image, ImageDraw
    from scipy import ndimage
except ImportError as missing:
    sys.exit(f"{missing}. Run: python3 -m pip install numpy pillow scipy")

GRID = 5
WORK = 1280  # sheets are measured at this width: 256 px a cell finds every fault below and takes about a second
SOLID = 60  # alpha above this counts as drawn; lower is the soft edge
HEAD = 0.62  # share of a drawing's height, from the top, that holds the whole head in every chibi animal
PAINTED_CAST = Path(__file__).resolve().parents[4] / "public/sprites"  # the look Tyler approved, one folder an animal
GROUND = (196, 222, 240)  # pale blue: no animal is this colour, so holes and halos show

# Limits, from the 60 resting sheets accepted by eye on Dec 27 2026 (the most any good drawing had, plus a margin)
STRAY = 12  # pixels of a loose speck at WORK size
SIZE_OFF = 0.10  # share of the resting height a drawing may differ by in the resting pose (a deep breath is 9% taller)
COLOUR_OFF = 8.5  # CIELAB distance from drawing 1 over the same parts of the body; a new pose alone gives up to 8
MIRRORED = 0.05  # how much better the outline fits drawing 1 when flipped
JUMP = 4.0  # a step this many times the usual one; accepted movements reach 3.4, a turned down one 7.6
FEWEST = 26  # Tyler: "i want more than 25 sprites because every movement should fluent"
SMOOTH = 28  # different pictures a second: a blink is over before it could show 26, so it must change every frame


def on_ground(image: Image.Image) -> Image.Image:
    base = Image.new("RGB", image.size, GROUND)
    base.paste(image, (0, 0), image)
    return base


def lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB 0-255 to CIELAB, where equal distances look about equally different."""
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]])
    f = np.cbrt(xyz / np.array([0.9505, 1.0, 1.089]))
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def centred(mask: np.ndarray, colours: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """One drawing's outline and colours with its feet on one line, so two drawings can be laid over each other."""
    ys, xs = np.nonzero(mask)
    y = np.clip(ys - ys.max() + 230, 0, 255)
    x = np.clip(xs - int(round(np.median(xs))) + 128, 0, 255)
    shape, painted = np.zeros((256, 256), bool), np.zeros((256, 256, 3), np.float32)
    shape[y, x] = True
    painted[y, x] = lab(colours[ys, xs, :3])
    return shape, painted


def overlap(a: np.ndarray, b: np.ndarray) -> float:
    return float((a & b).sum() / max(1, (a | b).sum()))


def check_sheet(path: str, out: str) -> tuple[str, list[str]]:
    name = Path(path).stem
    sheet = Image.open(path).convert("RGBA")
    if sheet.width != sheet.height:
        return name, [f"{name}: {sheet.width} x {sheet.height} is not square, so it isn't a 5 x 5 sheet"]
    small = np.asarray(sheet.resize((WORK, WORK), Image.BOX)).astype(np.float32)
    drawn = small[..., 3] > SOLID
    cell = WORK // GRID
    flags: dict[int, list[str]] = {}

    def flag(number: int, text: str) -> None:
        flags.setdefault(number, []).append(text)

    if drawn.mean() > 0.9:
        return name, [f"{name}: the background isn't transparent"]
    labels, count = ndimage.label(drawn, np.ones((3, 3)))
    sizes = ndimage.sum(drawn, labels, range(1, count + 1))
    owner = np.zeros(count + 1, int)
    body_size = np.median(sorted(sizes)[-GRID * GRID:])
    for index, (box, size) in enumerate(zip(ndimage.find_objects(labels), sizes), 1):
        (top, bottom), (left, right) = [(side.start, side.stop) for side in box]
        middle_y, middle_x = (top + bottom) // 2, (left + right) // 2
        number = min(middle_y // cell, GRID - 1) * GRID + min(middle_x // cell, GRID - 1) + 1
        owner[index] = number
        row, column = divmod(number - 1, GRID)
        if size < STRAY:
            continue
        if top < row * cell - 1 or bottom > (row + 1) * cell + 1 or left < column * cell - 1 or right > (column + 1) * cell + 1:
            flag(number, "crosses into the next cell" if size < body_size * 1.6 else "touches the drawing beside it")
        elif top <= 0 or left <= 0 or bottom >= WORK or right >= WORK:
            flag(number, "is cut off by the edge of the sheet")
        if size < body_size * 0.02:
            flag(number, f"has a loose speck or line beside it")

    masks = {}
    for number in range(1, GRID * GRID + 1):
        mask = owner[labels] == number
        if mask.sum() < body_size * 0.3:
            flag(number, "is empty or almost empty")
            continue
        masks[number] = mask
    if 1 in masks:
        first, colours = centred(masks[1], small)
        height = np.ptp(np.nonzero(masks[1])[0])
        face_rows = range(1, 16) if name.endswith("-rest") else (1, 25)  # drawings that share the resting pose
        for number, mask in masks.items():
            shape, painted = centred(mask, small)
            shared = shape & first
            drift = float(np.linalg.norm(np.median((painted - colours)[shared], 0)))
            if drift > COLOUR_OFF:
                flag(number, f"has another colour than drawing 1 (CIELAB {drift:.0f} away)")
            if number in face_rows:
                off = np.ptp(np.nonzero(mask)[0]) / height - 1
                if abs(off) > SIZE_OFF:
                    flag(number, f"is more than {SIZE_OFF:.0%} {'taller' if off > 0 else 'shorter'} than drawing 1")
            if overlap(shape[:, ::-1], first) - overlap(shape, first) > MIRRORED:
                flag(number, "looks mirrored (check which side the tail is on)")

    drawings = [sheet.crop(cell_box(sheet.width, i)) for i in range(GRID * GRID)]
    save_picture(drawings, GRID, set(flags), f"{out}/{name}-sheet.jpg")
    reference = reference_for(path)
    save_picture(heads(([reference] if reference else []) + drawings), GRID, set(flags), f"{out}/{name}-heads.jpg", 0 if reference else 1)
    by_text: dict[str, list[int]] = {}
    for number in sorted(flags):
        for text in dict.fromkeys(flags[number]):
            by_text.setdefault(text, []).append(number)
    return name, [f"{name}: {text}: drawing {', '.join(map(str, numbers))}" for text, numbers in by_text.items()]


def reference_for(path: str) -> Image.Image | None:
    """The finished resting picture for a movement's sheet; the approved painting for a resting sheet."""
    animal, _, kind = Path(path).stem.partition("-")
    resting = Path(path).with_name(f"{animal}-rest.webp")
    if kind != "rest" and resting.exists():
        sheet = Image.open(resting).convert("RGBA")
        return sheet.crop(cell_box(sheet.width, 0))
    approved = PAINTED_CAST / animal / "idle_01.webp"
    return Image.open(approved).convert("RGBA") if approved.exists() else None


def heads(drawings: list[Image.Image]) -> list[Image.Image]:
    """The top of every drawing, all one width: beaks, mouths and eyes are too small to judge on the whole sheet."""
    tops = []
    for drawing in drawings:
        box = drawing.getchannel("A").point(lambda a: 255 * (a > SOLID)).getbbox() or (0, 0, *drawing.size)
        left, top, right, bottom = box
        part = drawing.crop((left, top, right, top + max(1, round((bottom - top) * HEAD))))
        tops.append(part.resize((400, max(1, round(400 * part.height / part.width))), Image.LANCZOS))
    tall = min(600, max(t.height for t in tops))
    framed = []
    for part in tops:
        tile = Image.new("RGBA", (400, tall))
        tile.paste(part, (0, 0))
        framed.append(tile)
    return framed


def cell_box(width: int, index: int) -> tuple[int, int, int, int]:
    side = width / GRID
    row, column = divmod(index, GRID)
    return tuple(int(round(v)) for v in (column * side, row * side, (column + 1) * side, (row + 1) * side))


def save_picture(drawings: list[Image.Image], across: int, red: set[int], path: str, first: int = 1) -> None:
    """Numbered drawings on one picture, at most 1900 px wide so nothing is lost when it's viewed."""
    width = 1900 // across
    height = round(width * drawings[0].height / drawings[0].width)
    rows = -(-len(drawings) // across)
    page = Image.new("RGB", (width * across, height * rows), GROUND)
    pen = ImageDraw.Draw(page)
    for index, drawing in enumerate(drawings):
        x, y = index % across * width, index // across * height
        page.paste(on_ground(drawing.resize((width, height), Image.LANCZOS)), (x, y))
        if index + first in red:
            pen.rectangle((x + 2, y + 2, x + width - 3, y + height - 3), outline=(200, 30, 30), width=4)
        pen.text((x + 8, y + 6), str(index + first), fill=(20, 20, 20), font_size=20)
    page.save(path, quality=88)


def check_movement(path: str, movement: str, out: str) -> tuple[str, list[str]]:
    data = json.loads(Path(path).read_text())["moves"][movement]
    name = f"{Path(path).stem}-{movement.replace(':', '_').replace('.', '_')}"
    sheet = Image.open(Path(path).parent / data["sheet"]).convert("RGBA")
    width, height, columns = data["w"], data["h"], data["columns"]
    frames = [
        sheet.crop((i % columns * width, i // columns * height, (i % columns + 1) * width, (i // columns + 1) * height))
        for i in range(data["count"])
    ]
    play = data.get("play") or list(range(data["count"]))
    seen = len(set(play))
    small = [np.asarray(on_ground(f).resize((300, round(300 * height / width)))).astype(np.int16) for f in frames]
    order = [i for i, before in zip(play, [None, *play]) if i != before]
    if data.get("loop") and order[0] != order[-1]:
        order.append(order[0])
    steps = [float(np.abs(small[a] - small[b]).mean()) for a, b in zip(order, order[1:])]
    usual = float(np.median(steps)) if steps else 0.0
    seconds = len(play) / data["fps"]
    found, red = [], set()
    if seen < FEWEST and seen / seconds < SMOOTH:
        found.append(f"{name}: only {seen} different pictures in {seconds:.1f} s; every movement needs more than 25")
    hops = [(step, a + 1, b + 1) for step, a, b in zip(steps, order, order[1:]) if step > 1.0 and step > JUMP * usual]
    if hops:
        step, a, b = max(hops)
        red = {n for hop in hops for n in hop[1:]}
        found.append(f"{name}: {len(hops)} hops, the biggest from picture {a} to {b} ({step / usual:.1f} times the usual step)")
    save_picture(frames, max(4, min(10, columns + 2)), red, f"{out}/{name}-movement.jpg")
    print(f"{name}: {seen} pictures, {seconds:.1f} s, biggest step {max(steps, default=0) / (usual or 1):.1f} times the usual")
    return name, found


def main() -> int:
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument("kind", choices=["sheet", "movement"])
    options.add_argument("files", nargs="+")
    options.add_argument("--out", default=".")
    given = options.parse_args()
    Path(given.out).mkdir(parents=True, exist_ok=True)
    if given.kind == "sheet":
        jobs = [(check_sheet, (f, given.out)) for f in given.files]
    else:
        moves = json.loads(Path(given.files[0]).read_text())["moves"]
        unknown = [m for m in given.files[1:] if m not in moves]
        if unknown:
            sys.exit(f"no movement called {', '.join(unknown)}. There are: {', '.join(moves)}")
        jobs = [(check_movement, (given.files[0], m, given.out)) for m in given.files[1:] or moves]
    with ProcessPoolExecutor() as pool:
        results = [pool.submit(work, *arguments) for work, arguments in jobs]
    flagged = 0
    for result in results:
        name, found = result.result()
        flagged += bool(found)
        print("\n".join(found) if found else f"{name}: nothing flagged")
    print(f"{len(jobs)} checked, {flagged} flagged. Now look at the pictures in {given.out}")
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main())
