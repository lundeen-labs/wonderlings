"""Contact sheets for choosing the chibi repaint's candidates at a glance: a labelled grid per land.

Usage (SPRITE_RAW as for repaint.py, default E:/tmp/sprites-chibi):
  python scripts/sprites/contact_sheet.py maps             # sheets/maps_<land>.png: each land's 3 map candidates
  python scripts/sprites/contact_sheet.py bases            # sheets/bases_<land>.png: a row per animal, its 4 candidates
  python scripts/sprites/contact_sheet.py frames beaker    # sheets/frames_beaker.png: every drawn frame, a row a sequence
  python scripts/sprites/contact_sheet.py grid reef chibi_land_reef_1   # the painting with a 100 px grid and the
                                                                        # stages land-maps.json has now, for measuring

Each picture is labelled with exactly what to type: a base's label is "beaker 2" (`repaint.py choose beaker 2`), a map's
is its stem (the `painting` in world/land-maps.json). Sheets land in <raw>/sheets/, never in the repo.
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import chibi  # noqa: E402
from generate import FRAMES, raw_root  # noqa: E402

LAND_MAPS = Path(__file__).resolve().parents[2] / "world" / "land-maps.json"
BG = (236, 233, 226)  # a warm light grey: white cut-outs stay visible against it
INK = (40, 32, 28)


def font(size: int) -> ImageFont.ImageFont:
    for name in ("arialbd.ttf", "arial.ttf", "DejaVuSans-Bold.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size)
    except TypeError:  # Pillow < 10.1
        return ImageFont.load_default()


def checker(w: int, h: int, cell: int = 12) -> Image.Image:
    """A soft checkerboard, so a cut-out's halo or a missing part shows."""
    im = Image.new("RGB", (w, h), (250, 250, 250))
    d = ImageDraw.Draw(im)
    for y in range(0, h, cell):
        for x in range((y // cell) % 2 * cell, w, cell * 2):
            d.rectangle([x, y, x + cell - 1, y + cell - 1], fill=(228, 228, 228))
    return im


def sheet(rows: list[tuple[str, list[tuple[Path | None, str]]]], out: Path, thumb: tuple[int, int], title: str = "") -> Path:
    """A grid: one row per (row label, [(picture or None, label)]), each picture fitted into `thumb` with its label under
    it; a missing picture is a grey box saying so."""
    cols = max((len(cells) for _, cells in rows), default=1)
    pad, label_h, row_label_w = 10, 28, 150
    head = 44 if title else 0
    w = row_label_w + cols * (thumb[0] + pad) + pad
    h = head + len(rows) * (thumb[1] + label_h + pad) + pad
    im = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(im)
    if title:
        d.text((pad, 10), title, fill=INK, font=font(26))
    small = font(18)
    for r, (row_label, cells) in enumerate(rows):
        y = head + pad + r * (thumb[1] + label_h + pad)
        d.text((pad, y + thumb[1] // 2 - 10), row_label, fill=INK, font=font(20))
        for c, (path, label) in enumerate(cells):
            x = row_label_w + pad + c * (thumb[0] + pad)
            if path is not None and path.exists():
                pic = Image.open(path)
                pic.thumbnail(thumb, Image.LANCZOS)
                if pic.mode in ("RGBA", "LA"):
                    back = checker(*pic.size)
                    back.paste(pic, (0, 0), pic.convert("RGBA"))
                    pic = back
                im.paste(pic.convert("RGB"), (x + (thumb[0] - pic.width) // 2, y + (thumb[1] - pic.height) // 2))
            else:
                d.rectangle([x, y, x + thumb[0], y + thumb[1]], outline=(160, 160, 160), fill=(210, 210, 210))
                d.text((x + 8, y + 8), "not drawn yet", fill=(110, 110, 110), font=small)
            d.text((x + 4, y + thumb[1] + 4), label, fill=INK, font=small)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    return out


def maps(raw: Path) -> list[Path]:
    """One sheet per land: its map candidates (the Jungle's sheet also holds its two maps and five backgrounds)."""
    world = raw / "world"
    made = []
    for land in chibi.LANDS:
        if land == "jungle":
            rows = [(art, [(p, p.name.removesuffix(".raw.png")) for p in sorted(world.glob(f"chibi_world_{art}_*.raw.png"))])
                    for art in chibi.JUNGLE_ARTS]
            rows += [(scene, [(p, p.name.removesuffix(".raw.png")) for p in sorted(world.glob(f"chibi_background_{scene}_*.raw.png"))])
                     for scene in chibi.JUNGLE_BACKGROUNDS]
        else:
            rows = [(land, [(p, p.name.removesuffix(".raw.png")) for p in sorted(world.glob(f"chibi_land_{land}_*.raw.png"))])]
        rows = [r for r in rows if r[1]]
        if rows:
            made.append(sheet(rows, raw / "sheets" / f"maps_{land}.png", (560, 312), f"{chibi.LANDS[land]['land_name']}: map candidates"))
    return made


def bases(raw: Path) -> list[Path]:
    """One sheet per land: a row per animal, its four candidates labelled "<animal> <n>"."""
    made = []
    for land, spec in chibi.LANDS.items():
        rows = []
        for a in spec["animals"]:
            cells = [(raw / a["id"] / f"base{n}.cut.png", f"{a['id']} {n}") for n in range(4)]
            chosen = raw / a["id"] / "chosen.txt"
            label = f"{a['name']}" + (f" (chose {chosen.read_text().strip()})" if chosen.exists() else "")
            rows.append((label, cells))
        if any(p.exists() for _, cells in rows for p, _ in cells):
            made.append(sheet(rows, raw / "sheets" / f"bases_{land}.png", (240, 240), f"{spec['land_name']}: base candidates"))
    return made


def frames(raw: Path, animal: str) -> Path:
    """Every drawn frame of one animal, a row per sequence, for reviewing before packing."""
    rows = []
    for seq, phrases in chibi.sequences(animal).items():
        if seq == "idle":
            continue
        rows.append((seq, [(raw / animal / FRAMES / f"{animal}_{seq}_{i:02d}.cut.png", f"{i:02d}") for i in range(1, len(phrases) + 1)]))
    return sheet(rows, raw / "sheets" / f"frames_{animal}.png", (150, 150), f"{chibi.ANIMALS[animal]['name']}: frames")


def grid(raw: Path, land: str, stem: str) -> Path:
    """A painting with a 100 px grid and the stages world/land-maps.json holds for the land, to measure where each guide's
    feet rest on a new painting (the stages must be measured again on every repainted map)."""
    im = Image.open(raw / "world" / f"{stem}.raw.png").convert("RGB")
    d = ImageDraw.Draw(im)
    for x in range(0, im.width, 100):
        d.line([(x, 0), (x, im.height)], fill=(255, 255, 255), width=1)
        d.text((x + 3, 3), str(x), fill=(255, 255, 255), font=font(16))
    for y in range(0, im.height, 100):
        d.line([(0, y), (im.width, y)], fill=(255, 255, 255), width=1)
        d.text((3, y + 3), str(y), fill=(255, 255, 255), font=font(16))
    stages = json.loads(LAND_MAPS.read_text(encoding="utf-8")).get(land, {}).get("stages", {})
    for place, s in stages.items():
        x, y = s["x"], s["y"]
        d.ellipse([x - 12, y - 12, x + 12, y + 12], outline=(230, 159, 0), width=4)  # Okabe-Ito orange: the stage now
        d.text((x + 16, y - 10), place, fill=(230, 159, 0), font=font(20))
    out = raw / "sheets" / f"grid_{stem}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    return out


if __name__ == "__main__":
    raw = raw_root(chibi=True)
    what = sys.argv[1] if len(sys.argv) > 1 else ""
    if what == "maps":
        made = maps(raw)
    elif what == "bases":
        made = bases(raw)
    elif what == "frames":
        made = [frames(raw, sys.argv[2])]
    elif what == "grid":
        made = [grid(raw, sys.argv[2], sys.argv[3])]
    else:
        raise SystemExit(__doc__)
    for p in made:
        print(p)
